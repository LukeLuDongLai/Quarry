import type { Job } from "@/core/jobs/records.ts";

export const WORK_MODE_LABELS: Record<Job["workMode"], string> = {
  "not-stated": "Not stated", "on-site": "On-site", hybrid: "Hybrid", remote: "Remote",
};
