// Spike for RAID A1: can Node spawn `claude -p` with no TTY, on the Claude Pro login, and get a
// result that validates against a Zod schema? Usage: node spike.mjs [main|bare]
import { spawn } from "node:child_process";
import { z } from "zod";

const STRIPPED = ["ANTHROPIC_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN"];
for (const name of STRIPPED) {
  console.log(`${name} set in parent: ${process.env[name] !== undefined}`);
}
const env = { ...process.env };
for (const name of STRIPPED) delete env[name];

const Answer = z.object({ ok: z.literal(true), answer: z.number() });
const prompt =
  'Reply with only this JSON object and nothing else: {"ok": true, "answer": <the value of 2+3 as a number>}';

const mode = process.argv[2] ?? "main";
// "stream" prints the system/init event, which carries apiKeySource, then reads the result event.
const args = [
  ...(mode === "bare" ? ["--bare"] : []),
  "-p",
  prompt,
  "--output-format",
  ...(mode === "stream" ? ["stream-json", "--verbose"] : ["json"]),
  "--model",
  "haiku",
  "--tools",
  "",
  "--max-turns",
  "1",
  "--no-session-persistence",
];

function run() {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn("claude", args, { env, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("close", (code) => resolve({ code, stdout, stderr, ms: Date.now() - started }));
  });
}

console.log(`mode: ${mode}`);
console.log(`args: ${JSON.stringify(args)}`);
const { code, stdout, stderr, ms } = await run();
console.log(`exit code: ${code}, duration: ${ms} ms, stdout is TTY: false (piped)`);
if (stderr) console.log(`stderr: ${stderr.trim()}`);

let out;
try {
  if (mode === "stream") {
    const events = stdout.trim().split("\n").map((line) => JSON.parse(line));
    const init = events.find((e) => e.type === "system" && e.subtype === "init");
    console.log(`init.apiKeySource: ${init?.apiKeySource}, init.model: ${init?.model}`);
    out = events.findLast((e) => e.type === "result");
  } else {
    out = JSON.parse(stdout);
  }
} catch {
  console.log(`stdout is not JSON: ${stdout.trim()}`);
  process.exit(1);
}

// Print every field except the session id; usage and cost are what A1 and A3 need.
const { session_id, uuid, ...shown } = out;
console.log("output fields:", JSON.stringify(shown, null, 2));

if (out.is_error) {
  console.log("RESULT: is_error is true");
  process.exit(1);
}
const match = String(out.result).match(/\{[\s\S]*\}/);
const parsed = Answer.safeParse(match ? JSON.parse(match[0]) : null);
console.log(parsed.success ? `RESULT: valid, ${JSON.stringify(parsed.data)}` : `RESULT: invalid, ${parsed.error}`);
process.exit(parsed.success ? 0 : 1);
