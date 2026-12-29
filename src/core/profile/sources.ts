import { randomUUID } from "node:crypto";
import type { ExtractedProfile, Profile, Source } from "./schemas.ts";

export type CvFileText = { name: string; sha256: string; text: string };
export type PassageRange = { start: number; end: number };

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

/** What each normalised character stands for in the original text. */
const VARIANTS: Record<string, string> = { "-": "[-–—]", '"': '["“”]', "'": "['‘’]", " ": "[\\s•◦▪●‣∙]+" };

/** Where the text holds the passage as whole words. "+" and "#" belong to a word, as in "C++". */
export function locatePassage(passage: string, text: string): PassageRange | undefined {
  const pattern = normalise(passage).replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&").replace(/[-"' ]/g, (character) => VARIANTS[character]);
  const match = pattern && new RegExp(`(?<![\\p{L}\\p{N}+#])${pattern}(?![\\p{L}\\p{N}+#])`, "u").exec(text);
  return match ? { start: match.index, end: match.index + match[0].length } : undefined;
}

export function passageFound(passage: string, text: string): boolean {
  return locatePassage(passage, text) !== undefined;
}

/** The range of every passage that is in its file, by item id. The level of a language is under `<id>:level`. */
export function passageRanges(profile: Profile, files: { sha256: string; text: string }[]): Record<string, PassageRange> {
  const { contact, education, experience, projects, publicationsAndAwards, hardSkills, softSkills, languages, workAuthorisation } = profile;
  const items: { id: string; source?: Source }[] = [
    ...contact, ...education, ...experience, ...projects, ...publicationsAndAwards, ...hardSkills, ...softSkills, ...languages,
    ...[...experience, ...projects].flatMap((entry) => entry.highlights),
    ...languages.map(({ id, levelSource }) => ({ id: `${id}:level`, source: levelSource })),
    ...(workAuthorisation ? [workAuthorisation] : []),
  ];
  return Object.fromEntries(items.flatMap(({ id, source }) => {
    const text = source?.kind === "cv" && files.find(({ sha256 }) => sha256 === source.file)?.text;
    const range = text && locatePassage(source.passage, text);
    return range ? [[id, range]] : [];
  }));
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
