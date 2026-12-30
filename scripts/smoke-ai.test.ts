import { join } from "node:path";
import { expect, test } from "vitest";
import type { AiTask } from "../src/core/ai/engine.ts";
import { fakeExtraction } from "../src/core/ai/fake-extraction.ts";
import { FakeEngine } from "../src/core/ai/fake.ts";
import type { ExtractedProfile } from "../src/core/profile/schemas.ts";
import { smokeCheck } from "./smoke-ai.ts";

const version = "2.1.349";
/** Runs the check on the made-up CVs, with one change to a correct extraction. */
const run = (change: (profile: ExtractedProfile) => void = () => {}, paths: string[] = []) =>
  smokeCheck(new FakeEngine({
    "extract-profile": (task: AiTask<unknown>) => {
      const profile = fakeExtraction(task);
      change(profile);
      return profile;
    },
  }), version, paths);

test("a correct extraction of the made-up CVs passes every rule", async () => {
  const { passed, lines } = await run();
  expect(passed).toBe(true);
  expect(lines.filter((line) => line.startsWith("PASS"))).toHaveLength(8);
  expect(lines.filter((line) => line.startsWith("FAIL"))).toEqual([]);
});

test.each<[string, (profile: ExtractedProfile) => void]>([
  ["shared job", (p) => p.experience.push(p.experience[0])],
  ["shared job", (p) => p.experience[0].highlights.pop()],
  ["fluently", (p) => { p.languages[1].level = "C1"; }],
  ["work authorisation", (p) => { delete p.workAuthorisation; }],
  ["linked word", (p) => p.contact.pop()],
  ["publication", (p) => p.publicationsAndAwards.shift()],
  ["award", (p) => p.publicationsAndAwards.pop()],
  ["GPA", (p) => { delete p.education[0].details; }],
  ["SQLite", (p) => { p.hardSkills = p.hardSkills.filter((s) => s.name !== "SQLite"); }],
])("a wrong %s fails only that rule", async (rule, change) => {
  const { passed, lines } = await run(change);
  expect(passed).toBe(false);
  expect(lines.filter((line) => line.startsWith("FAIL"))).toEqual([expect.stringContaining(rule)]);
});

test("the report has the measurements, and no CV content or path", async () => {
  const cv = join(import.meta.dirname, "../test-fixtures/cv.pdf");
  const { passed, lines } = await run((p) => { p.hardSkills[0].source.passage = "Expert in COBOL"; }, [cv]);
  const report = lines.join("\n");
  expect(passed).toBe(true);
  expect(report).toMatch(/Result: valid/);
  expect(report).toMatch(/Passages found: \d+ of \d+/);
  expect(report).toMatch(/Input tokens: 0/);
  expect(report).toMatch(/Duration: \d+\.\d s/);
  expect(report).toContain("Claude Code: 2.1.349");
  expect(report).not.toMatch(/PASS|FAIL/);
  expect(report).not.toMatch(/Núria|COBOL|cv\.pdf|test-fixtures/);
});

test("an extraction in the wrong format fails", async () => {
  const { passed, lines } = await run((p) => { p.hardSkills[0].source.file = 9; });
  expect(passed).toBe(false);
  expect(lines.join("\n")).toMatch(/Result: invalid_output/);
});

test("a file that cannot be read is named by its number, without a call", async () => {
  const { passed, lines } = await run(() => { throw new Error("called"); }, [join(import.meta.dirname, "../test-fixtures/damaged.pdf")]);
  expect(passed).toBe(false);
  expect(lines).toEqual(["File 1 is damaged and cannot be read"]);
});
