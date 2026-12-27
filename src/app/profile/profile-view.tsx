import type { ReactNode } from "react";
import type { Profile, Source } from "@/core/profile/schemas.ts";
import { SourceNote } from "./source-note.tsx";

type Row = { id: string; text: ReactNode; source: Source; more?: ReactNode };

/** A confirmed profile, read only. */
export function ProfileView({ profile, labels }: { profile: Profile; labels: Record<string, string> }) {
  const list = (rows: Row[]) => (
    <ul>{rows.map(({ id, text, source, more }) => <li key={id}>{text}<SourceNote source={source} labels={labels} />{more}</li>)}</ul>
  );
  const section = (title: string, rows: Row[]) => rows.length > 0 && <section aria-label={title}><h3>{title}</h3>{list(rows)}</section>;
  const joined = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(", ");
  const { workAuthorisation, salaryFloor, careerGapNotes } = profile;

  return (
    <>
      {section("Contact details", profile.contact.map((c) => ({ ...c, text: c.label ? `${c.label}: ${c.value}` : c.value })))}
      {section("Education", profile.education.map((e) => ({ ...e, text: joined(e.degree, e.institution, e.dates, e.details) })))}
      {section("Experience", profile.experience.map((e) => ({ ...e, text: joined(e.title, e.organisation, e.dates), more: list(e.highlights) })))}
      {section("Projects", profile.projects.map((p) => ({ ...p, text: joined(p.name, p.dates), more: list(p.highlights) })))}
      {section("Publications and awards", profile.publicationsAndAwards)}
      {section("Hard skills", profile.hardSkills.map((s) => ({ ...s, text: s.name })))}
      {section("Soft skills", profile.softSkills.map((s) => ({ ...s, text: s.name })))}
      {section("Languages", profile.languages.map((l) => ({
        ...l, text: joined(l.language, l.level),
        more: l.levelSource && <SourceNote title="Level source" source={l.levelSource} labels={labels} />,
      })))}
      {workAuthorisation && section("Work authorisation", [workAuthorisation])}
      {salaryFloor !== undefined && <p>Salary floor: {salaryFloor} gross euros per year</p>}
      {careerGapNotes && <p>Notes on the career gap: {careerGapNotes}</p>}
    </>
  );
}
