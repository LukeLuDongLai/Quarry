import { connection } from "next/server";
import { getAppData } from "@/core/db/client.ts";
import { listJobs } from "@/core/jobs/records.ts";
import { Sidebar } from "../sidebar.tsx";
import { JobsView } from "./jobs-view.tsx";

export default async function JobsPage() {
  await connection();
  return (
    <>
      <Sidebar current="jobs" />
      <JobsView jobs={listJobs(getAppData())} />
    </>
  );
}
