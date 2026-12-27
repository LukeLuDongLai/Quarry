import type { spawn as nodeSpawn } from "node:child_process";
import { EventEmitter } from "node:events";
import { existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { ClaudeCodeCliEngine, SUPPORTED_CLAUDE_CODE_VERSION } from "./claude-code-cli-engine.ts";

const SECRET = "Jane Doe, +34 600 000 000";
const schema = z.object({ answer: z.number() });
const task = { name: "add", system: "Add the numbers.", prompt: `2 + 3 for ${SECRET}`, schema, model: "sonnet" };
const success = {
  is_error: false, subtype: "success", result: SECRET, structured_output: { answer: 5 },
  usage: { input_tokens: 2, cache_creation_input_tokens: 800, cache_read_input_tokens: 60 },
};

type Reply = { stdout?: string; stderr?: string; code?: number; spawnError?: string; hang?: boolean };
type Call = { args: string[]; options: { cwd: string; env: NodeJS.ProcessEnv; shell?: unknown }; stdin: string; killed: boolean };

/** Stands in for child_process.spawn: answers `--version` and the calls to Claude, and records both. */
function fakeClaude(reply: Reply, version: Reply = { stdout: `${SUPPORTED_CLAUDE_CODE_VERSION} (Claude Code)\n` }) {
  const calls: Call[] = [];
  const versionCalls: Call[] = [];
  const spawn = ((command: string, args: string[], options: Call["options"]) => {
    expect(command).toBe("claude");
    const isVersion = args[0] === "--version";
    const { stdout = "", stderr = "", code = 0, spawnError, hang } = isVersion ? version : reply;
    const call: Call = { args, options, stdin: "", killed: false };
    (isVersion ? versionCalls : calls).push(call);
    const child = Object.assign(new EventEmitter(), {
      stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough(),
      kill: () => (call.killed = true),
    });
    child.stdin.on("data", (chunk) => (call.stdin += chunk));
    setImmediate(() => {
      if (spawnError) return child.emit("error", Object.assign(new Error(SECRET), { code: spawnError }));
      if (hang) return;
      child.stdout.end(stdout);
      child.stderr.end(stderr);
      setImmediate(() => child.emit("close", code));
    });
    return child;
  }) as unknown as typeof nodeSpawn;
  return { engine: new ClaudeCodeCliEngine(spawn), calls, versionCalls };
}
const json = (value: object, code = 0): Reply => ({ stdout: JSON.stringify(value), code });

let logged: string;
beforeEach(() => {
  logged = "";
  for (const method of ["log", "info", "warn", "error"] as const)
    vi.spyOn(console, method).mockImplementation((...args) => { logged += args.join(" ") + "\n"; });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

test("runs claude with a minimal context, the task on stdin and a draft-07 schema", async () => {
  const { engine, calls } = fakeClaude(json(success));
  await engine.run(task);
  const { args, options, stdin } = calls[0];
  expect(args.slice(0, -1)).toEqual([
    "-p", "--output-format", "json", "--no-session-persistence", "--tools", "", "--setting-sources", "project",
    "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}', "--disable-slash-commands",
    "--model", "sonnet", "--system-prompt", "Add the numbers.", "--json-schema",
  ]);
  expect(JSON.parse(args.at(-1)!)).toMatchObject({
    $schema: "http://json-schema.org/draft-07/schema#",
    type: "object", properties: { answer: { type: "number" } }, required: ["answer"],
  });
  expect(stdin).toBe(task.prompt);
  expect(options.shell).toBeFalsy();
  expect(options.cwd).toBe(join(tmpdir(), "quarry-ai"));
  expect(existsSync(options.cwd) && readdirSync(options.cwd)).toEqual([]);
});

test("claude never sees an API key or token that would move the call off the Pro login", async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "key");
  vi.stubEnv("CLAUDE_CODE_OAUTH_TOKEN", "token");
  const { engine, calls } = fakeClaude(json(success));
  await engine.run(task);
  expect(calls[0].options.env).not.toHaveProperty("ANTHROPIC_API_KEY");
  expect(calls[0].options.env).not.toHaveProperty("CLAUDE_CODE_OAUTH_TOKEN");
  expect(calls[0].options.env.PATH).toBe(process.env.PATH);
});

test("returns the validated value and the sum of all input tokens", async () => {
  const { engine } = fakeClaude(json(success));
  expect(await engine.run(task)).toEqual({ ok: true, value: { answer: 5 }, inputTokens: 862 });
});

const failure = { is_error: true, subtype: "success", result: SECRET, terminal_reason: "api_error" };
test.each<[string, Reply, string]>([
  ["a nonzero exit", { code: 1, stderr: SECRET }, "failed"],
  ["a nonzero exit with a result", json(success, 1), "failed"],
  ["is_error with a success subtype", json(failure), "failed"],
  ["an unknown API error", json({ ...failure, api_error: "server_error" }, 1), "failed"],
  ["a rate limit", json({ ...failure, api_error: "rate_limit" }, 1), "usage_limit"],
  ["status 429", json({ ...failure, api_error_status: 429 }, 1), "usage_limit"],
  ["a missing login", json({ ...failure, api_error: "no_credential" }, 1), "not_logged_in"],
  ["a refused login", json({ ...failure, api_error: "authentication_failed" }, 1), "not_logged_in"],
  ["a structured output that never validated", json({ ...failure, terminal_reason: "structured_output_retry_exhausted" }, 1), "invalid_output"],
  ["malformed JSON", { stdout: `{ ${SECRET}` }, "invalid_output"],
  ["output that does not match the schema", json({ ...success, structured_output: { answer: SECRET } }), "invalid_output"],
  ["no structured output", json({ ...success, structured_output: undefined }), "invalid_output"],
  ["a missing claude program", { spawnError: "ENOENT" }, "cli_not_found"],
  ["another spawn error", { spawnError: "EACCES" }, "failed"],
])("%s: one attempt, and no personal text in the message or the log", async (_, reply, kind) => {
  const { engine, calls } = fakeClaude(reply);
  const result = await engine.run(task);
  expect(result).toMatchObject({ ok: false, error: { kind } });
  expect(calls).toHaveLength(1);
  expect(JSON.stringify(result) + logged).not.toContain("Jane");
  expect(logged).toContain(kind);
});

test("the message names the API error, the terminal reason and the exit code", async () => {
  const { engine } = fakeClaude(json({ ...failure, api_error: "no_credential" }, 1));
  const result = await engine.run(task);
  expect(!result.ok && result.error.message).toMatch(/not signed in.*no_credential.*api_error.*1/);
});

test("a claude program missing at the version check is reported the same way, and found once installed", async () => {
  const version: Reply = { spawnError: "ENOENT" };
  const { engine, calls } = fakeClaude(json(success), version);
  expect(await engine.run(task)).toMatchObject({ ok: false, error: { kind: "cli_not_found" } });
  expect(calls).toHaveLength(0);
  Object.assign(version, { spawnError: undefined, stdout: SUPPORTED_CLAUDE_CODE_VERSION });
  expect(await engine.run(task)).toMatchObject({ ok: true });
});

test("a call is stopped after 5 minutes and counts as failed", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const { engine, calls } = fakeClaude({ hang: true });
  const running = engine.run(task);
  // vi.waitFor would move the fake clock.
  while (calls.length === 0) await new Promise((resolve) => setImmediate(resolve));
  await vi.advanceTimersByTimeAsync(5 * 60_000 - 1);
  expect(calls[0].killed).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  expect(calls[0].killed).toBe(true);
  expect(await running).toMatchObject({ ok: false, error: { kind: "failed", message: expect.stringContaining("5 minutes") } });
  expect(calls).toHaveLength(1);
});

test("reads the version once and does not warn about the supported one", async () => {
  const { engine, versionCalls } = fakeClaude(json(success));
  await engine.run(task);
  await engine.run(task);
  expect(versionCalls).toHaveLength(1);
  expect(logged).toBe("");
});

test("another version logs a warning, still runs, and explains a login failure", async () => {
  const other: Reply = { stdout: "9.9.9 (Claude Code)\n" };
  const working = fakeClaude(json(success), other);
  expect(await working.engine.run(task)).toMatchObject({ ok: true });
  expect(logged).toContain("9.9.9");
  const advice = `Claude Code changed from ${SUPPORTED_CLAUDE_CODE_VERSION} to 9.9.9; run the smoke check.`;
  const signedOut = await fakeClaude(json({ ...failure, api_error: "no_credential" }, 1), other).engine.run(task);
  expect(!signedOut.ok && signedOut.error.message).toContain(advice);
  const failed = await fakeClaude(json(failure, 1), other).engine.run(task);
  expect(!failed.ok && failed.error.message).not.toContain(advice);
});
