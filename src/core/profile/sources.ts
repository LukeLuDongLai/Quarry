import { randomUUID } from "node:crypto";
import type { ExtractedProfile, Profile, Source } from "./schemas.ts";

export type CvFileText = { name: string; sha256: string; text: string };

export const DEFAULT_WORK_AUTHORISATION = "Right to work in Spain, no sponsorship needed";

export function uniqueByContent<T extends { sha256: string }>(files: T[]): T[] {
  return files.filter((file, i) => files.findIndex((other) => other.sha256 === file.sha256) === i);
}

function normalise(text: string): string {
  return text
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[•◦▪●‣∙]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Whether the text holds the passage as whole words. "+" and "#" belong to a word, as in "C++". */
export function passageFound(passage: string, text: string): boolean {
  const wanted = normalise(passage);
  const escaped = wanted.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
  return wanted !== "" && new RegExp(`(?<![\\p{L}\\p{N}+#])${escaped}(?![\\p{L}\\p{N}+#])`, "u").test(normalise(text));
}

/** Turns Claude's answer into a stored profile: ids added, every passage checked, defaults set. */
export function toProfile(extracted: ExtractedProfile, files: CvFileText[]): Profile {
  const cv = ({ file, passage }: { file: number; passage: string }): Source => {
    const { sha256, text } = files[file - 1];
    return { kind: "cv", file: sha256, passage, found: passageFound(passage, text) };
  };
  const item = <T extends { source: { file: number; passage: string } }>(value: T) => ({ ...value, id: randomUUID() as string, source: cv(value.source) });
  const copy = ({ file, text }: { file: number; text: string }) => ({ id: randomUUID() as string, text, source: cv({ file, passage: text }) });

  return {
    schemaVersion: 1,
    contact: extracted.contact.map(item),
    education: extracted.education.map(item),
    experience: extracted.experience.map((job) => ({ ...item(job), highlights: job.highlights.map(copy) })),
    projects: extracted.projects.map((project) => ({ ...item(project), highlights: project.highlights.map(copy) })),
    publicationsAndAwards: extracted.publicationsAndAwards.map(copy),
    hardSkills: extracted.hardSkills.map(item),
    softSkills: extracted.softSkills.map(item),
    languages: extracted.languages.map(({ level, levelSource, ...language }) => ({
      ...item(language),
      ...(level && { level, levelSource: cv(levelSource ?? { file: language.source.file, passage: "" }) }),
    })),
    workAuthorisation: extracted.workAuthorisation
      ? item(extracted.workAuthorisation)
      : { id: randomUUID(), text: DEFAULT_WORK_AUTHORISATION, source: { kind: "me" } },
  };
}
