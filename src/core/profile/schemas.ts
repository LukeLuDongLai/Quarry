import { z } from "zod";

export const LEVELS = ["none", "A2", "B1", "B2", "C1", "native"] as const;
const Level = z.enum(LEVELS);

/** What Claude returns for an upload of `fileCount` files. Files are named by their number in the prompt. */
export function extractedProfileSchema(fileCount: number) {
  const file = z.number().int().min(1).max(fileCount);
  const source = z.object({ file, passage: z.string() });
  /** A verbatim copy of a whole bullet: the text is also its passage. */
  const copy = z.object({ file, text: z.string() });
  return z.object({
    contact: z.array(z.object({ label: z.string(), value: z.string(), source })),
    education: z.array(z.object({ degree: z.string(), institution: z.string(), dates: z.string(), details: z.string().optional(), source })),
    experience: z.array(z.object({ title: z.string(), organisation: z.string(), dates: z.string(), source, highlights: z.array(copy) })),
    projects: z.array(z.object({ name: z.string(), dates: z.string(), source, highlights: z.array(copy) })),
    publicationsAndAwards: z.array(copy),
    hardSkills: z.array(z.object({ name: z.string(), source })),
    softSkills: z.array(z.object({ name: z.string(), source })),
    languages: z.array(z.object({ language: z.string(), source, level: Level.optional(), levelSource: source.optional() })),
    workAuthorisation: z.object({ text: z.string(), source }).optional(),
  });
}
export type ExtractedProfile = z.infer<ReturnType<typeof extractedProfileSchema>>;

export const Source = z.discriminatedUnion("kind", [
  /** `file` is the sha256 of a stored CV; `found` says whether the passage is in its text. */
  z.object({ kind: z.literal("cv"), file: z.string(), passage: z.string(), found: z.boolean() }),
  z.object({ kind: z.literal("me") }),
]);
export type Source = z.infer<typeof Source>;

const id = z.string();
const source = Source;
const TextItem = z.object({ id, text: z.string(), source });
const Skill = z.object({ id, name: z.string(), source });

/** The stored profile. An item keeps its id across versions (ADR 0004). */
export const Profile = z.object({
  schemaVersion: z.literal(1),
  contact: z.array(z.object({ id, label: z.string(), value: z.string(), source })),
  education: z.array(z.object({ id, degree: z.string(), institution: z.string(), dates: z.string(), details: z.string().optional(), source })),
  experience: z.array(z.object({ id, title: z.string(), organisation: z.string(), dates: z.string(), source, highlights: z.array(TextItem) })),
  projects: z.array(z.object({ id, name: z.string(), dates: z.string(), source, highlights: z.array(TextItem) })),
  publicationsAndAwards: z.array(TextItem),
  hardSkills: z.array(Skill),
  softSkills: z.array(Skill),
  languages: z.array(z.object({ id, language: z.string(), source, level: Level.optional(), levelSource: Source.optional() })),
  workAuthorisation: TextItem.optional(),
  /** Gross euros per year. */
  salaryFloor: z.number().int().nonnegative().optional(),
  careerGapNotes: z.string().optional(),
});
export type Profile = z.infer<typeof Profile>;

/** Everything in a profile that has its own source. The level of a language is under `<id>:level`. */
export function sourcedItems(profile: Profile): { id: string; source?: Source }[] {
  const { contact, education, experience, projects, publicationsAndAwards, hardSkills, softSkills, languages, workAuthorisation } = profile;
  return [
    ...contact, ...education, ...experience, ...projects, ...publicationsAndAwards, ...hardSkills, ...softSkills, ...languages,
    ...[...experience, ...projects].flatMap((entry) => entry.highlights),
    ...languages.map(({ id, levelSource }) => ({ id: `${id}:level`, source: levelSource })),
    ...(workAuthorisation ? [workAuthorisation] : []),
  ];
}
