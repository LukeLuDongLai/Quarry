import { desc, eq } from "drizzle-orm";
import type { AppData } from "../db/client.ts";
import { jobs, type WORK_MODES } from "../db/schema.ts";
import { currentVersion } from "../profile/versions.ts";
import { fingerprint } from "./fingerprint.ts";

export type Job = typeof jobs.$inferSelect;
export type NewJob = { company: string; title: string; location: string; workMode: (typeof WORK_MODES)[number]; url: string; jdText: string };
const REQUIRED = ["company", "title", "location", "jdText"] as const;
export type RequiredField = (typeof REQUIRED)[number];

/** Stores a job entered by hand, or returns the stored job with the same fingerprint. */
export function addJob(app: AppData, entered: NewJob): { ok: true; created: boolean; job: Job } | { ok: false; missing: RequiredField[] } {
  const required = Object.fromEntries(REQUIRED.map((field) => [field, entered[field].trim()])) as Record<RequiredField, string>;
  const missing = REQUIRED.filter((field) => !required[field]);
  if (missing.length) return { ok: false, missing };

  const key = fingerprint(required);
  const created = app.db.insert(jobs).values({
    ...required, workMode: entered.workMode, url: entered.url.trim() || null, source: "manual", addedOn: localDate(new Date()),
    profileVersion: currentVersion(app)?.number ?? null, fingerprint: key,
  }).onConflictDoNothing({ target: jobs.fingerprint }).returning().get();
  return { ok: true, created: !!created, job: created ?? app.db.select().from(jobs).where(eq(jobs.fingerprint, key)).get()! };
}

/** The newest job first. */
export function listJobs({ db }: AppData): Job[] {
  return db.select().from(jobs).orderBy(desc(jobs.id)).all();
}

function localDate(date: Date): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}
