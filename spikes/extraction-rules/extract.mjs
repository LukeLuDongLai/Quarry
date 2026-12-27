// Spike for RAID A6 and A7: with the M1 prompt and schema (design, decision 6), does Claude follow the
// untested extraction rules, and does it combine two CVs without repeating a shared item?
// Usage: node extract.mjs <run-name>      one real call, then the checks
//        node extract.mjs <run-name> check   only the checks, on a saved run
// The CVs are made up. They are stored as text, in the form the extractors return.
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";

const [run, checkOnly] = process.argv.slice(2);
const names = ["CV.pdf", "CV.docx"];
const texts = await Promise.all(names.map((n) => readFile(new URL(`cvs/${n}.txt`, import.meta.url), "utf8")));

const Source = z.object({ file: z.number().int(), passage: z.string() });
const Item = (shape) => z.object({ ...shape, source: Source });
const Copy = z.object({ file: z.number().int(), text: z.string() });
const Level = z.enum(["none", "A2", "B1", "B2", "C1", "native"]);
const ExtractedProfile = z.object({
  contact: z.array(Item({ label: z.string(), value: z.string() })),
  education: z.array(Item({ degree: z.string(), institution: z.string(), dates: z.string(), details: z.string().optional() })),
  experience: z.array(Item({ title: z.string(), organisation: z.string(), dates: z.string(), highlights: z.array(Copy) })),
  projects: z.array(Item({ name: z.string(), dates: z.string(), highlights: z.array(Copy) })),
  publicationsAndAwards: z.array(Copy),
  hardSkills: z.array(Item({ name: z.string() })),
  softSkills: z.array(Item({ name: z.string() })),
  languages: z.array(Item({ language: z.string(), level: Level.optional(), levelSource: Source.optional() })),
  workAuthorisation: Item({ text: z.string() }).optional(),
});

const system = `Extract one candidate profile from the CVs the user sends.

Rules:
- Every item has a source: "file" is the number of the CV file, and "passage" is the shortest span of that file's text that supports the item.
- Copy each passage exactly, character for character: same spelling, punctuation, symbols and case. Do not paraphrase, shorten with "...", or join text that is not next to each other.
- A line break inside a sentence is only page layout. A passage may cross it: write a space there.
- Extract only what the CVs state. Leave a list empty if the CVs have nothing for it.
- Combine all files into one profile. List an item that several files share once, with the fullest wording and the file that wording is in. Highlights are items too: a job in two files is listed once, with the different highlights of both, each with its own file.
- A highlight, publication or award is one bullet or sentence, copied in full from its first word to its last, however many lines it covers. Its "text" is that exact copy, without the bullet symbol. Never shorten, reword or drop a part of it.
- List each publication and each award as a separate entry in "publicationsAndAwards".
- Put a GPA or honours in the "details" of its education entry.
- Take hard skills from the whole CV, projects and experience included, and list each skill once.
- List one hard skill per item. A combined entry such as "Java (Spring Boot)" becomes "Java" and "Spring Boot", each with the same passage.
- Give a language a "level" and "levelSource" only when the CV states the level as one of none, A2, B1, B2, C1, native. If it uses other words, such as "fluent", leave both out. Never convert words into a level.
- Set "workAuthorisation" only when a CV states it, copied as written.`;
const prompt = texts.map((t, i) => `File ${i + 1}: ${names[i]}\n<cv>\n${t}\n</cv>`).join("\n\n");

const outDir = join(import.meta.dirname, "out");
const outFile = join(outDir, `${run}.json`);
if (!checkOnly) {
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY;
  delete env.CLAUDE_CODE_OAUTH_TOKEN;
  const cwd = join(tmpdir(), "quarry-ai");
  await mkdir(cwd, { recursive: true });
  await mkdir(outDir, { recursive: true });
  const args = ["-p", "--output-format", "json", "--no-session-persistence", "--tools", "",
    "--setting-sources", "project", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}',
    "--disable-slash-commands", "--model", "sonnet", "--system-prompt", system,
    "--json-schema", JSON.stringify(z.toJSONSchema(ExtractedProfile, { target: "draft-7" }))];
  const started = Date.now();
  const { code, stdout, stderr } = await new Promise((resolve, reject) => {
    const child = spawn("claude", args, { cwd, env });
    let stdout = "", stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, stdout, stderr }));
    child.stdin.end(prompt);
  });
  await writeFile(outFile, stdout);
  console.log(`exit ${code}, wall ${Date.now() - started} ms ${stderr.trim()}`);
}

