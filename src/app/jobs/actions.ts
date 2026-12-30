"use server";

import { revalidatePath } from "next/cache";
import { getAppData } from "@/core/db/client.ts";
import { addJob, type NewJob } from "@/core/jobs/records.ts";

export async function addJobAction(entered: NewJob) {
  const result = addJob(getAppData(), entered);
  if (result.ok && result.created) revalidatePath("/jobs");
  return result;
}
