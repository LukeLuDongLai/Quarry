# src/core/ai

The only path to Claude (ADR 0003).

- `engine.ts`: the `AiEngine` interface, the result types and the fixed error texts.
- `claude-code-cli-engine.ts`: runs `claude -p` on my Pro login. No other code starts `claude`.
- `fake.ts`: canned answers for repeatable tests, chosen by task name and uploaded file name.
- `index.ts`: `getAiEngine()`. `QUARRY_AI_ENGINE=fake` selects the fake engine.

Rules:
- Never pass `--bare`, and never let `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN` reach the CLI: both move calls off the Pro login.
- Keep the fixed flags. They hold a call near 1,000 input tokens instead of 65,000 (RAID R2).
- Never show or log the CLI's `result`, stderr, the prompt or a path. They can hold CV text.
- Return expected failures as values, and never retry.
- Update `SUPPORTED_CLAUDE_CODE_VERSION` only after `npm run smoke:ai` passes on that version (RAID R3).

Commands: `npm run lint`, `npm run typecheck`, `npx vitest run src/core/ai`.
