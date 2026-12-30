import { rmSync } from "node:fs";
import { eq } from "drizzle-orm";
import { uploadsDir, type AppData } from "../db/client.ts";
import { cvFiles, profileDraft, profileDraftFiles } from "../db/schema.ts";
import type { Profile, Source } from "./schemas.ts";
import { currentVersion, DRAFT_GONE, type CvFile, type Refused } from "./versions.ts";

/** `createdAt` tells one draft from the next. */
export type Draft = { kind: "upload" | "edit"; baseVersion: number | null; data: Profile; createdAt: string; files: CvFile[] };

export const DRAFT_EXISTS: Refused = { ok: false, message: "A draft already exists. Continue or discard it first." };

export function getDraft({ db }: AppData): Draft | undefined {
  const draft = db.select({ kind: profileDraft.kind, baseVersion: profileDraft.baseVersion, data: profileDraft.data, createdAt: profileDraft.createdAt }).from(profileDraft).get();
  const files = db.select({ sha256: cvFiles.sha256, originalName: cvFiles.originalName }).from(profileDraftFiles)
    .innerJoin(cvFiles, eq(cvFiles.sha256, profileDraftFiles.sha256)).all();
  return draft && { ...draft, files };
}

/** Opens a draft with the current version's items, sources and files. */
export function startEdit(app: AppData): { ok: true } | Refused {
  if (getDraft(app)) return DRAFT_EXISTS;
  const current = currentVersion(app);
  if (!current) return { ok: false, message: "There is no confirmed profile to edit." };
  app.db.transaction((tx) => {
    tx.insert(profileDraft).values({ id: 1, kind: "edit", baseVersion: current.number, data: current.data, createdAt: new Date().toISOString() }).run();
    for (const { sha256 } of current.files) tx.insert(profileDraftFiles).values({ sha256 }).run();
  });
  return { ok: true };
}

/** Refused when the form was opened for an earlier draft, given by its `createdAt`. */
export function saveDraft(app: AppData, createdAt: string, edited: Profile): { ok: true } | Refused {
  const draft = getDraft(app);
  if (draft?.createdAt !== createdAt) return DRAFT_GONE;
  app.db.update(profileDraft).set({ data: withSources(draft.data, edited) }).run();
  return { ok: true };
}

/** An uploaded draft takes its CV files with it: no version uses them yet. */
export function discardDraft({ db, dataDir }: AppData): void {
  const upload = db.transaction((tx) => {
    const isUpload = tx.select().from(profileDraft).get()?.kind === "upload";
    tx.delete(profileDraftFiles).run();
    tx.delete(profileDraft).run();
    if (isUpload) tx.delete(cvFiles).run();
    return isUpload;
  });
  if (upload) rmSync(uploadsDir(dataDir), { recursive: true, force: true });
}

type Item = { id: string; source: Source };
const ME: Source = { kind: "me" };

/** Sets the source of every item from the stored draft, never from the form: unchanged items keep theirs, the rest are mine. */
function withSources(stored: Profile, edited: Profile): Profile {
  const { contact, education, experience, projects, publicationsAndAwards, hardSkills, softSkills, languages, workAuthorisation } = stored;
  const highlights = [...experience, ...projects].flatMap((entry) => entry.highlights);
  const all: Item[] = [
    ...contact, ...education, ...experience, ...projects, ...publicationsAndAwards, ...hardSkills, ...softSkills, ...languages,
    ...highlights, ...(workAuthorisation ? [workAuthorisation] : []),
  ];
  const before = new Map(all.map((item) => [item.id, item]));
  const sourced = <T extends Item>(item: T): T => {
    const old = before.get(item.id);
    return { ...item, source: old && values(old) === values(item) ? old.source : ME };
  };
  const withHighlights = <T extends Item & { highlights: Profile["projects"][number]["highlights"] }>(entry: T): T =>
    ({ ...sourced(entry), highlights: entry.highlights.map(sourced) });

  return {
    ...edited,
    contact: edited.contact.map(sourced),
    education: edited.education.map(sourced),
    experience: edited.experience.map(withHighlights),
    projects: edited.projects.map(withHighlights),
    publicationsAndAwards: edited.publicationsAndAwards.map(sourced),
    hardSkills: edited.hardSkills.map(sourced),
    softSkills: edited.softSkills.map(sourced),
    languages: edited.languages.map((language) => {
      const old = languages.find(({ id }) => id === language.id);
      const { id, language: name, level, source } = sourced(language);
      return { id, language: name, source, ...(level && { level, levelSource: old?.level === level ? old.levelSource : ME }) };
    }),
    workAuthorisation: edited.workAuthorisation && sourced(edited.workAuthorisation),
  };
}

/** An item's own values: highlights and a language's level have their own source. An empty value counts as missing. */
function values(item: Item): string {
  const own = Object.entries(item).filter(([key, value]) => !["source", "highlights", "level", "levelSource"].includes(key) && (value ?? "") !== "");
  return JSON.stringify(own.sort(([a], [b]) => a.localeCompare(b)));
}
