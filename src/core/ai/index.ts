import type { AiEngine } from "./engine.ts";
import { ClaudeCodeCliEngine } from "./claude-code-cli-engine.ts";
import { fakeExtraction } from "./fake-extraction.ts";
import { FakeEngine, fakeByFileName } from "./fake.ts";

const shared = globalThis as { quarryAiEngine?: AiEngine };

/** One engine per process, so the Claude Code version is read once. */
export function getAiEngine(): AiEngine {
  return (shared.quarryAiEngine ??=
    process.env.QUARRY_AI_ENGINE === "fake"
      ? new FakeEngine({ "extract-profile": fakeByFileName(fakeExtraction) })
      : new ClaudeCodeCliEngine());
}
