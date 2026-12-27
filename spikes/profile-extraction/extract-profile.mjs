// Spike for RAID A4 and R1: is the CV passage Claude returns for each field verbatim text from the
// CV, and how long and how large is one extraction call?
// Usage: node extract-profile.mjs <cv.pdf> <out-dir> [model] [default|lean]
// lean: the M1 design's minimal context (empty working folder, no MCP, no user settings,
// the rules as the system prompt and only the CV on stdin).
// The CV, its text and the profile are written only to <out-dir>, which must be inside data/.
import { spawn } from "node:child_process";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { tmpdir } from "node:os";
import { getDocumentProxy } from "unpdf";
import { z } from "zod";

const [input, outDir, model = "sonnet", mode = "default"] = process.argv.slice(2);
const lean = mode === "lean";
const file = basename(input);
await mkdir(outDir, { recursive: true });

// Same text as the A5 spike: lines rebuilt from pdf.js text items.
const pdf = await getDocumentProxy(new Uint8Array(await readFile(input)));
const pages = [];
for (let i = 1; i <= pdf.numPages; i++) {
  const { items } = await (await pdf.getPage(i)).getTextContent();
  pages.push(items.map((it) => it.str + (it.hasEOL ? "\n" : "")).join(""));
}
const cvText = pages.join("\n");
await writeFile(join(outDir, "cv-text.txt"), cvText);

const Source = z.object({ file: z.string(), passage: z.string() });
const Item = (shape) => z.object({ ...shape, source: Source });
const Profile = z.object({
  contact: z.array(Item({ label: z.string(), value: z.string() })),
  education: z.array(Item({ degree: z.string(), institution: z.string(), dates: z.string() })),
  experience: z.array(
    Item({ title: z.string(), organisation: z.string(), dates: z.string(), highlights: z.array(Item({ text: z.string() })) }),
  ),
  projects: z.array(Item({ name: z.string(), dates: z.string(), highlights: z.array(Item({ text: z.string() })) })),
  hardSkills: z.array(Item({ name: z.string() })),
  softSkills: z.array(Item({ name: z.string() })),
  languages: z.array(Item({ language: z.string() })),
});

const system = `Extract a candidate profile from the CV the user sends.

Rules:
- Every item has a source: "file" is the CV file name, and "passage" is the shortest span of the CV text that supports the item.
- Copy each passage exactly, character for character, from the CV text: same spelling, punctuation, symbols and case. Do not paraphrase, shorten with "...", or join text that is not next to each other.
- Keep the content in the language it is written in. Do not translate.
- Extract only what the CV states. Leave a list empty if the CV has nothing for it.`;
const cvPart = `CV file: ${file}
CV text:
<cv>
${cvText}
</cv>`;
const prompt = lean ? cvPart : `${system.replace("the CV the user sends", "the CV below")}\n\n${cvPart}`;

const env = { ...process.env };
delete env.ANTHROPIC_API_KEY;
delete env.CLAUDE_CODE_OAUTH_TOKEN;
const args = [
  "-p",
  "--output-format", "json",
  "--model", model,
  "--json-schema", JSON.stringify(z.toJSONSchema(Profile, { target: "draft-7" })),
  "--tools", "",
  "--no-session-persistence",
  ...(lean
    ? ["--setting-sources", "project", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}',
       "--disable-slash-commands", "--system-prompt", system]
    : []),
];
const cwd = lean ? join(tmpdir(), "quarry-ai") : process.cwd();
await mkdir(cwd, { recursive: true });

const started = Date.now();
const { code, stdout, stderr } = await new Promise((resolve) => {
  const child = spawn("claude", args, { cwd, env, stdio: ["pipe", "pipe", "pipe"] });
  let stdout = "", stderr = "";
  child.stdout.on("data", (d) => (stdout += d));
  child.stderr.on("data", (d) => (stderr += d));
  child.on("close", (code) => resolve({ code, stdout, stderr }));
  child.stdin.end(prompt);
});
const wallMs = Date.now() - started;
await writeFile(join(outDir, "cli-output.json"), stdout);
if (!stdout.trim()) {
  console.log(`exit ${code}, wall ${wallMs} ms, empty stdout; stderr: ${stderr.trim()}`);
  process.exit(1);
}

const out = JSON.parse(stdout);
const { session_id, uuid, result, structured_output, ...meta } = out;
console.log(`exit ${code}, wall ${wallMs} ms, is_error ${out.is_error}, model ${model}, mode ${mode}`);
if (stderr) console.log(`stderr: ${stderr.trim()}`);
console.log(`stdout ${stdout.length} chars; fields: ${Object.keys(out).join(", ")}`);
console.log("meta:", JSON.stringify({ duration_ms: meta.duration_ms, num_turns: meta.num_turns, usage: meta.usage, total_cost_usd: meta.total_cost_usd }));
if (out.is_error) process.exit(1);

const raw = structured_output ?? JSON.parse(String(result).match(/\{[\s\S]*\}/)[0]);
const parsed = Profile.safeParse(raw);
if (!parsed.success) {
  console.log(`schema: invalid\n${parsed.error}`);
  process.exit(1);
}
await writeFile(join(outDir, "profile.json"), JSON.stringify(parsed.data, null, 2));
console.log(`schema: valid; structured_output used: ${structured_output !== undefined}`);

// Passage check: strict substring, then normalised (whitespace runs, dashes, quotes, bullets).
const fold = (s) =>
  s.replace(/[\u2013\u2014\u2212]/g, "-").replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'")
    .replace(/\u2022/g, " ").replace(/\s+/g, " ").trim();
const foldedText = fold(cvText);
const sources = [];
const walk = (node, path) => {
  if (Array.isArray(node)) node.forEach((n, i) => walk(n, `${path}[${i}]`));
  else if (node && typeof node === "object") {
    if (node.source) sources.push({ path, ...node.source });
    for (const [k, v] of Object.entries(node)) if (k !== "source") walk(v, `${path}.${k}`);
  }
};
walk(parsed.data, "profile");
const report = sources.map((s) => ({
  ...s,
  fileOk: s.file === file,
  strict: cvText.includes(s.passage),
  normalised: foldedText.includes(fold(s.passage)),
}));
await writeFile(join(outDir, "passage-report.json"), JSON.stringify(report, null, 2));
const count = (k) => report.filter((r) => r[k]).length;
console.log(`passages: ${report.length}; file name right: ${count("fileOk")}; strict match: ${count("strict")}; normalised match: ${count("normalised")}`);
for (const [section, items] of Object.entries(parsed.data)) console.log(`  ${section}: ${items.length}`);
