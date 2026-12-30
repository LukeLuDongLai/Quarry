import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { confirmStoredDraft, countingEngine, fixture, tempApp } from "../test-app.ts";
import { discardDraft, getDraft, saveDraft, startEdit } from "./draft.ts";
import { uploadCvs } from "./upload.ts";
import { confirmDraft, currentVersion, cvTexts, listVersions } from "./versions.ts";

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-27T10:00:00Z") }));
afterEach(() => vi.useRealTimers());

test("nothing is current until the first draft is confirmed as version 1", async () => {
  const app = tempApp();
  await uploadCvs(app, countingEngine().engine, [fixture("cv.pdf"), fixture("cv.docx")]);
  expect(currentVersion(app)).toBeUndefined();
  const { data } = getDraft(app)!;
  expect(confirmStoredDraft(app)).toEqual({ ok: true, number: 1 });
  expect(getDraft(app)).toBeUndefined();
  expect(currentVersion(app)).toMatchObject({ number: 1, confirmedAt: "2026-12-27T10:00:00.000Z", data });
  expect(currentVersion(app)!.files.map((f) => f.originalName).sort()).toEqual(["cv.docx", "cv.pdf"]);
});

test("the text of every CV file of a version can be read", async () => {
  const app = tempApp();
  await uploadCvs(app, countingEngine().engine, [fixture("cv.pdf"), fixture("cv.docx")]);
  confirmStoredDraft(app);
  const texts = cvTexts(app, currentVersion(app)!.files);
  expect(texts.find((file) => file.originalName === "cv.pdf")!.text).toContain("TapasFinder");
  expect(texts.find((file) => file.originalName === "cv.docx")!.text).toContain("PostgreSQL");
});

test("an edit changes the current profile only once it is confirmed, and never the earlier version", async () => {
  const app = tempApp();
  await uploadCvs(app, countingEngine().engine, [fixture("cv.pdf")]);
  confirmStoredDraft(app);
  const first = currentVersion(app)!;
  startEdit(app);
  saveDraft(app, getDraft(app)!.createdAt, { ...first.data, careerGapNotes: "Moved country" });
  expect(currentVersion(app)).toEqual(first);

  vi.setSystemTime(new Date("2026-12-28T10:00:00Z"));
  expect(confirmStoredDraft(app)).toEqual({ ok: true, number: 2 });
  expect(currentVersion(app)).toMatchObject({ number: 2, data: { careerGapNotes: "Moved country" } });
  const { data, ...summary } = first;
  expect(listVersions(app)).toEqual([{ number: 2, confirmedAt: "2026-12-28T10:00:00.000Z", files: first.files }, summary]);
  // No page opens an earlier version, so its stored snapshot is read directly.
  expect(JSON.parse(app.db.$client.prepare("select data from profile_versions where number = 1").pluck().get() as string)).toEqual(data);
});

test("confirming the same draft twice creates one version", async () => {
  const app = tempApp();
  await uploadCvs(app, countingEngine().engine, [fixture("cv.pdf")]);
  const { createdAt } = getDraft(app)!;
  confirmDraft(app, createdAt);
  expect(confirmDraft(app, createdAt)).toMatchObject({ ok: false, message: expect.stringContaining("no longer exists") });
  expect(listVersions(app)).toHaveLength(1);
});

test("a page opened for an earlier draft cannot confirm a newer one", async () => {
  const app = tempApp();
  await uploadCvs(app, countingEngine().engine, [fixture("cv.pdf")]);
  const { createdAt } = getDraft(app)!;
  discardDraft(app);
  vi.setSystemTime(new Date("2026-12-27T10:01:00Z"));
  await uploadCvs(app, countingEngine().engine, [fixture("cv.docx")]);
  const newer = getDraft(app);
  expect(confirmDraft(app, createdAt)).toMatchObject({ ok: false, message: expect.stringContaining("no longer exists") });
  expect(currentVersion(app)).toBeUndefined();
  expect(getDraft(app)).toEqual(newer);
});
