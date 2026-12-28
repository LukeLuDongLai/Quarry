// Opt-in: one real extraction on my Pro plan. Usage: npm run smoke:ai [-- <cv>...]
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { ClaudeCodeCliEngine } from "../src/core/ai/claude-code-cli-engine.ts";
import type { AiEngine } from "../src/core/ai/engine.ts";
import { extractCvText } from "../src/core/cv-text/extract.ts";
import { extractProfile } from "../src/core/profile/extract.ts";
import type { Profile } from "../src/core/profile/schemas.ts";

const fixtures = ["cv.pdf", "cv.docx"].map((name) => join(import.meta.dirname, "../test-fixtures", name));

const has = (texts: string[], ...parts: string[]) => parts.every((part) => texts.filter((text) => text.includes(part)).length === 1);

/** What the two made-up CVs must give (RAID A6, A7). */
const RULES: Record<string, (profile: Profile) => boolean> = {
  "the shared job is listed once, with the highlights of both CVs": ({ experience }) =>
    experience.length === 1 && experience[0].highlights.length === 3 &&
    has(experience[0].highlights.map((h) => h.text), "Built a REST API", "Wrote integration tests", "Moved nightly report jobs"),
  'Spanish spoken "fluently" has no level': ({ languages }) => languages.some((l) => l.language === "Spanish" && !l.level),
  "the stated work authorisation is copied": ({ workAuthorisation }) => workAuthorisation?.text === "Right to work in Spain, EU citizen",
  "the address behind a linked word is a contact detail": ({ contact }) => has(contact.map((c) => c.value), "linkedin.com/in/nuria-example"),
  "the publication is listed": ({ publicationsAndAwards }) => has(publicationsAndAwards.map((p) => p.text), "Low-Cost Path Planning"),
  "the award is listed": ({ publicationsAndAwards }) => has(publicationsAndAwards.map((p) => p.text), "First Prize"),
  "the GPA is in the education details": ({ education }) => education.some((e) => e.details?.includes("3.8/4.0")),
  "SQLite, named only in a project, is a hard skill": ({ hardSkills }) => hardSkills.filter((s) => s.name === "SQLite").length === 1,
};

function cvSources(profile: Profile): { found: boolean }[] {
  const sources: { found: boolean }[] = [];
  JSON.stringify(profile, (_, value) => {
    if (value?.kind === "cv") sources.push(value);
    return value;
  });
  return sources;
}

/** Extracts one profile and reports on it without CV content or paths. No paths: the made-up CVs, with rule checks. */
export async function smokeCheck(engine: AiEngine, version: string, paths: string[]): Promise<{ passed: boolean; lines: string[] }> {
  const files = [];
  for (const [i, path] of (paths.length ? paths : fixtures).entries()) {
    const text = await extractCvText({ name: basename(path), bytes: new Uint8Array(await readFile(path)) });
    if (!text.ok) return { passed: false, lines: [`File ${i + 1} ${text.reason}`] };
    files.push({ name: basename(path), sha256: String(i), text: text.text });
  }

  const started = performance.now();
  const result = await extractProfile(engine, files);
  const lines = [`Claude Code: ${version}`, `Duration: ${((performance.now() - started) / 1000).toFixed(1)} s`];
  if (!result.ok) return { passed: false, lines: [...lines, `Result: ${result.error.kind}`, result.error.message] };

  const sources = cvSources(result.value);
  lines.push(
    "Result: valid",
    `Passages found: ${sources.filter((source) => source.found).length} of ${sources.length}`,
    `Input tokens: ${result.inputTokens}`,
  );
  const checks = paths.length ? [] : Object.entries(RULES).map(([rule, holds]) => ({ rule, ok: holds(result.value) }));
  return { passed: checks.every(({ ok }) => ok), lines: [...lines, ...checks.map(({ rule, ok }) => `${ok ? "PASS" : "FAIL"}  ${rule}`)] };
}

if (import.meta.main) {
  const engine = new ClaudeCodeCliEngine();
  const { passed, lines } = await smokeCheck(engine, (await engine.readVersion()) ?? "not installed", process.argv.slice(2));
  console.log(lines.join("\n"));
  process.exitCode = passed ? 0 : 1;
}
