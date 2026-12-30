import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { FakeEngine, fakeByFileName } from "./fake.ts";
import { getAiEngine } from "./index.ts";

const schema = z.object({ answer: z.number() });
const task = (name: string, prompt = "") => ({ name, system: "", prompt, schema, model: "sonnet" });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

test("returns the value or error set for each task name", async () => {
  const engine = new FakeEngine({
    add: () => ({ answer: 5 }),
    limited: () => ({ error: { kind: "usage_limit", message: "Later" } }),
  });
  expect(await engine.run(task("add"))).toEqual({ ok: true, value: { answer: 5 }, inputTokens: 0 });
  expect(await engine.run(task("limited"))).toEqual({ ok: false, error: { kind: "usage_limit", message: "Later" } });
});

test("a value in the wrong format is invalid output, as with the real engine", async () => {
  const result = await new FakeEngine({ add: () => ({ answer: "five" }) }).run(task("add"));
  expect(result).toMatchObject({ ok: false, error: { kind: "invalid_output" } });
});

test.each([
  ["usage-limit.pdf", "usage_limit"],
  ["failed.pdf", "failed"],
  ["invalid.pdf", "invalid_output"],
  ["not-logged-in.pdf", "not_logged_in"],
  ["cli-not-found.pdf", "cli_not_found"],
])("the uploaded file name %s gives the error %s", async (name, kind) => {
  const engine = new FakeEngine({ add: fakeByFileName(() => ({ answer: 5 })) });
  expect(await engine.run(task("add", `File 1: ${name}\n<cv>\ntext\n</cv>`))).toMatchObject({ ok: false, error: { kind } });
});

test("slow.pdf succeeds after a few seconds, any other name at once", async () => {
  vi.useFakeTimers();
  const engine = new FakeEngine({ add: fakeByFileName(() => ({ answer: 5 })) });
  expect(await engine.run(task("add", "File 1: CV.pdf\n"))).toMatchObject({ ok: true });
  let done = false;
  const slow = engine.run(task("add", "File 1: slow.pdf\n")).then((result) => { done = true; return result; });
  await vi.advanceTimersByTimeAsync(2000);
  expect(done).toBe(false);
  await vi.advanceTimersByTimeAsync(5000);
  expect(await slow).toMatchObject({ ok: true });
});

test("fake mode never starts Claude, not even for its version", async () => {
  const bin = mkdtempSync(join(tmpdir(), "quarry-bin-"));
  const marker = join(bin, "called");
  writeFileSync(join(bin, "claude"), `#!/bin/sh\necho called > "${marker}"\n`);
  chmodSync(join(bin, "claude"), 0o755);
  vi.stubEnv("PATH", `${bin}:${process.env.PATH}`);
  vi.stubEnv("QUARRY_AI_ENGINE", "fake");
  await getAiEngine().run(task("extract-profile", "File 1: failed.pdf\n"));
  expect(existsSync(marker)).toBe(false);
  rmSync(bin, { recursive: true });
});
