"use client";

import { startTransition, useActionState, useState } from "react";
import type { Job, NewJob, RequiredField } from "@/core/jobs/records.ts";
import { addJobAction } from "./actions.ts";
import { WORK_MODE_LABELS } from "./work-modes.ts";

const EMPTY: NewJob = { company: "", title: "", location: "", workMode: "not-stated", url: "", jdText: "" };
const REQUIRED_LABELS: Record<RequiredField, string> = { company: "Company", title: "Title", location: "Location", jdText: "JD text" };

export function JobForm() {
  const [job, setJob] = useState(EMPTY);
  const [result, submit, pending] = useActionState(async () => {
    const answer = await addJobAction(job);
    if (answer.ok && answer.created) setJob(EMPTY);
    return answer;
  }, null);
  const field = (key: keyof NewJob) => ({
    value: job[key],
    onChange: (event: { target: { value: string } }) => setJob((current) => ({ ...current, [key]: event.target.value })),
  });

  return (
    // Not `action={submit}`: React then resets the form, and with it the chosen work mode.
    <form onSubmit={(event) => { event.preventDefault(); startTransition(submit); }}>
      <label>Company<input {...field("company")} /></label>
      <label>Title<input {...field("title")} /></label>
      <label>Location<input {...field("location")} /></label>
      <label>
        Work mode
        <select {...field("workMode")}>
          {Object.entries(WORK_MODE_LABELS).map(([mode, label]) => <option key={mode} value={mode}>{label}</option>)}
        </select>
      </label>
      <label>URL (optional)<input {...field("url")} /></label>
      <label>JD text<textarea className="long" {...field("jdText")} /></label>
      <button disabled={pending}>Add job</button>
      {result && !result.ok && <p role="alert" className="error">Fill in: {result.missing.map((key) => REQUIRED_LABELS[key]).join(", ")}</p>}
      {result?.ok && !result.created && <Existing job={result.job} />}
    </form>
  );
}

function Existing({ job }: { job: Job }) {
  return <p role="alert">This job is already in the list: {job.title} at {job.company}, {job.location}, added on {job.addedOn}.</p>;
}
