import { desc, eq, inArray, max } from "drizzle-orm";
import type { AppData } from "../db/client.ts";
import { cvFiles, profileDraft, profileDraftFiles, profileVersionFiles, profileVersions } from "../db/schema.ts";
import type { Profile } from "./schemas.ts";

export type Refused = { ok: false; message: string };
export type CvFile = { sha256: string; originalName: string };
export type VersionSummary = { number: number; confirmedAt: string; files: CvFile[] };

export const DRAFT_GONE: Refused = { ok: false, message: "This draft no longer exists. Reload the page." };

function filesOf({ db }: AppData, number: number): CvFile[] {
  return db.select({ sha256: cvFiles.sha256, originalName: cvFiles.originalName }).from(profileVersionFiles)
    .innerJoin(cvFiles, eq(cvFiles.sha256, profileVersionFiles.sha256)).where(eq(profileVersionFiles.number, number)).all();
}

/** The files with the text extracted from them, in the given order. */
export function cvTexts({ db }: AppData, files: CvFile[]): (CvFile & { text: string })[] {
  const texts = db.select({ sha256: cvFiles.sha256, text: cvFiles.text }).from(cvFiles).where(inArray(cvFiles.sha256, files.map((file) => file.sha256))).all();
  return files.flatMap((file) => texts.filter(({ sha256 }) => sha256 === file.sha256).map(({ text }) => ({ ...file, text })));
}

/** The latest confirmed version: the only profile later features may read. */
export function currentVersion(app: AppData): (VersionSummary & { data: Profile }) | undefined {
  const version = app.db.select().from(profileVersions).orderBy(desc(profileVersions.number)).limit(1).get();
  return version && { ...version, files: filesOf(app, version.number) };
}

/** All confirmed versions, the current one first. */
export function listVersions(app: AppData): VersionSummary[] {
  return app.db.select({ number: profileVersions.number, confirmedAt: profileVersions.confirmedAt }).from(profileVersions)
    .orderBy(desc(profileVersions.number)).all().map((version) => ({ ...version, files: filesOf(app, version.number) }));
}

/** Saves the draft as the next version. Refused when the page showed an earlier draft, given by its `createdAt`. Versions are only ever inserted. */
export function confirmDraft({ db }: AppData, createdAt: string): { ok: true; number: number } | Refused {
  return db.transaction((tx) => {
    const draft = tx.select().from(profileDraft).get();
    if (draft?.createdAt !== createdAt) return DRAFT_GONE;
    const number = (tx.select({ last: max(profileVersions.number) }).from(profileVersions).get()?.last ?? 0) + 1;
    tx.insert(profileVersions).values({ number, confirmedAt: new Date().toISOString(), data: draft.data }).run();
    for (const { sha256 } of tx.select().from(profileDraftFiles).all()) tx.insert(profileVersionFiles).values({ number, sha256 }).run();
    tx.delete(profileDraftFiles).run();
    tx.delete(profileDraft).run();
    return { ok: true, number };
  });
}
