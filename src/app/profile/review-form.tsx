"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { LEVELS, Profile, sourcedItems, type Source } from "@/core/profile/schemas.ts";
import { PageMain } from "../page-main.tsx";
import { saveDraftAction } from "./actions.ts";
import { CvPane, ShowCv, type Chosen, type CvTexts } from "./cv-pane.tsx";
import { notFound, SECTION_KEYS, SECTIONS, sectionSize, type SectionKey } from "./sections.ts";
import { NOT_FOUND, SourceNote } from "./source-note.tsx";

type Item = { id: string; source: Source };
type Highlights = Profile["projects"][number]["highlights"];
/** The first field of an item is required. */
type Field<T> = { key: keyof T & string; label: string; long?: boolean };
/** What every item needs to show its source: the CV files while the pane is closed, and the chosen item. */
type Sources = { cvs: CvTexts["cvs"]; paneOpen: boolean; chosen?: Chosen; choose: (item: Chosen) => void };

const SALARY_FLOOR = "salary-floor";
const ME: Source = { kind: "me" };
const newItem = () => ({ id: crypto.randomUUID() as string, source: ME });

export function ReviewForm({ createdAt, initial, cvs, ranges }: { createdAt: string; initial: Profile } & CvTexts) {
  const router = useRouter();
  const [profile, setProfile] = useState(initial);
  const [message, setMessage] = useState<{ error: boolean; text: string }>();
  const [pending, startTransition] = useTransition();
  const [section, setSection] = useState<SectionKey | undefined>("experience");
  const [chosen, setChosen] = useState<Chosen>();
  const [pane, setPane] = useState<"open at first" | "open" | "closed">("open at first");
  const set = <K extends keyof Profile>(key: K) => (value: Profile[K]) => {
    setProfile((current) => ({ ...current, [key]: value }));
    setMessage(undefined);
  };
  const move = (from: "hardSkills" | "softSkills", to: "hardSkills" | "softSkills", id: string) =>
    setProfile((current) => ({
      ...current,
      [from]: current[from].filter((skill) => skill.id !== id),
      [to]: [...current[to], ...current[from].filter((skill) => skill.id === id)],
    }));

  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = (event.nativeEvent.submitter as HTMLButtonElement | null)?.value;
    // The browser's own check would miss the closed sections: their fields are not on the page.
    const invalid = firstInvalid(profile);
    if (invalid) {
      flushSync(() => {
        setSection(invalid.section);
        setMessage({ error: true, text: invalid.message });
      });
      document.getElementById(invalid.id)?.focus();
      return;
    }
    startTransition(async () => {
      const result = await saveDraftAction(createdAt, profile);
      if (!result.ok) return setMessage({ error: true, text: result.message });
      setProfile(result.data);
      // Saving can turn the chosen item into one entered by me.
      const mine = sourcedItems(result.data).filter(({ source }) => source?.kind === "me").map(({ id }) => id);
      setChosen((current) => (current && mine.includes(current.id) ? { ...current, source: ME } : current));
      setMessage({ error: false, text: "Draft saved." });
      if (next === "confirm") router.push("/profile?step=confirm");
    });
  }

  const sources: Sources = { cvs, paneOpen: pane !== "closed", chosen, choose: setChosen };
  const { workAuthorisation, salaryFloor, careerGapNotes } = profile;
  const content: Record<SectionKey, () => ReactNode> = {
    experience: () => (
      <Items name="Experience" items={profile.experience} onChange={set("experience")} sources={sources}
        fields={[{ key: "title", label: "Title" }, { key: "organisation", label: "Organisation" }, { key: "dates", label: "Dates" }]}
        blank={() => ({ ...newItem(), title: "", organisation: "", dates: "", highlights: [] })}
        below={(entry, change) => <HighlightItems items={entry.highlights} sources={sources} onChange={(highlights) => change({ ...entry, highlights })} />} />
    ),
    projects: () => (
      <Items name="Project" items={profile.projects} onChange={set("projects")} sources={sources}
        fields={[{ key: "name", label: "Name" }, { key: "dates", label: "Dates" }]}
        blank={() => ({ ...newItem(), name: "", dates: "", highlights: [] })}
        below={(entry, change) => <HighlightItems items={entry.highlights} sources={sources} onChange={(highlights) => change({ ...entry, highlights })} />} />
    ),
    education: () => (
      <Items name="Education entry" items={profile.education} onChange={set("education")} sources={sources}
        fields={[{ key: "degree", label: "Degree" }, { key: "institution", label: "Institution" }, { key: "dates", label: "Dates" }, { key: "details", label: "Details" }]}
        blank={() => ({ ...newItem(), degree: "", institution: "", dates: "" })} />
    ),
    hardSkills: () => (
      <Items name="Hard skill" items={profile.hardSkills} onChange={set("hardSkills")} sources={sources} compact
        fields={[{ key: "name", label: "Skill" }]} blank={() => ({ ...newItem(), name: "" })}
        action={(skill) => <button type="button" className="text-button" onClick={() => move("hardSkills", "softSkills", skill.id)}>Move to soft skills</button>} />
    ),
    softSkills: () => (
      <Items name="Soft skill" items={profile.softSkills} onChange={set("softSkills")} sources={sources} compact
        fields={[{ key: "name", label: "Skill" }]} blank={() => ({ ...newItem(), name: "" })}
        action={(skill) => <button type="button" className="text-button" onClick={() => move("softSkills", "hardSkills", skill.id)}>Move to hard skills</button>} />
    ),
    languages: () => (
      <Items name="Language" items={profile.languages} onChange={set("languages")} sources={sources}
        fields={[{ key: "language", label: "Language" }]} blank={() => ({ ...newItem(), language: "" })}
        below={(language, change) => (
          <Choosable id={`${language.id}:level`} source={language.level && language.levelSource} sources={sources} sourceName="Level">
            <label className="inline">
              Level
              <select className="plain" value={language.level ?? ""} onChange={(event) => change({ ...language, level: LEVELS.find((level) => level === event.target.value) })}>
                <option value="">Not stated</option>
                {LEVELS.map((level) => <option key={level}>{level}</option>)}
              </select>
            </label>
          </Choosable>
        )} />
    ),
    publicationsAndAwards: () => (
      <Items name="Publication or award" items={profile.publicationsAndAwards} onChange={set("publicationsAndAwards")} sources={sources}
        fields={[{ key: "text", label: "Text", long: true }]} blank={() => ({ ...newItem(), text: "" })} />
    ),
    contact: () => (
      <Items name="Contact detail" items={profile.contact} onChange={set("contact")} sources={sources}
        fields={[{ key: "value", label: "Value" }, { key: "label", label: "Label" }]} blank={() => ({ ...newItem(), label: "", value: "" })} />
    ),
    details: () => (
      <>
        <Choosable id={workAuthorisation?.id ?? ""} source={workAuthorisation?.source} sources={sources}>
          <label>
            Work authorisation
            <input className="plain" placeholder="Not stated" value={workAuthorisation?.text ?? ""} onChange={({ target: { value } }) =>
              set("workAuthorisation")(value ? { ...(workAuthorisation ?? newItem()), text: value } : undefined)} />
          </label>
        </Choosable>
        <div className="item">
          <label>
            Salary floor (gross euros per year)
            <input id={SALARY_FLOOR} className="plain" placeholder="Not stated" type="number" min={0} step={1} value={salaryFloor ?? ""} onChange={({ target: { value } }) => set("salaryFloor")(value ? Number(value) : undefined)} />
          </label>
        </div>
        <div className="item">
          <label>
            Notes on the career gap
            <textarea className="plain" placeholder="None" rows={1} value={careerGapNotes ?? ""} onChange={({ target: { value } }) => set("careerGapNotes")(value || undefined)} />
          </label>
        </div>
      </>
    ),
  };

  const actions = (
    <>
      {pane === "closed" && <ShowCv onShow={() => setPane("open")} />}
      <button form="draft" disabled={pending} value="save">Save draft</button>
      <button form="draft" className="primary" disabled={pending} value="confirm">Save and see the changes</button>
    </>
  );
  return (
    <>
      <PageMain title="Review the draft" besidePane={pane !== "closed"} actions={actions} message={message && <p role={message.error ? "alert" : "status"} className={message.error ? "error" : undefined}>{message.text}</p>}>
        <form id="draft" onSubmit={save}>
          {SECTION_KEYS.map((key) => (
            <Fold key={key} title={SECTIONS[key]} size={sectionSize(profile, key)} missing={notFound(profile, key)} open={key === section} onToggle={() => setSection(key === section ? undefined : key)}>
              {content[key]}
            </Fold>
          ))}
        </form>
      </PageMain>
      {pane !== "closed" && <CvPane cvs={cvs} ranges={ranges} chosen={chosen} still={pane === "open at first"} onClose={() => setPane("closed")} />}
    </>
  );
}

