import type { ZodType } from "zod";

export type AiTask<T> = { name: string; system: string; prompt: string; schema: ZodType<T>; model: string };
export type AiError = {
  kind: "failed" | "invalid_output" | "usage_limit" | "not_logged_in" | "cli_not_found";
  message: string;
};
export type AiResult<T> = { ok: true; value: T; inputTokens: number } | { ok: false; error: AiError };

/** The only path to Claude. Expected failures are returned, never thrown, and never retried. */
export interface AiEngine {
  run<T>(task: AiTask<T>): Promise<AiResult<T>>;
}

/** The fixed text shown for each kind of error. */
export const ERROR_TEXT: Record<AiError["kind"], string> = {
  failed: "The call to Claude failed.",
  invalid_output: "Claude answered in a format the app cannot use.",
  usage_limit: "Claude reports a usage limit. Try again later.",
  not_logged_in: "Claude Code is not signed in. Run `claude` in a terminal, sign in, then retry.",
  cli_not_found: "Claude Code was not found. Check that it is installed.",
};
