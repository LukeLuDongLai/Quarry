import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { countingEngine, fixture, tempApp } from "../test-app.ts";
import { startEdit } from "../profile/draft.ts";
import { uploadCvs } from "../profile/upload.ts";
import { confirmDraft } from "../profile/versions.ts";
import { addJob, listJobs, type NewJob } from "./records.ts";

const job: NewJob = { company: "Acme", title: "Engineer", location: "Barcelona", workMode: "hybrid", url: "", jdText: "Build things.\n\nIn Java." };

beforeEach(() => {
  vi.stubEnv("TZ", "Europe/Madrid");
  // 28 December in Barcelona, still 27 December in UTC.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-27T23:30:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("stores a job by hand with its source, the local date and no profile version", () => {
  const app = tempApp();
  expect(addJob(app, job)).toMatchObject({ ok: true, created: true });
  expect(listJobs(app)).toEqual([expect.objectContaining({
    company: "Acme", title: "Engineer", location: "Barcelona", workMode: "hybrid", url: null, jdText: "Build things.\n\nIn Java.",
    source: "manual", addedOn: "2026-12-28", profileVersion: null,
  })]);
});

test("records the profile version at entry, and a later one does not change it", async () => {
  const app = tempApp();
  await uploadCvs(app, countingEngine().engine, [fixture("cv.pdf")]);
  addJob(app, { ...job, title: "Before" });
  confirmDraft(app);
  addJob(app, { ...job, title: "After" });
  startEdit(app);
  confirmDraft(app);
  expect(listJobs(app).map((j) => [j.title, j.profileVersion])).toEqual([["After", 1], ["Before", null]]);
});

test("trims the required fields and names each one that is empty", () => {
  const app = tempApp();
  expect(addJob(app, { ...job, company: "  ", jdText: "\n" })).toEqual({ ok: false, missing: ["company", "jdText"] });
  expect(addJob(app, { ...job, title: "", location: " " })).toEqual({ ok: false, missing: ["title", "location"] });
  expect(listJobs(app)).toEqual([]);
  addJob(app, { ...job, company: " Acme " });
  expect(listJobs(app)[0].company).toBe("Acme");
});

test("the same job again creates nothing and returns the stored one", () => {
  const app = tempApp();
  const first = addJob(app, job);
  const again = addJob(app, { ...job, company: "ACME", title: "engineer.", jdText: "Another text" });
  expect(again).toEqual({ ...first, created: false });
  expect(listJobs(app)).toHaveLength(1);
});

test("keeps the URL as entered, without opening it", () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const app = tempApp();
  addJob(app, { ...job, url: "https://example.com/Jobs?id=1#apply" });
  expect(listJobs(app)[0].url).toBe("https://example.com/Jobs?id=1#apply");
  expect(fetch).not.toHaveBeenCalled();
});