/** The first field that cannot be saved: the empty first field of an item, or the salary floor. */
function firstInvalid(profile: Profile): { section: SectionKey; id: string; message: string } | undefined {
  const withHighlights = (name: string, { id, highlights }: { id: string; highlights: Highlights }) => [{ id, first: name }, ...highlights.map((h) => ({ id: h.id, first: h.text }))];
  const firsts: Record<Exclude<SectionKey, "details">, { id: string; first: string }[]> = {
    experience: profile.experience.flatMap((e) => withHighlights(e.title, e)),
    projects: profile.projects.flatMap((p) => withHighlights(p.name, p)),
    education: profile.education.map((e) => ({ id: e.id, first: e.degree })),
    hardSkills: profile.hardSkills.map((s) => ({ id: s.id, first: s.name })),
    softSkills: profile.softSkills.map((s) => ({ id: s.id, first: s.name })),
    languages: profile.languages.map((l) => ({ id: l.id, first: l.language })),
    publicationsAndAwards: profile.publicationsAndAwards.map((p) => ({ id: p.id, first: p.text })),
    contact: profile.contact.map((c) => ({ id: c.id, first: c.value })),
  };
  for (const section of SECTION_KEYS) {
    const empty = section !== "details" && firsts[section].find(({ first }) => !first.trim());
    if (empty) return { section, id: empty.id, message: "Fill in the empty field, or delete its item." };
  }
  if (!Profile.shape.salaryFloor.safeParse(profile.salaryFloor).success)
    return { section: "details", id: SALARY_FLOOR, message: "Enter the salary floor in whole euros, 0 or more." };
}

