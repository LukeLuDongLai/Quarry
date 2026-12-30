"use client";

import { useState, type ReactNode } from "react";
import type { Profile, Source } from "@/core/profile/schemas.ts";
import { PageMain } from "../page-main.tsx";
import { Sidebar } from "../sidebar.tsx";
import { showInPane } from "../pane.tsx";
import { CvPane, ShowCv, type Chosen, type CvTexts } from "./cv-pane.tsx";
import { SECTION_KEYS, SECTIONS, sectionSize, type SectionKey } from "./sections.ts";
import { NOT_FOUND, SourceNote } from "./source-note.tsx";

type Row = { id: string; text: string; meta?: string; source?: Source; more?: Row[] };

/** The confirmed profile, read only, one section at a time. `notice` goes above the section. */
export function ProfileView({ profile, cvs, ranges, versions, actions, notice }: CvTexts & {
  profile: Profile;
  versions: ReactNode;
  actions: ReactNode;
  notice: ReactNode;
}) {
  const [section, setSection] = useState<SectionKey>("experience");
  const [chosen, setChosen] = useState<Chosen>();
  const [open, setOpen] = useState(false);
  const rows = rowsOf(profile, section);
  const line = ({ id, text, meta, source }: Row, heading?: Row) => {
    // A highlight from the same file as its heading does not repeat the file. A language level has another passage, so it does.
    const repeated = source?.kind === "cv" && source.found && source.passage === text && heading?.source?.kind === "cv" && heading.source.file === source.file;
    return (
      <div key={id} className={heading ? "item highlight" : "item"} data-chosen={(open && chosen?.id === id) || undefined}
        onClick={source && (() => showInPane(() => { setChosen({ id, source }); setOpen(true); }))}>
        {source && <button id={id} className="reveal" aria-label={`Show in the CV: ${text}`} />}
        <div>
          <p className={meta || heading === undefined && !isSkill(section) ? "item-title" : undefined}>{text}</p>
          {meta && <p className="meta">{meta}</p>}
        </div>
        {!open && source && !repeated && <SourceNote source={source} cvs={cvs} own={text} />}
        {open && source?.kind === "cv" && !source.found && NOT_FOUND}
      </div>
    );
  };
  const entry = (row: Row) => [line(row), ...(row.more ?? []).map((more) => line(more, row))];

  return (
    <>
      <Sidebar current="profile">
        <div className="sections" role="group" aria-label="Sections">
          {SECTION_KEYS.map((key) => (
            <button key={key} aria-pressed={key === section} onClick={() => setSection(key)}>{SECTIONS[key]} <span>{sectionSize(profile, key)}</span></button>
          ))}
        </div>
        {versions}
      </Sidebar>
      <PageMain title={SECTIONS[section]} besidePane={open} actions={<>{!open && <ShowCv onShow={() => setOpen(true)} />}{actions}</>}>
        {notice}
        {rows.length === 0 && <p className="card">Nothing in this section.</p>}
        {rows.length > 0 && isSkill(section) ? <article className="card">{rows.map(entry)}</article> : rows.map((row) => <article key={row.id} className="card">{entry(row)}</article>)}
      </PageMain>
      {open && <CvPane cvs={cvs} ranges={ranges} chosen={chosen} returnTo={chosen && [chosen.id]} onClose={() => setOpen(false)} />}
    </>
  );
}

const isSkill = (section: SectionKey) => section === "hardSkills" || section === "softSkills";
const joined = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(", ");

function rowsOf(profile: Profile, section: SectionKey): Row[] {
  const { workAuthorisation, salaryFloor, careerGapNotes } = profile;
  switch (section) {
    case "experience": return profile.experience.map((e) => ({ ...e, text: e.title, meta: joined(e.organisation, e.dates), more: e.highlights }));
    case "projects": return profile.projects.map((p) => ({ ...p, text: p.name, meta: p.dates, more: p.highlights }));
    case "education": return profile.education.map((e) => ({ ...e, text: e.degree, meta: joined(e.institution, e.dates, e.details) }));
    case "hardSkills":
    case "softSkills": return profile[section].map((s) => ({ ...s, text: s.name }));
    case "languages": return profile.languages.map((l) => ({
      ...l, text: l.language, more: l.level && [{ id: `${l.id}:level`, text: `Level: ${l.level}`, source: l.levelSource }],
    }));
    case "publicationsAndAwards": return profile.publicationsAndAwards;
    case "contact": return profile.contact.map((c) => ({ ...c, text: c.value, meta: c.label }));
    case "details": return [
      ...(workAuthorisation ? [{ ...workAuthorisation, meta: "Work authorisation" }] : []),
      ...(salaryFloor === undefined ? [] : [{ id: "salary-floor", text: String(salaryFloor), meta: "Salary floor, gross euros per year" }]),
      ...(careerGapNotes ? [{ id: "career-gap", text: careerGapNotes, meta: "Notes on the career gap" }] : []),
    ];
  }
}
