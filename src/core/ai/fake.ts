import { ERROR_TEXT, type AiEngine, type AiError, type AiResult, type AiTask } from "./engine.ts";

type FakeAnswer = { error: AiError } | object;
type FakeHandler = (task: AiTask<unknown>) => FakeAnswer | Promise<FakeAnswer>;

/** Returns canned answers by task name, for the repeatable tests. */
export class FakeEngine implements AiEngine {
  private readonly handlers: Record<string, FakeHandler>;

  constructor(handlers: Record<string, FakeHandler>) {
    this.handlers = handlers;
  }

  async run<T>(task: AiTask<T>): Promise<AiResult<T>> {
    const answer = await this.handlers[task.name](task);
    if ("error" in answer) return { ok: false, error: answer.error };
    const parsed = task.schema.safeParse(answer);
    return parsed.success
      ? { ok: true, value: parsed.data, inputTokens: 0 }
      : { ok: false, error: { kind: "invalid_output", message: ERROR_TEXT.invalid_output } };
  }
}

const ERROR_FILES: Record<string, AiError["kind"]> = {
  "usage-limit.pdf": "usage_limit",
  "failed.pdf": "failed",
  "invalid.pdf": "invalid_output",
  "not-logged-in.pdf": "not_logged_in",
  "cli-not-found.pdf": "cli_not_found",
};

/** The names in the "File 1: CV.pdf" labels of an extraction prompt. */
export function fileNames(prompt: string): string[] {
  return [...prompt.matchAll(/^File \d+: (.+)$/gm)].map((match) => match[1]);
}

/** Lets the browser tests reach every state through the name of the uploaded file. */
export function fakeByFileName(success: FakeHandler): FakeHandler {
  return async (task) => {
    const names = fileNames(task.prompt);
    const failing = names.find((name) => name in ERROR_FILES);
    if (failing) return { error: { kind: ERROR_FILES[failing], message: ERROR_TEXT[ERROR_FILES[failing]] } };
    if (names.includes("slow.pdf")) await new Promise((resolve) => setTimeout(resolve, 4000));
    return success(task);
  };
}
