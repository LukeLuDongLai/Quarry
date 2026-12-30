import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import type { AiEngine } from "../ai/engine.ts";
import { extractCvText } from "../cv-text/extract.ts";
import { uploadsDir, type AppData } from "../db/client.ts";
import { cvFiles, profileDraft, profileDraftFiles } from "../db/schema.ts";
import { DRAFT_EXISTS, getDraft } from "./draft.ts";
import { extractProfile } from "./extract.ts";
import type { Profile } from "./schemas.ts";
import { uniqueByContent } from "./sources.ts";
import { currentVersion } from "./versions.ts";

export type UploadedFile = { name: string; bytes: Uint8Array };
/** `retry`: the same files can work on another try. */
export type UploadResult = { ok: true } | { ok: false; message: string; retry: boolean };
type ReadFile = UploadedFile & { sha256: string; text: string };

const shared = globalThis as { quarryExtracting?: boolean };

/** Only one extraction runs at a time, across tabs. A restart clears this. */
export function isExtracting(): boolean {
  return shared.quarryExtracting === true;
}

const refuse = (message: string): UploadResult => ({ ok: false, message, retry: false });

/** Extracts one draft from the first CVs. Nothing is stored unless the whole upload succeeds. */
export async function uploadCvs(app: AppData, engine: AiEngine, files: UploadedFile[]): Promise<UploadResult> {
  if (isExtracting()) return refuse("An extraction is already running.");
  if (getDraft(app)) return refuse(DRAFT_EXISTS.message);
  if (currentVersion(app)) return refuse("A profile version is already confirmed. Edit it, or reset all data to start again.");
  if (files.length === 0) return refuse("Choose at least one CV.");

  shared.quarryExtracting = true;
  try {
    const read: ReadFile[] = [];
    const problems: string[] = [];
    for (const file of files) {
      const text = await extractCvText(file);
      if (text.ok) read.push({ ...file, text: text.text, sha256: createHash("sha256").update(file.bytes).digest("hex") });
      else problems.push(`${file.name} ${text.reason}.`);
    }
    if (problems.length) return refuse(`${problems.join(" ")} Upload PDF or DOCX files with readable text. No file was used.`);

    const unique = uniqueByContent(read);
    const result = await extractProfile(engine, unique);
    if (!result.ok) return { ok: false, message: result.error.message, retry: true };
    return store(app, unique, result.value);
  } finally {
    shared.quarryExtracting = false;
  }
}

/** With no version and no draft, no file in the uploads folder is in use, so it can be emptied. */
function store({ db, dataDir }: AppData, files: ReadFile[], data: Profile): UploadResult {
  const uploads = uploadsDir(dataDir);
  const now = new Date().toISOString();
  try {
    rmSync(uploads, { recursive: true, force: true });
    mkdirSync(uploads, { recursive: true });
    const rows = files.map(({ sha256, name, text }) => ({
      sha256, originalName: name, text, uploadedAt: now, storedPath: join("uploads", sha256 + extname(name).toLowerCase()),
    }));
    rows.forEach((row, i) => writeFileSync(join(dataDir, row.storedPath), files[i].bytes));
    db.transaction((tx) => {
      tx.insert(cvFiles).values(rows).run();
      tx.insert(profileDraft).values({ id: 1, kind: "upload", data, createdAt: now }).run();
      tx.insert(profileDraftFiles).values(rows.map(({ sha256 }) => ({ sha256 }))).run();
    });
    return { ok: true };
  } catch (error) {
    rmSync(uploads, { recursive: true, force: true });
    // Only the code: the error's message holds the CV text of the failed insert.
    console.error(`[profile] saving the draft failed: ${codeOf(error)}`);
    return { ok: false, message: "The profile was extracted but could not be saved.", retry: true };
  }
}

function codeOf(error: unknown): string {
  const { code, cause } = error as { code?: string; cause?: { code?: string } };
  return code ?? cause?.code ?? "unknown";
}
