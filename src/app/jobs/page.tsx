import { connection } from "next/server";
import { getAppData } from "@/core/db/client.ts";
import { listJobs } from "@/core/jobs/records.ts";
import { JobForm } from "./job-form.tsx";
import { WORK_MODE_LABELS } from "./work-modes.ts";

export default async function JobsPage() {
  await connection();
  const jobs = listJobs(getAppData());
  return (
    <>
      <h1>Jobs</h1>
      <h2>Add a job</h2>
      <JobForm />
      <h2>Added jobs</h2>
      {jobs.length === 0 && <p>No jobs yet.</p>}
      <ul aria-label="Added jobs">
        {jobs.map((job) => (
          <li key={job.id}>
            <strong>{job.title}</strong> at {job.company}, {job.location} ({WORK_MODE_LABELS[job.workMode]})
            <p className="source">
              Added on {job.addedOn}, source: {job.source}, {job.profileVersion ? `profile version ${job.profileVersion}` : "no profile version"}
              {job.url && <>, {job.url}</>}
            </p>
            <details><summary>JD text</summary><pre>{job.jdText}</pre></details>
          </li>
        ))}
      </ul>
    </>
  );
}
