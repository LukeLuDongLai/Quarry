import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { openDb, type AppData } from "../db/client.ts";
import { migrateDb } from "../db/migrate.ts";
import { addJob, listJobs } from "../jobs/records.ts";
import { discardDraft, getDraft, startEdit } from "../profile/draft.ts";
import { uploadCvs } from "../profile/upload.ts";
import { listVersions } from "../profile/versions.ts";
import { confirmStoredDraft, countingEngine, fixture, stored, tempApp } from "../test-app.ts";
import { resetAllData } from "./reset.ts";

const upload = (app: AppData) => uploadCvs(app, countingEngine().engine, [fixture("cv.pdf")]);
const addOne = (app: AppData) => addJob(app, { company: "Acme", title: "Engineer", location: "Barcelona", workMode: "remote", url: "", jdText: "JD" });

/** Two versions, a draft, a CV file and a job. */
async function filledApp() {
  const app = tempApp();
  await upload(app);
  confirmStoredDraft(app);
  startEdit(app);
  confirmStoredDraft(app);
  startEdit(app);
  addOne(app);
  return app;
}
function expectEmpty(app: AppData) {
  expect(listVersions(app)).toEqual([]);
  expect(getDraft(app)).toBeUndefined();
  expect(listJobs(app)).toEqual([]);
  expect(stored(app)).toEqual({ files: [], rows: 0 });
}

test("deletes every version, draft, job and uploaded file", async () => {
  const app = await filledApp();
  expect(resetAllData(app)).toEqual({ ok: true });
  expectEmpty(app);
});

test("leaves nothing readable in the database files, also from a draft discarded before", async () => {
  const app = tempApp();
  await upload(app);
  discardDraft(app);
  await upload(app);
  confirmStoredDraft(app);
  const holdsCv = () => readdirSync(app.dataDir).filter((name) => name.startsWith("quarry.db"))
    .some((name) => readFileSync(join(app.dataDir, name)).includes("nuria@example.com"));
  expect(holdsCv()).toBe(true);
  expect(resetAllData(app)).toEqual({ ok: true });
  expect(holdsCv()).toBe(false);
});

test("says it did not finish while another process still reads the old data", async () => {
  const app = await filledApp();
  app.db.$client.pragma("busy_timeout = 0");
  const reader = openDb(app.dataDir);
  reader.$client.exec("begin; select * from cv_files");
  expect(resetAllData(app)).toMatchObject({ ok: false, message: expect.stringContaining("again") });
  reader.$client.close();
  expect(resetAllData(app)).toEqual({ ok: true });
});

test("keeps my own files and the applied migrations", async () => {
  const app = await filledApp();
  mkdirSync(join(app.dataDir, "cv"));
  writeFileSync(join(app.dataDir, "cv", "mine.pdf"), "mine");
  resetAllData(app);
  expect(existsSync(join(app.dataDir, "cv", "mine.pdf"))).toBe(true);
  expect(() => migrateDb(app.db)).not.toThrow();
});

test("the first version after a reset is version 1 again", async () => {
  const app = await filledApp();
  resetAllData(app);
  expect(await upload(app)).toEqual({ ok: true });
  expect(confirmStoredDraft(app)).toEqual({ ok: true, number: 1 });
});

test("is refused while an extraction runs, and deletes nothing", async () => {
  const app = tempApp();
  addOne(app);
  let resume!: () => void;
  const { engine } = countingEngine(new Promise((resolve) => (resume = resolve)));
  const running = uploadCvs(app, engine, [fixture("cv.pdf")]);
  expect(resetAllData(app)).toMatchObject({ ok: false, message: expect.stringContaining("extraction is running") });
  expect(listJobs(app)).toHaveLength(1);
  resume();
  expect(await running).toEqual({ ok: true });
});

test("a reset that fails can be run again to finish", async () => {
  const app = await filledApp();
  app.db.$client.exec("create trigger broken before delete on profile_versions begin select raise(abort, 'locked'); end");
  expect(resetAllData(app)).toMatchObject({ ok: false, message: expect.stringContaining("again") });
  app.db.$client.exec("drop trigger broken");
  expect(resetAllData(app)).toEqual({ ok: true });
  expectEmpty(app);
});
