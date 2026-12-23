---
status: proposed
---

# Claude through the Claude Code CLI on the Pro plan

All AI calls go through one `AiEngine` interface. The MVP implementation, `ClaudeCodeCliEngine`, runs `claude -p` with `--output-format json` on my Claude Pro login and validates every result against a Zod schema. The Agent SDK requires API-key authentication and does not allow claude.ai login or subscription limits for agents built on it ([Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview)), while the MVP must cost nothing beyond the Pro plan. Source: [PRD, AI engine and Claude Pro quota strategy](../PRD.md#ai-engine-and-claude-pro-quota-strategy).

RAID: A1, A2, A3.

## Considered Options

- **Claude Code CLI on the Pro plan (chosen).** No extra spend; the same skills in `.claude/skills/` serve the app and my own sessions. Limited by Pro usage limits, and depends on the CLI's output format.
- **Agent SDK with an API key.** A supported programmatic interface, but every call is paid on top of the Pro plan.

## Consequences

- No code outside the engine runs `claude` or calls an Anthropic API.
- Prompts and skills are shared, so an `AgentSdkEngine` can replace the CLI engine later without changing callers.
- Revisit when: Pro limits cannot fit the daily scoring cap, A1 or A2 is invalidated, or the CLI's JSON output changes.
