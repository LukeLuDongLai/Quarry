import type { Profile, Source } from "./schemas.ts";

export type FieldChange = { field: string; before?: string; after?: string };
export type ProfileChange = { section: string; kind: "added" | "removed" | "changed"; item: string; fields: FieldChange[] };

type Row = { key: string; section: string; item: string; values: Record<string, string | undefined> };

const sourceText = (source: Source | undefined) => source && (source.kind === "me" ? "entered by me" : "from the CV");

/** One row per item, in the order the review form shows them. The first value names the item. */
function rows(profile: Profile): Row[] {
  const row = (section: string, id: string, values: Row["values"]): Row => ({
    key: `${section} ${id}`, section, item: Object.values(values)[0] ?? "", values,
  });
  const highlights = (section: string, entry: Profile["projects"][number] | Profile["experience"][number]) =>
    entry.highlights.map((h) => row(section, h.id, { text: h.text, source: sourceText(h.source) }));
  const { workAuthorisation, salaryFloor, careerGapNotes } = profile;

  return [
    ...profile.contact.map((c) => row("Contact detail", c.id, { value: c.value, label: c.label, source: sourceText(c.source) })),
    ...profile.education.map((e) => row("Education", e.id, { degree: e.degree, institution: e.institution, dates: e.dates, details: e.details, source: sourceText(e.source) })),
    ...profile.experience.flatMap((e) => [
      row("Experience", e.id, { title: e.title, organisation: e.organisation, dates: e.dates, source: sourceText(e.source) }),
      ...highlights("Experience highlight", e),
    ]),
    ...profile.projects.flatMap((p) => [row("Project", p.id, { name: p.name, dates: p.dates, source: sourceText(p.source) }), ...highlights("Project highlight", p)]),
    ...profile.publicationsAndAwards.map((p) => row("Publication or award", p.id, { text: p.text, source: sourceText(p.source) })),
    ...profile.hardSkills.map((s) => row("Hard skill", s.id, { name: s.name, source: sourceText(s.source) })),
    ...profile.softSkills.map((s) => row("Soft skill", s.id, { name: s.name, source: sourceText(s.source) })),
    ...profile.languages.map((l) => row("Language", l.id, { language: l.language, source: sourceText(l.source), level: l.level, "level source": sourceText(l.levelSource) })),
    ...(workAuthorisation ? [row("Work authorisation", "", { text: workAuthorisation.text, source: sourceText(workAuthorisation.source) })] : []),
    ...(salaryFloor === undefined ? [] : [row("Salary floor", "", { value: String(salaryFloor) })]),
    ...(careerGapNotes ? [row("Career gap notes", "", { value: careerGapNotes })] : []),
  ];
}

/** The items added, removed and changed between two versions, matched by id. */
export function diffProfiles(before: Profile, after: Profile): ProfileChange[] {
  const old = new Map(rows(before).map((row) => [row.key, row]));
  const current = rows(after);
  const kept = new Set(current.map((row) => row.key));
  const changes = current.flatMap(({ key, section, item, values }): ProfileChange[] => {
    const previous = old.get(key);
    if (!previous) return [{ section, kind: "added", item, fields: [] }];
    const fields = Object.keys(values)
      .filter((field) => (previous.values[field] ?? "") !== (values[field] ?? ""))
      .map((field) => ({ field, before: previous.values[field], after: values[field] }));
    return fields.length ? [{ section, kind: "changed", item, fields }] : [];
  });
  const removed = [...old.values()].filter((row) => !kept.has(row.key))
    .map(({ section, item }): ProfileChange => ({ section, kind: "removed", item, fields: [] }));
  return [...removed, ...changes];
}
