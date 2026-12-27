import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { FakeEngine } from "../ai/fake.ts";
import { countingEngine, fixture, stored, tempApp } from "../test-app.ts";
import { discardDraft, getDraft } from "./draft.ts";
import { isExtracting, uploadCvs } from "./upload.ts";
import { confirmDraft } from "./versions.ts";

const NOTHING = { files: [], rows: 0 };
const sha = (file: string) => createHash("sha256").update(fixture(file).bytes).digest("hex");

test("a PDF and a DOCX in one upload give one call and one draft linked to both files", async () => {
  const app = tempApp();
  const { engine, calls } = countingEngine();
  expect(await uploadCvs(app, engine, [fixture("cv.pdf", "CV.pdf"), fixture("cv.docx", "CV.docx")])).toEqual({ ok: true });
  expect(calls).toHaveLength(1);
  const draft = getDraft(app)!;
  expect(draft).toMatchObject({ kind: "upload", baseVersion: null });
  expect(draft.data.experience[0].highlights).toHaveLength(3);
  expect(draft.files.map((f) => [f.sha256, f.originalName]).sort()).toEqual([[sha("cv.pdf"), "CV.pdf"], [sha("cv.docx"), "CV.docx"]].sort());
  expect(stored(app).files.sort()).toEqual([`${sha("cv.pdf")}.pdf`, `${sha("cv.docx")}.docx`].sort());
});

test("the same file chosen twice is used once", async () => {
  const app = tempApp();
  const { engine, calls } = countingEngine();
  await uploadCvs(app, engine, [fixture("cv.pdf", "a.pdf"), fixture("cv.pdf", "b.pdf")]);
  expect(calls[0].prompt).not.toContain("File 2");
  expect(getDraft(app)!.files.map((f) => f.originalName)).toEqual(["a.pdf"]);
});

test("one bad file rejects the whole upload before any call, and every bad file is named", async () => {
  const app = tempApp();
  const { engine, calls } = countingEngine();
  const result = await uploadCvs(app, engine, ["cv.pdf", "cv.txt", "damaged.pdf", "password.pdf", "no-text.pdf"].map((f) => fixture(f)));
  expect(result).toMatchObject({ ok: false, retry: false });
  const message = result.ok ? "" : result.message;
  expect(message).toContain("cv.txt is not a PDF or DOCX file");
  expect(message).toContain("damaged.pdf is damaged");
  expect(message).toContain("password.pdf is password-protected");
  expect(message).toContain("no-text.pdf holds no text");
  expect(message).not.toMatch(/\bcv\.pdf/);
  expect(calls).toHaveLength(0);
  expect(stored(app)).toEqual(NOTHING);
});

test("an upload is refused while a draft exists, and the draft stays as it was", async () => {
  const app = tempApp();
  const { engine, calls } = countingEngine();
  await uploadCvs(app, engine, [fixture("cv.pdf")]);
  const before = getDraft(app);
  expect(await uploadCvs(app, engine, [fixture("cv.docx")])).toMatchObject({ ok: false, message: expect.stringContaining("draft already exists") });
  expect(getDraft(app)).toEqual(before);
  expect(calls).toHaveLength(1);
});

test("an upload is refused once a version is confirmed", async () => {
  const app = tempApp();
  const { engine, calls } = countingEngine();
  await uploadCvs(app, engine, [fixture("cv.pdf")]);
  confirmDraft(app);
  expect(await uploadCvs(app, engine, [fixture("cv.docx")])).toMatchObject({ ok: false, message: expect.stringContaining("already confirmed") });
  expect(calls).toHaveLength(1);
});

test("a second upload during an extraction is refused, and only one call is made", async () => {
  const app = tempApp();
  let resume!: () => void;
  const { engine, calls } = countingEngine(new Promise((resolve) => (resume = resolve)));
  const first = uploadCvs(app, engine, [fixture("cv.pdf")]);
  expect(isExtracting()).toBe(true);
  expect(await uploadCvs(app, engine, [fixture("cv.docx")])).toMatchObject({ ok: false, message: "An extraction is already running." });
  resume();
  expect(await first).toEqual({ ok: true });
  expect(calls).toHaveLength(1);
  expect(isExtracting()).toBe(false);
});

test.each(["invalid.pdf", "failed.pdf", "usage-limit.pdf", "not-logged-in.pdf", "cli-not-found.pdf"])(
  "after %s nothing is stored, no second call is made and a manual retry works",
  async (name) => {
    const app = tempApp();
    const { engine, calls } = countingEngine();
    expect(await uploadCvs(app, engine, [fixture("cv.pdf", name)])).toMatchObject({ ok: false, retry: true });
    expect(calls).toHaveLength(1);
    expect(stored(app)).toEqual(NOTHING);
    expect(await uploadCvs(app, engine, [fixture("cv.pdf")])).toEqual({ ok: true });
  },
);

test("after a timeout nothing is stored and a later upload works", async () => {
  const app = tempApp();
  // What the engine returns once it has stopped the call; cli.test.ts covers the 5 minutes.
  const timedOut = new FakeEngine({ "extract-profile": () => ({ error: { kind: "failed", message: "Claude did not answer within 5 minutes, so the call was stopped." } }) });
  expect(await uploadCvs(app, timedOut, [fixture("cv.pdf")])).toMatchObject({ ok: false, message: expect.stringContaining("5 minutes"), retry: true });
  expect(stored(app)).toEqual(NOTHING);
  expect(await uploadCvs(app, countingEngine().engine, [fixture("cv.pdf")])).toEqual({ ok: true });
});

test("a save that fails after a successful call leaves no rows and no files", async () => {
  const app = tempApp();
  const { engine } = countingEngine();
  app.db.$client.exec("create trigger broken before insert on profile_draft begin select raise(abort, 'disk full'); end");
  expect(await uploadCvs(app, engine, [fixture("cv.pdf")])).toMatchObject({ ok: false, message: expect.stringContaining("could not be saved"), retry: true });
  expect(stored(app)).toEqual(NOTHING);
  app.db.$client.exec("drop trigger broken");
  expect(await uploadCvs(app, engine, [fixture("cv.pdf")])).toEqual({ ok: true });
});

test("an engine that throws still frees the app for the next upload", async () => {
  const app = tempApp();
  const broken = new FakeEngine({ "extract-profile": () => { throw new Error("bug"); } });
  await expect(uploadCvs(app, broken, [fixture("cv.pdf")])).rejects.toThrow("bug");
  expect(isExtracting()).toBe(false);
  discardDraft(app);
  expect(stored(app)).toEqual(NOTHING);
});
