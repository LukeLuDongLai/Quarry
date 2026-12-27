import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { getAiEngine } from "../ai/index.ts";
import { extractCvText } from "../cv-text/extract.ts";
import { extractProfile } from "./extract.ts";
import type { ExtractedProfile, Profile } from "./schemas.ts";
import { passageFound, toProfile, uniqueByContent } from "./sources.ts";

const empty: ExtractedProfile = {
  contact: [], education: [], experience: [], projects: [], publicationsAndAwards: [], hardSkills: [], softSkills: [], languages: [],
};
const file = (text: string, sha256 = "sha-a", name = "CV.pdf") => ({ name, sha256, text });

test.each([
  ["a passage that crosses a line break", "serves telemetry from 40\nwarehouse robots", "from 40 warehouse robots"],
  ["runs of spaces and tabs", "Backend \t Intern", "Backend Intern"],
  ["en and em dashes", "Jul 2022 – Sep 2022 — Acme", "Jul 2022 - Sep 2022 - Acme"],
  ["curly quotes", "“Low-Cost” at the faculty’s day", "\"Low-Cost\" at the faculty's day"],
  ["a bullet", "• Built a REST API", "Built a REST API"],
  ["a bullet in the passage only", "Built a REST API", "• Built a REST API"],
  ["a skill followed by punctuation", "Java, Python", "Java"],
  ["a later occurrence", "JavaScript and Java", "Java"],
  ["C++ itself", "C++ and C#", "C++"],
  ["a name inside a dotted name", "Node.js", "Node"],
])("found: %s", (_, text, passage) => {
  expect(passageFound(passage, text)).toBe(true);
});

test.each([
  ["Java in JavaScript", "JavaScript", "Java"],
  ["C in C++ and C#", "C++ and C#", "C"],
  ["a word that ends in an accented letter", "Fictícia", "Fict"],
  ["other case", "java", "Java"],
  ["an empty passage", "Java", ""],
  ["a passage of only spaces or a bullet", "a • b", " • "],
])("not found: %s", (_, text, passage) => {
  expect(passageFound(passage, text)).toBe(false);
});

test("a highlight's text is its passage, so a reworded highlight is not found", () => {
  const profile = toProfile(
    { ...empty, projects: [{ name: "Tapas", dates: "", source: { file: 1, passage: "Tapas" }, highlights: [{ file: 1, text: "Built a REST API" }, { file: 1, text: "Created a REST API" }] }] },
    [file("Tapas\nBuilt a REST API")],
  );
  expect(profile.projects[0].highlights.map((h) => h.source)).toEqual([
    { kind: "cv", file: "sha-a", passage: "Built a REST API", found: true },
    { kind: "cv", file: "sha-a", passage: "Created a REST API", found: false },
  ]);
});

test("a passage is checked only against the file it names, also when two files share a name", () => {
  const files = [file("Java", "sha-a"), file("Python", "sha-b")];
  const profile = toProfile(
    { ...empty, hardSkills: [{ name: "Python", source: { file: 2, passage: "Python" } }, { name: "Python", source: { file: 1, passage: "Python" } }] },
    files,
  );
  expect(profile.hardSkills.map((s) => s.source)).toEqual([
    { kind: "cv", file: "sha-b", passage: "Python", found: true },
    { kind: "cv", file: "sha-a", passage: "Python", found: false },
  ]);
});

test("files with the same content are used once, files with the same name are both kept", () => {
  const files = [file("a", "sha-a", "CV.pdf"), file("a", "sha-a", "copy.pdf"), file("b", "sha-b", "CV.pdf")];
  expect(uniqueByContent(files)).toEqual([files[0], files[2]]);
});

test("every item gets its own id", () => {
  const skill = { name: "Java", source: { file: 1, passage: "Java" } };
  const profile = toProfile({ ...empty, hardSkills: [skill, skill] }, [file("Java")]);
  expect(new Set(profile.hardSkills.map((s) => s.id)).size).toBe(2);
});

test("a stated work authorisation keeps its passage", () => {
  const stated = { text: "EU citizen", source: { file: 1, passage: "EU citizen" } };
  expect(toProfile({ ...empty, workAuthorisation: stated }, [file("EU citizen")]).workAuthorisation).toMatchObject({
    text: "EU citizen", source: { kind: "cv", file: "sha-a", passage: "EU citizen", found: true },
  });
});

test("without one, work authorisation starts with the default, entered by me", () => {
  expect(toProfile(empty, [file("CV")]).workAuthorisation).toMatchObject({
    text: "Right to work in Spain, no sponsorship needed", source: { kind: "me" },
  });
});

test("a language stated as fluent keeps its passage and has no level", () => {
  const profile = toProfile({ ...empty, languages: [{ language: "Spanish", source: { file: 1, passage: "Spanish fluently" } }] }, [file("I speak Spanish fluently.")]);
  expect(profile.languages[0]).toMatchObject({ language: "Spanish", source: { found: true } });
  expect(profile.languages[0]).not.toHaveProperty("level");
  expect(profile.languages[0]).not.toHaveProperty("levelSource");
});

test("a level that comes without a passage is marked as not found", () => {
  const profile = toProfile({ ...empty, languages: [{ language: "Spanish", level: "C1", source: { file: 1, passage: "Spanish" } }] }, [file("Spanish")]);
  expect(profile.languages[0].levelSource).toEqual({ kind: "cv", file: "sha-a", passage: "", found: false });
});

/** The passages of every CV source in a profile, split by the mark the review form shows. */
function passages(profile: Profile) {
  const found: string[] = [], missing: string[] = [];
  JSON.stringify(profile, (_, value) => {
    if (value?.kind === "cv") (value.found ? found : missing).push(value.passage);
    return value;
  });
  return { found, missing };
}

test.each([
  ["the PDF", ["cv.pdf"], []],
  ["the DOCX", ["cv.docx"], []],
  ["both", ["cv.pdf", "cv.docx"], []],
  ["both in the other order", ["cv.docx", "cv.pdf"], []],
  ["passage-missing.pdf", ["passage-missing.pdf"], ["Expert in COBOL"]],
])("the fake extraction of %s has the expected missing passages", async (_, names, missing) => {
  process.env.QUARRY_AI_ENGINE = "fake";
  const files = await Promise.all(names.map(async (name) => {
    const fixture = name.endsWith(".docx") ? "cv.docx" : "cv.pdf";
    const bytes = new Uint8Array(readFileSync(join(import.meta.dirname, "../../../test-fixtures", fixture)));
    const text = await extractCvText({ name, bytes });
    if (!text.ok) throw new Error(text.reason);
    return { name, sha256: name, text: text.text };
  }));
  const result = await extractProfile(getAiEngine(), files);
  if (!result.ok) throw new Error(result.error.message);
  expect(passages(result.value).missing).toEqual(missing);
  expect(passages(result.value).found.length).toBeGreaterThan(8);
});
