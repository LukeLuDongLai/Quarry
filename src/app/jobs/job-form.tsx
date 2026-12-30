"use client";

import { startTransition, useActionState } from "react";
import type { Job, NewJob, RequiredField } from "@/core/jobs/records.ts";
import { addJobAction } from "./actions.ts";
import { WORK_MODE_LABELS } from "./work-modes.ts";

const REQUIRED_LABELS: Record<RequiredField, string> = { company: "Company", title: "Title", location: "Location", jdText: "JD text" };

export function JobForm({ job, setJob, onAdded }: { job: NewJob; setJob: (change: (current: NewJob) => NewJob) => void; onAdded: (job: Job) => void }) {
  const [result, submit, pending] = useActionState(async () => {
    const answer = await addJobAction(job);
    if (answer.ok && answer.created) onAdded(answer.job);
    return answer;
  }, null);
  const field = (key: keyof NewJob) => ({
    value: job[key],
    onChange: (event: { target: { value: string } }) => setJob((current) => ({ ...current, [key]: event.target.value })),
  });

  return (
    // Not `action={submit}`: React then resets the form, and with it the chosen work mode.
    <form className="job-form" onSubmit={(event) => { event.preventDefault(); startTransition(submit); }}>
      <label>Company<input {...field("company")} /></label>
      <label>Title<input {...field("title")} /></label>
      <label>Location<input {...field("location")} /></label>
      <label>
        Work mode
        <select {...field("workMode")}>
          {Object.entries(WORK_MODE_LABELS).map(([mode, label]) => <option key={mode} value={mode}>{label}</option>)}
        </select>
      </label>
      <label className="wide">URL (optional)<input {...field("url")} /></label>
      <label className="wide">JD text<textarea className="quote" rows={14} {...field("jdText")} /></label>
      <button className="primary" disabled={pending}>Add job</button>
      {result && !result.ok && <p role="alert" className="error">Fill in: {result.missing.map((key) => REQUIRED_LABELS[key]).join(", ")}</p>}
      {result?.ok && !result.created && <Existing job={result.job} />}
    </form>
  );
}

function Existing({ job }: { job: Job }) {
  return <p role="alert">This job is already in the list: {job.title} at {job.company}, {job.location}, added on {job.addedOn}.</p>;
}
