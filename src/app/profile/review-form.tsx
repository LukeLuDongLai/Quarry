"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode, type SubmitEvent } from "react";
import { LEVELS, type Profile, type Source } from "@/core/profile/schemas.ts";
import { saveDraftAction } from "./actions.ts";
import { SourceNote } from "./source-note.tsx";

type Labels = Record<string, string>;
type Item = { id: string; source: Source };
/** The first field of an item is required. */
type Field<T> = { key: keyof T & string; label: string; long?: boolean };

const ME: Source = { kind: "me" };
const newItem = () => ({ id: crypto.randomUUID() as string, source: ME });

export function ReviewForm({ createdAt, initial, labels }: { createdAt: string; initial: Profile; labels: Labels }) {
  const router = useRouter();
  const [profile, setProfile] = useState(initial);
  const [message, setMessage] = useState<{ error: boolean; text: string }>();
  const [pending, startTransition] = useTransition();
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
    startTransition(async () => {
      const result = await saveDraftAction(createdAt, profile);
      if (!result.ok) return setMessage({ error: true, text: result.message });
      setProfile(result.data);
      setMessage({ error: false, text: "Draft saved." });
      if (next === "confirm") router.push("/profile?step=confirm");
    });
  }

  const { workAuthorisation, salaryFloor, careerGapNotes } = profile;
  return (
    <form onSubmit={save}>
      <Items title="Contact details" name="Contact detail" items={profile.contact} onChange={set("contact")} labels={labels}
        fields={[{ key: "value", label: "Value" }, { key: "label", label: "Label" }]} blank={() => ({ ...newItem(), label: "", value: "" })} />
      <Items title="Education" name="Education entry" items={profile.education} onChange={set("education")} labels={labels}
        fields={[{ key: "degree", label: "Degree" }, { key: "institution", label: "Institution" }, { key: "dates", label: "Dates" }, { key: "details", label: "Details" }]}
        blank={() => ({ ...newItem(), degree: "", institution: "", dates: "" })} />
      <Items title="Experience" name="Experience" items={profile.experience} onChange={set("experience")} labels={labels}
        fields={[{ key: "title", label: "Title" }, { key: "organisation", label: "Organisation" }, { key: "dates", label: "Dates" }]}
        blank={() => ({ ...newItem(), title: "", organisation: "", dates: "", highlights: [] })}>
        {(entry, change) => <Highlights items={entry.highlights} labels={labels} onChange={(highlights) => change({ ...entry, highlights })} />}
      </Items>
      <Items title="Projects" name="Project" items={profile.projects} onChange={set("projects")} labels={labels}
        fields={[{ key: "name", label: "Name" }, { key: "dates", label: "Dates" }]}
        blank={() => ({ ...newItem(), name: "", dates: "", highlights: [] })}>
        {(entry, change) => <Highlights items={entry.highlights} labels={labels} onChange={(highlights) => change({ ...entry, highlights })} />}
      </Items>
      <Items title="Publications and awards" name="Publication or award" items={profile.publicationsAndAwards} onChange={set("publicationsAndAwards")}
        labels={labels} fields={[{ key: "text", label: "Text", long: true }]} blank={() => ({ ...newItem(), text: "" })} />
      <Items title="Hard skills" name="Hard skill" items={profile.hardSkills} onChange={set("hardSkills")} labels={labels}
        fields={[{ key: "name", label: "Skill" }]} blank={() => ({ ...newItem(), name: "" })}>
        {(skill) => <button type="button" onClick={() => move("hardSkills", "softSkills", skill.id)}>Move to soft skills</button>}
      </Items>
      <Items title="Soft skills" name="Soft skill" items={profile.softSkills} onChange={set("softSkills")} labels={labels}
        fields={[{ key: "name", label: "Skill" }]} blank={() => ({ ...newItem(), name: "" })}>
        {(skill) => <button type="button" onClick={() => move("softSkills", "hardSkills", skill.id)}>Move to hard skills</button>}
      </Items>
      <Items title="Languages" name="Language" items={profile.languages} onChange={set("languages")} labels={labels}
        fields={[{ key: "language", label: "Language" }]} blank={() => ({ ...newItem(), language: "" })}>
        {(language, change) => (
          <>
            <label>
              Level
              <select value={language.level ?? ""} onChange={(event) => change({ ...language, level: LEVELS.find((level) => level === event.target.value) })}>
                <option value="">Not stated</option>
                {LEVELS.map((level) => <option key={level}>{level}</option>)}
              </select>
            </label>
            {language.level && language.levelSource && <SourceNote title="Level source" source={language.levelSource} labels={labels} />}
          </>
        )}
      </Items>
      <section aria-label="Details">
        <h2>Details</h2>
        <fieldset>
          <label>
            Work authorisation
            <input value={workAuthorisation?.text ?? ""} onChange={({ target: { value } }) =>
              set("workAuthorisation")(value ? { ...(workAuthorisation ?? newItem()), text: value } : undefined)} />
          </label>
          {workAuthorisation && <SourceNote source={workAuthorisation.source} labels={labels} />}
          <label>
            Salary floor (gross euros per year)
            <input type="number" min={0} step={1} value={salaryFloor ?? ""} onChange={({ target: { value } }) => set("salaryFloor")(value ? Number(value) : undefined)} />
          </label>
          <label>
            Notes on the career gap
            <textarea value={careerGapNotes ?? ""} onChange={({ target: { value } }) => set("careerGapNotes")(value || undefined)} />
          </label>
        </fieldset>
      </section>
      <div className="row">
        <button disabled={pending} value="save">Save draft</button>
        <button disabled={pending} value="confirm">Save and see the changes</button>
      </div>
      {message && <p role={message.error ? "alert" : "status"} className={message.error ? "error" : undefined}>{message.text}</p>}
    </form>
  );
}

function Highlights(props: { items: Profile["projects"][number]["highlights"]; labels: Labels; onChange: (items: Profile["projects"][number]["highlights"]) => void }) {
  return <Items {...props} title="Highlights" name="Highlight" level={3} fields={[{ key: "text", label: "Text", long: true }]} blank={() => ({ ...newItem(), text: "" })} />;
}

function Items<T extends Item>({ title, name, level = 2, items, fields, labels, blank, onChange, children }: {
  title: string;
  name: string;
  level?: 2 | 3;
  items: T[];
  fields: Field<T>[];
  labels: Labels;
  blank: () => T;
  onChange: (items: T[]) => void;
  children?: (item: T, change: (item: T) => void) => ReactNode;
}) {
  const Heading = `h${level}` as const;
  const change = (changed: T) => onChange(items.map((item) => (item.id === changed.id ? changed : item)));
  return (
    <section aria-label={title}>
      <Heading>{title}</Heading>
      {items.map((item, i) => (
        <fieldset key={item.id} aria-label={`${name} ${i + 1}`}>
          {fields.map(({ key, label, long }, position) => {
            const Input = long ? "textarea" : "input";
            return (
              <label key={key}>
                {label}
                <Input required={position === 0} value={String(item[key] ?? "")} onChange={(event) => change({ ...item, [key]: event.target.value })} />
              </label>
            );
          })}
          <SourceNote source={item.source} labels={labels} />
          {children?.(item, change)}
          <button type="button" onClick={() => onChange(items.filter(({ id }) => id !== item.id))}>Delete {name.toLowerCase()}</button>
        </fieldset>
      ))}
      <button type="button" onClick={() => onChange([...items, blank()])}>Add {name.toLowerCase()}</button>
    </section>
  );
}
