import type { Profile, Source } from "@/core/profile/schemas.ts";

/** The sections of a profile, in the order the pages show them. */
export const SECTIONS = {
  experience: "Experience", projects: "Projects", education: "Education", hardSkills: "Hard skills", softSkills: "Soft skills",
  languages: "Languages", publicationsAndAwards: "Publications and awards", contact: "Contact details", details: "Details",
} as const;
export type SectionKey = keyof typeof SECTIONS;
export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[];

export function sectionSize(profile: Profile, key: SectionKey): number {
  if (key !== "details") return profile[key].length;
  return [profile.workAuthorisation, profile.salaryFloor, profile.careerGapNotes].filter((value) => value !== undefined).length;
}

/** How many passages of a section are not in the CV. */
export function notFound(profile: Profile, key: SectionKey): number {
  const items: { source: Source; highlights?: { source: Source }[]; levelSource?: Source }[] =
    key === "details" ? (profile.workAuthorisation ? [profile.workAuthorisation] : []) : profile[key];
  return items.flatMap((item) => [item.source, item.levelSource, ...(item.highlights ?? []).map((highlight) => highlight.source)])
    .filter((source) => source?.kind === "cv" && !source.found).length;
}