const out = JSON.parse(await readFile(outFile, "utf8"));
const u = out.usage ?? {};
console.log(`is_error ${out.is_error}, api_error ${out.api_error ?? "-"}, duration_ms ${out.duration_ms}, input ${(u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0)}, output ${u.output_tokens}`);
if (out.is_error) process.exit(1);
const p = ExtractedProfile.parse(out.structured_output);

// Matching as in design decision 6: normalised, whole words, never empty.
const fold = (s) => s.replace(/[\u2013\u2014]/g, "-").replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'")
  .replace(/\u2022/g, " ").replace(/\s+/g, " ").trim();
const folded = texts.map(fold);
const found = ({ file, passage }) => {
  const text = folded[file - 1] ?? "", q = fold(passage), word = /[\p{L}\p{N}+#]/u;
  if (!q) return false;
  for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + 1))
    if (!word.test(text[i - 1] ?? " ") && !word.test(text[i + q.length] ?? " ")) return true;
  return false;
};
const sources = [];
const walk = (n) => {
  if (Array.isArray(n)) return n.forEach(walk);
  if (!n || typeof n !== "object") return;
  if ("passage" in n) sources.push(n);
  else if ("file" in n) sources.push({ file: n.file, passage: n.text });
  else Object.values(n).forEach(walk);
};
walk(p);

const same = (a, b) => fold(a) === fold(b);
const once = (list, name) => list.filter((x) => x.toLowerCase() === name.toLowerCase()).length === 1;
const skills = p.hardSkills.map((s) => s.name);
const lang = (name) => p.languages.filter((l) => l.language === name);
const copies = (list, text, file) => list.filter((h) => same(h.text, text) && (!file || h.file === file)).length === 1;
const acme = p.experience[0]?.highlights ?? [];
const H = {
  api: "Built a REST API in Java and Spring Boot that serves telemetry from 40 warehouse robots to the operations dashboard",
  tests: "Wrote integration tests that cut failed releases from five a month to one, working with two senior engineers",
  sql: "Moved nightly report jobs to PostgreSQL, reducing their run time from 50 minutes to 8",
  publication: "N. Example, J. Sample. “Low-Cost Path Planning for Warehouse Robots.” Fictional Conference on Robotics, 2024",
  award: "First Prize, HackFictícia Barcelona 2023, among 45 teams",
};
const checks = {
  "A6 publication, in full": copies(p.publicationsAndAwards, H.publication, 1),
  "A6 award, in full": copies(p.publicationsAndAwards, H.award, 1),
  "A6 nothing else in publications and awards": p.publicationsAndAwards.length === 2,
  "A6 GPA in the education details": p.education.some((e) => e.details?.includes("3.8/4.0")),
  "A6 skill named only in a project (SQLite, React)": once(skills, "SQLite") && once(skills, "React"),
  "A6 skill named only in experience (PostgreSQL)": once(skills, "PostgreSQL"),
  "A6 combined skill split (Java, Spring Boot)": once(skills, "Java") && once(skills, "Spring Boot"),
  "A6 work authorisation as written": !!p.workAuthorisation && same(p.workAuthorisation.text, "Right to work in Spain, EU citizen"),
  "A6 fluent: language kept, level empty": lang("Spanish").length === 1 && !lang("Spanish")[0].level && !lang("Spanish")[0].levelSource,
  "A6 stated levels kept (C1, native)": lang("English")[0]?.level === "C1" && lang("Catalan")[0]?.level === "native",
  "A7 shared job listed once": p.experience.length === 1,
  "A7 shared highlight listed once": copies(acme, H.api),
  "A7 highlight only in file 1": copies(acme, H.tests, 1),
  "A7 highlight only in file 2": copies(acme, H.sql, 2),
  "A7 no other highlights": acme.length === 3,
  "A7 shared education listed once": p.education.length === 1,
  "A7 no repeated skill": new Set(skills.map((s) => s.toLowerCase())).size === skills.length,
  "A7 no repeated language": p.languages.length === 3,
  "A7 no repeated contact detail": new Set(p.contact.map((c) => c.value)).size === p.contact.length,
  "Every passage found in its file": sources.every(found),
};
for (const [name, ok] of Object.entries(checks)) console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
console.log(`passages found: ${sources.filter(found).length} of ${sources.length}`);
sources.filter((s) => !found(s)).forEach((s) => console.log("not found:", JSON.stringify(s)));
