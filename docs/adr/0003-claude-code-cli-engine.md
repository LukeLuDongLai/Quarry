---
status: accepted
---

# Claude through the Claude Code CLI on the Pro plan

All AI calls go through one `AiEngine` interface. The MVP implementation, `ClaudeCodeCliEngine`, runs `claude -p` with `--output-format json` on my Claude Pro login and validates every result against a Zod schema. The Agent SDK requires API-key authentication and does not allow claude.ai login or subscription limits for agents built on it ([Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview)), while the MVP must cost nothing beyond the Pro plan. The docs also call `claude -p` "the Agent SDK via the CLI", but that restriction is aimed at third-party developers who offer claude.ai login to their own users; it does not cover one person running the unmodified Claude Code binary with their own subscription ([A2 research notes](../research/a2-claude-code-pro-noninteractive.md)). Source: [PRD, AI engine and Claude Pro quota strategy](../PRD.md#ai-engine-and-claude-pro-quota-strategy).

RAID: A1, A2, A3, R2, R3.

## Considered Options

- **Claude Code CLI on the Pro plan (chosen).** No extra spend; the same skills in `.claude/skills/` serve the app and my own sessions. Limited by Pro usage limits, and depends on the CLI's output format.
- **Agent SDK with an API key.** A supported programmatic interface, but every call is paid on top of the Pro plan.

## Consequences

- No code outside the engine runs `claude` or calls an Anthropic API.
- Prompts and skills are shared, so an `AgentSdkEngine` can replace the CLI engine later without changing callers.
- The engine never passes `--bare` and runs `claude` with no `ANTHROPIC_API_KEY` in its environment; either one moves the call off the Pro login (A1, A2).
- The engine pins the Claude Code version it supports, and the smoke check runs again after each update (R3).
- Without `--bare`, each call loads Claude Code's default context, about 63,000 tokens in the A1 spike. The M1 design decides how a call loads only what it needs, including only the skill it uses, so sharing skills does not cost the daily quota (R2).
- Revisit when: Pro limits cannot fit the daily scoring cap, A1 or A2 is invalidated, the CLI's JSON output changes, or `--bare` becomes the default for `-p`.
