import { spawn } from "node:child_process";
const [cwd, ...extra] = process.argv.slice(2);
const env = { ...process.env }; delete env.ANTHROPIC_API_KEY; delete env.CLAUDE_CODE_OAUTH_TOKEN;
const args = ["-p", "Reply with the single word: ok", "--output-format", "json", "--model", "haiku",
  "--tools", "", "--no-session-persistence", ...extra];
const t = Date.now();
const child = spawn("claude", args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
let out = "", err = ""; child.stdout.on("data", d => out += d); child.stderr.on("data", d => err += d);
child.on("close", code => {
  try { const o = JSON.parse(out); const u = o.usage;
    console.log(JSON.stringify({ code, ms: Date.now() - t, is_error: o.is_error, result: String(o.result).slice(0, 40),
      input: u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens,
      cache_creation: u.cache_creation_input_tokens, cache_read: u.cache_read_input_tokens }));
  } catch { console.log("code", code, "stdout", out.slice(0, 300), "stderr", err.slice(0, 300)); }
});
