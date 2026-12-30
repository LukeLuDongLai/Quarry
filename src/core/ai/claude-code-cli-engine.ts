import { spawn as nodeSpawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { ERROR_TEXT, type AiEngine, type AiError, type AiResult, type AiTask } from "./engine.ts";

/** The last Claude Code version that passed `npm run smoke:ai`. Update it only after a pass. */
export const SUPPORTED_CLAUDE_CODE_VERSION = "2.1.349";

const CALL_TIMEOUT_MS = 5 * 60_000;
const VERSION_TIMEOUT_MS = 30_000;

/** Keeps my MCP servers, settings, project instructions and skills out of every call. */
const FIXED_ARGS = [
  "-p", "--output-format", "json", "--no-session-persistence", "--tools", "", "--setting-sources", "project",
  "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}', "--disable-slash-commands",
];

type Exit = { kind: "exit"; code: number | null; stdout: string } | { kind: "spawn_error"; code?: string } | { kind: "timeout" };

const CliOutput = z.object({
  is_error: z.boolean().optional(),
  api_error: z.string().nullish(),
  api_error_status: z.number().nullish(),
  terminal_reason: z.string().nullish(),
  structured_output: z.unknown().optional(),
  usage: z.object({
    input_tokens: z.number().default(0),
    cache_creation_input_tokens: z.number().default(0),
    cache_read_input_tokens: z.number().default(0),
  }).optional(),
});
type CliOutput = z.infer<typeof CliOutput>;

/** Runs `claude -p` on my Pro login. No other code starts `claude`. */
export class ClaudeCodeCliEngine implements AiEngine {
  private readonly spawn: typeof nodeSpawn;
  private version?: string;

  constructor(spawn: typeof nodeSpawn = nodeSpawn) {
    this.spawn = spawn;
  }

  async run<T>(task: AiTask<T>): Promise<AiResult<T>> {
    const fail = (kind: AiError["kind"], message = ERROR_TEXT[kind]): AiResult<T> => {
      console.error(`[ai] ${task.name}: ${kind}: ${message}`);
      return { ok: false, error: { kind, message } };
    };

    if (!(await this.readVersion())) return fail("cli_not_found");

    const exit = await this.start(
      [...FIXED_ARGS, "--model", task.model, "--system-prompt", task.system,
        "--json-schema", JSON.stringify(z.toJSONSchema(task.schema, { target: "draft-7" }))],
      task.prompt,
      CALL_TIMEOUT_MS,
    );
    if (exit.kind === "timeout") return fail("failed", "Claude did not answer within 5 minutes, so the call was stopped.");
    if (exit.kind === "spawn_error") return fail(exit.code === "ENOENT" ? "cli_not_found" : "failed");

    const output = parseOutput(exit.stdout);
    if (exit.code !== 0 || output?.is_error) {
      const kind = errorKind(output);
      return fail(kind, `${ERROR_TEXT[kind]}${this.versionAdvice(kind)} ${details(output, exit.code)}`);
    }
    const value = task.schema.safeParse(output?.structured_output);
    if (!output || !value.success) return fail("invalid_output");
    const { input_tokens = 0, cache_creation_input_tokens = 0, cache_read_input_tokens = 0 } = output.usage ?? {};
    return { ok: true, value: value.data, inputTokens: input_tokens + cache_creation_input_tokens + cache_read_input_tokens };
  }

  /** The installed version, read once. Undefined when `claude` is not installed. */
  async readVersion(): Promise<string | undefined> {
    if (this.version) return this.version;
    const exit = await this.start(["--version"], "", VERSION_TIMEOUT_MS);
    if (exit.kind === "spawn_error" && exit.code === "ENOENT") return undefined;
    this.version = (exit.kind === "exit" && exit.stdout.match(/\d+\.\d+\.\d+/)?.[0]) || "unknown";
    if (this.version !== SUPPORTED_CLAUDE_CODE_VERSION)
      console.warn(`[ai] Claude Code is ${this.version}, the last checked version is ${SUPPORTED_CLAUDE_CODE_VERSION}. Run the smoke check.`);
    return this.version;
  }

  private versionAdvice(kind: AiError["kind"]): string {
    return kind === "not_logged_in" && this.version !== SUPPORTED_CLAUDE_CODE_VERSION
      ? ` Claude Code changed from ${SUPPORTED_CLAUDE_CODE_VERSION} to ${this.version}; run the smoke check.`
      : "";
  }

  private start(args: string[], input: string, timeoutMs: number): Promise<Exit> {
    const cwd = join(tmpdir(), "quarry-ai");
    mkdirSync(cwd, { recursive: true });
    const env = { ...process.env };
    delete env.ANTHROPIC_API_KEY;
    delete env.CLAUDE_CODE_OAUTH_TOKEN;

    return new Promise((resolve) => {
      const child = this.spawn("claude", args, { cwd, env });
      const timer = setTimeout(() => {
        child.kill("SIGKILL");
        resolve({ kind: "timeout" });
      }, timeoutMs);
      const settle = (exit: Exit) => {
        clearTimeout(timer);
        resolve(exit);
      };
      let stdout = "";
      child.stdout.setEncoding("utf8").on("data", (chunk) => (stdout += chunk));
      child.stderr.resume();
      child.on("error", (error: NodeJS.ErrnoException) => settle({ kind: "spawn_error", code: error.code }));
      child.on("close", (code) => settle({ kind: "exit", code, stdout }));
      // The program can exit before it reads its input; the exit code reports that.
      child.stdin.on("error", () => {});
      child.stdin.end(input);
    });
  }
}

function parseOutput(stdout: string): CliOutput | undefined {
  try {
    return CliOutput.parse(JSON.parse(stdout));
  } catch {
    return undefined;
  }
}

function errorKind(output: CliOutput | undefined): AiError["kind"] {
  if (output?.api_error === "rate_limit" || output?.api_error_status === 429) return "usage_limit";
  if (output?.api_error === "no_credential" || output?.api_error === "authentication_failed") return "not_logged_in";
  if (output?.terminal_reason === "structured_output_retry_exhausted") return "invalid_output";
  return "failed";
}

/** Only short codes are shown. `result` and stderr can hold CV text. */
function details(output: CliOutput | undefined, exitCode: number | null): string {
  const code = (value: string | null | undefined) => (value && /^\w{1,60}$/.test(value) ? value : "none");
  return `(API error: ${code(output?.api_error)}, reason: ${code(output?.terminal_reason)}, exit code: ${exitCode})`;
}
