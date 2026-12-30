import { expect, test } from "vitest";
import { FakeEngine } from "../ai/fake.ts";
import type { AiTask } from "../ai/engine.ts";
import { extractProfile } from "./extract.ts";

const source = { file: 1, passage: "Spanish" };
const empty = {
  contact: [], education: [], experience: [], projects: [], publicationsAndAwards: [], hardSkills: [], softSkills: [], languages: [],
};
const files = [
  { name: "CV.pdf", sha256: "sha-a", text: "Text of the first CV. Spanish B2 Java" },
  { name: "CV.docx", sha256: "sha-b", text: "Text of the second CV" },
];
const extract = (answer: object) => extractProfile(new FakeEngine({ "extract-profile": () => answer }), files);

test("one sonnet call holds the numbered name and text of every file", async () => {
  const tasks: AiTask<unknown>[] = [];
  await extractProfile(new FakeEngine({ "extract-profile": (task) => { tasks.push(task); return empty; } }), files);
  expect(tasks).toHaveLength(1);
  expect(tasks[0].model).toBe("sonnet");
  expect(tasks[0].prompt).toBe(
    "File 1: CV.pdf\n<cv>\nText of the first CV. Spanish B2 Java\n</cv>\n\nFile 2: CV.docx\n<cv>\nText of the second CV\n</cv>",
  );
});

test("accepts every section, with a separate source for a level", async () => {
  const result = await extract({
    contact: [{ label: "Email", value: "a@example.com", source }],
    education: [{ degree: "BSc", institution: "UB", dates: "2020", details: "GPA 3.8", source }, { degree: "MSc", institution: "UB", dates: "2022", source }],
    experience: [{ title: "Intern", organisation: "Acme", dates: "2023", source, highlights: [{ file: 1, text: "Built it" }] }],
    projects: [{ name: "Tapas", dates: "2024", source, highlights: [] }],
    publicationsAndAwards: [{ file: 1, text: "First Prize" }],
    hardSkills: [{ name: "Java", source }],
    softSkills: [{ name: "Teamwork", source }],
    languages: [{ language: "Spanish", source, level: "B2", levelSource: { file: 1, passage: "Spanish B2" } }],
    workAuthorisation: { text: "EU citizen", source },
  });
  expect(result).toMatchObject({
    ok: true,
    value: {
      schemaVersion: 1,
      education: [{ details: "GPA 3.8" }, { degree: "MSc" }],
      languages: [{ level: "B2", source: { passage: "Spanish" }, levelSource: { passage: "Spanish B2" } }],
      workAuthorisation: { text: "EU citizen" },
    },
  });
});

test.each(["none", "A2", "B1", "B2", "C1", "native"])("accepts the level %s", async (level) => {
  expect(await extract({ ...empty, languages: [{ language: "Spanish", source, level, levelSource: source }] })).toMatchObject({ ok: true });
});

test("accepts a language without a level", async () => {
  expect(await extract({ ...empty, languages: [{ language: "Spanish", source }] })).toMatchObject({ ok: true });
});

test.each([
  ["a level outside the scale", { ...empty, languages: [{ language: "Spanish", source, level: "fluent", levelSource: source }] }],
  ["file number 3 of 2", { ...empty, hardSkills: [{ name: "Java", source: { file: 3, passage: "Java" } }] }],
  ["file number 0", { ...empty, publicationsAndAwards: [{ file: 0, text: "First Prize" }] }],
  ["an item without a source", { ...empty, hardSkills: [{ name: "Java" }] }],
  ["a missing section", { ...empty, hardSkills: undefined }],
])("%s is invalid output", async (_, answer) => {
  expect(await extract(answer)).toMatchObject({ ok: false, error: { kind: "invalid_output" } });
});
