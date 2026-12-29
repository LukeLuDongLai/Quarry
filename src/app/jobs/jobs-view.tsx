"use client";

import { useState } from "react";
import type { Job, NewJob } from "@/core/jobs/records.ts";
import { PageMain } from "../page-main.tsx";
import { Pane } from "../pane.tsx";
import { JobForm } from "./job-form.tsx";
import { WORK_MODE_LABELS } from "./work-modes.ts";

const EMPTY: NewJob = { company: "", title: "", location: "", workMode: "not-stated", url: "", jdText: "" };

export function JobsView({ jobs }: { jobs: Job[] }) {
  const [open, setOpen] = useState<number | "form">();
  // Kept here, so that opening a job does not lose a half-filled form.
  const [entered, setEntered] = useState(EMPTY);
  const job = jobs.find(({ id }) => id === open);
  const close = () => setOpen(undefined);

  return (
    <>
      <PageMain title="Jobs" besidePane={open !== undefined} actions={<button className="primary" onClick={() => setOpen("form")}>Add a job</button>}>
        {jobs.length === 0 ? <p className="card">No jobs yet.</p> : (
          <table aria-label="Jobs">
            <thead><tr><th>Title</th><th>Company</th><th>Work mode</th><th>Location</th><th>Added on</th></tr></thead>
            <tbody>
              {jobs.map(({ id, title, company, workMode, location, addedOn }) => (
                <tr key={id} aria-selected={id === open} onClick={() => setOpen(id)}>
                  <td><button>{title}</button></td><td>{company}</td><td>{WORK_MODE_LABELS[workMode]}</td><td>{location}</td><td>{addedOn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </PageMain>
      {(job || open === "form") && (
        <Pane label="Job details" header={<h2>{job ? job.title : "Add a job"}</h2>} onClose={close}>
          {job ? <Details key={job.id} job={job} /> : <JobForm job={entered} setJob={setEntered} onAdded={({ id }) => { setEntered(EMPTY); setOpen(id); }} />}
        </Pane>
      )}
    </>
  );
}

function Details({ job }: { job: Job }) {
  const facts = {
    Company: job.company, Location: job.location, "Work mode": WORK_MODE_LABELS[job.workMode], ...(job.url && { URL: job.url }),
    Source: job.source, "Added on": job.addedOn, "Profile version": job.profileVersion ?? "None",
  };
  return (
    <>
      <dl className="facts">{Object.entries(facts).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      <div className="quote">{job.jdText}</div>
    </>
  );
}
