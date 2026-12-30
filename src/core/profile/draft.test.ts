import { expect, test } from "vitest";
import type { AppData } from "../db/client.ts";
import { confirmStoredDraft, countingEngine, fixture, stored, tempApp } from "../test-app.ts";
import { diffProfiles } from "./diff.ts";
import { discardDraft, getDraft, saveDraft, startEdit } from "./draft.ts";
import type { Profile } from "./schemas.ts";
import { uploadCvs } from "./upload.ts";
import { currentVersion, cvTexts } from "./versions.ts";

const upload = (app: AppData) => uploadCvs(app, countingEngine().engine, [fixture("cv.pdf")]);
/** Saves the draft with a change made to a copy of it, as the review form does. */
function edit(app: AppData, change: (profile: Profile) => void): Profile {
  const data = structuredClone(getDraft(app)!.data);
  change(data);
  expect(saveDraft(app, getDraft(app)!.createdAt, data)).toEqual({ ok: true });
  return getDraft(app)!.data;
}

test("an edit starts from the current version, with its items, sources and files", async () => {
  const app = tempApp();
  await upload(app);
  confirmStoredDraft(app);
  expect(startEdit(app)).toEqual({ ok: true });
  expect(getDraft(app)).toMatchObject({ kind: "edit", baseVersion: 1, data: currentVersion(app)!.data, files: currentVersion(app)!.files });
});

test("the text of an uploaded draft's CV can be read, and is gone once the draft is discarded", async () => {
  const app = tempApp();
  await upload(app);
  const { files } = getDraft(app)!;
  expect(cvTexts(app, files)).toEqual([{ ...files[0], text: expect.stringContaining("Backend Intern") }]);
  discardDraft(app);
  expect(cvTexts(app, files)).toEqual([]);
});

test("an edit needs a confirmed version and no other draft", async () => {
  const app = tempApp();
  expect(startEdit(app)).toMatchObject({ ok: false });
  await upload(app);
  expect(startEdit(app)).toMatchObject({ ok: false, message: expect.stringContaining("draft already exists") });
  confirmStoredDraft(app);
  startEdit(app);
  const changed = edit(app, (p) => { p.careerGapNotes = "Parental leave"; });
  expect(startEdit(app)).toMatchObject({ ok: false, message: expect.stringContaining("draft already exists") });
  expect(getDraft(app)!.data).toEqual(changed);
});

test("discarding an upload deletes the draft, its CV files and their text", async () => {
  const app = tempApp();
  await upload(app);
  discardDraft(app);
  expect(getDraft(app)).toBeUndefined();
  expect(stored(app)).toEqual({ files: [], rows: 0 });
});

test("discarding an edit keeps the confirmed version and its files", async () => {
  const app = tempApp();
  await upload(app);
  confirmStoredDraft(app);
  const before = currentVersion(app);
  startEdit(app);
  edit(app, (p) => p.projects.pop());
  discardDraft(app);
  expect(getDraft(app)).toBeUndefined();
  expect(currentVersion(app)).toEqual(before);
  expect(stored(app).files).toHaveLength(1);
});

test("saving after the draft is gone says so", async () => {
  const app = tempApp();
  await upload(app);
  const { createdAt, data } = getDraft(app)!;
  discardDraft(app);
  expect(saveDraft(app, createdAt, data)).toMatchObject({ ok: false, message: expect.stringContaining("no longer exists") });
});

test("a form opened for an earlier draft cannot be saved over a newer one", async () => {
  const app = tempApp();
  await upload(app);
  const { createdAt, data } = getDraft(app)!;
  discardDraft(app);
  await uploadCvs(app, countingEngine().engine, [fixture("cv.docx")]);
  const newer = getDraft(app);
  expect(saveDraft(app, createdAt, data)).toMatchObject({ ok: false, message: expect.stringContaining("no longer exists") });
  expect(getDraft(app)).toEqual(newer);
});

test("an optional field typed in and cleared again changes nothing", async () => {
  const app = tempApp();
  await uploadCvs(app, countingEngine().engine, [fixture("cv.docx")]);
  confirmStoredDraft(app);
  startEdit(app);
  const { education } = getDraft(app)!.data;
  expect(education[0]).not.toHaveProperty("details");
  const after = edit(app, (p) => { p.education[0].details = ""; });
  expect(after.education[0].source).toEqual(education[0].source);
  expect(diffProfiles(currentVersion(app)!.data, after)).toEqual([]);
});

test("editing one highlight changes only that highlight's source", async () => {
  const app = tempApp();
  await upload(app);
  const before = getDraft(app)!.data;
  const after = edit(app, (p) => { p.experience[0].highlights[1].text += ", in six months"; });
  expect(after.experience[0].highlights[1]).toEqual({
    ...before.experience[0].highlights[1], text: expect.stringContaining("in six months"), source: { kind: "me" },
  });
  after.experience[0].highlights[1] = before.experience[0].highlights[1];
  expect(after).toEqual(before);
});

test("changing any value of a heading or detail makes it entered by me, and its highlights stay", async () => {
  const app = tempApp();
  await upload(app);
  const before = getDraft(app)!.data;
  const after = edit(app, (p) => {
    p.experience[0].dates = "2023";
    p.education[0].details = "GPA: 3.9/4.0";
    p.workAuthorisation!.text = "Spanish citizen";
  });
  expect([after.experience[0].source, after.education[0].source, after.workAuthorisation!.source]).toEqual(Array(3).fill({ kind: "me" }));
  expect(after.experience[0].highlights).toEqual(before.experience[0].highlights);
});

test("a level I add is entered by me, and the language keeps its passage", async () => {
  const app = tempApp();
  await upload(app);
  const before = getDraft(app)!.data.languages[1];
  const after = edit(app, (p) => { p.languages[1].level = "B2"; }).languages[1];
  expect(after).toEqual({ ...before, level: "B2", levelSource: { kind: "me" } });
});

test("a level I clear has no source, and a level I leave keeps its own", async () => {
  const app = tempApp();
  await upload(app);
  const before = getDraft(app)!.data.languages[0];
  expect(edit(app, (p) => { p.languages[0].language = "British English"; }).languages[0])
    .toEqual({ ...before, language: "British English", source: { kind: "me" } });
  const cleared = edit(app, (p) => { delete p.languages[0].level; }).languages[0];
  expect(cleared).not.toHaveProperty("levelSource");
});

test("a moved skill is in one list only and keeps its id and source", async () => {
  const app = tempApp();
  await upload(app);
  const skill = getDraft(app)!.data.hardSkills[0];
  const after = edit(app, (p) => p.softSkills.push(p.hardSkills.shift()!));
  expect(after.softSkills).toEqual([skill]);
  expect(after.hardSkills.map((s) => s.id)).not.toContain(skill.id);
});

test("an added item is entered by me, whatever source the form sends", async () => {
  const app = tempApp();
  await upload(app);
  const after = edit(app, (p) => p.hardSkills.push({ id: "new", name: "Go", source: { kind: "cv", file: "x", passage: "Go", found: true } }));
  expect(after.hardSkills.at(-1)).toEqual({ id: "new", name: "Go", source: { kind: "me" } });
});