function Fold({ title, size, missing, open, onToggle, children }: { title: string; size: number; missing: number; open: boolean; onToggle: () => void; children: () => ReactNode }) {
  return (
    <section className="card fold" aria-label={title}>
      <h2>
        <button type="button" aria-expanded={open} onClick={onToggle}>
          {title} <span>{size}</span> {missing > 0 && <strong className="mark">{missing} not found in CV</strong>}
        </button>
      </h2>
      {open && children()}
    </section>
  );
}

function HighlightItems({ items, sources, onChange }: { items: Highlights; sources: Sources; onChange: (items: Highlights) => void }) {
  return <Items name="Highlight" items={items} sources={sources} onChange={onChange} fields={[{ key: "text", label: "Text", long: true }]} blank={() => ({ ...newItem(), text: "" })} />;
}

/** Something with its own source: a click or the focus chooses it, and the CV pane shows its passage. */
function Choosable({ id, source, sources: { cvs, paneOpen, chosen, choose }, sourceName, own, className = "item", children }: {
  id: string;
  source?: Source;
  sources: Sources;
  sourceName?: string;
  own?: string;
  className?: string;
  children: ReactNode;
}) {
  const select = source && (() => choose({ id, source }));
  return (
    <div className={className} data-chosen={(source && chosen?.id === id) || undefined} onClick={select} onFocus={select}>
      {children}
      {source && !paneOpen && <SourceNote source={source} cvs={cvs} own={own} name={sourceName} />}
      {source?.kind === "cv" && !source.found && paneOpen && NOT_FOUND}
    </div>
  );
}

function Items<T extends Item>({ name, items, fields, blank, onChange, sources, compact, action, below }: {
  name: string;
  items: T[];
  fields: Field<T>[];
  blank: () => T;
  onChange: (items: T[]) => void;
  sources: Sources;
  /** In a row, with the buttons of the chosen item on a line below it. */
  compact?: boolean;
  action?: (item: T) => ReactNode;
  below?: (item: T, change: (item: T) => void) => ReactNode;
}) {
  const change = (changed: T) => onChange(items.map((item) => (item.id === changed.id ? changed : item)));
  /** Looks like text until it is used. A one-line field is a text area too, so that a long title wraps. */
  const input = (item: T, { key, label, long }: Field<T>, id?: string) => (
    <textarea key={key} id={id} aria-label={label} placeholder={label} rows={1} value={String(item[key] ?? "")}
      className={id && !compact && !long ? "plain item-title" : "plain"}
      onKeyDown={(event) => { if (event.key === "Enter" && !long) event.preventDefault(); }}
      onChange={(event) => change({ ...item, [key]: long ? event.target.value : event.target.value.replace(/\n/g, " ") })} />
  );
  return (
    <div className={compact ? "items compact" : "items"}>
      {items.map((item, i) => (
        <fieldset key={item.id} aria-label={`${name} ${i + 1}`}>
          <Choosable id={item.id} source={item.source} sources={sources} own={String(item[fields[0].key])} className={name === "Highlight" ? "item highlight" : "item"}>
            {input(item, fields[0], item.id)}
            {fields.length > 1 && <div className="meta-fields">{fields.slice(1).map((field) => input(item, field))}</div>}
            {(!compact || sources.chosen?.id === item.id) && (
              <div className="item-actions">
                {action?.(item)}
                <button type="button" className="text-button danger" aria-label={`Delete ${name.toLowerCase()}`} onClick={() => onChange(items.filter(({ id }) => id !== item.id))}>Delete</button>
              </div>
            )}
          </Choosable>
          {below?.(item, change)}
        </fieldset>
      ))}
      <button type="button" className="text-button" onClick={() => onChange([...items, blank()])}>Add {name.toLowerCase()}</button>
    </div>
  );
}
