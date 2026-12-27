# Spike: input tokens per `claude -p` call (RAID R2)

Question: how much context does one `claude -p` call load, where does it come from, and which documented flags cut it while the call still uses the Pro login?

Answer: by default a call loads about 65,000 input tokens, and about 58,000 of them are MCP server tool definitions. Running the call in an empty folder, with no MCP servers, no user settings, skills and slash commands disabled and a short system prompt, cuts this to 862 tokens. `--json-schema` structured output still works.

## Run

```sh
node measure.mjs <cwd> [extra claude flags...]
```

Every call uses `-p "Reply with the single word: ok" --output-format json --model haiku --tools "" --no-session-persistence`, runs without a shell, and removes `ANTHROPIC_API_KEY` and `CLAUDE_CODE_OAUTH_TOKEN` from the environment. "Input" is `input_tokens + cache_creation_input_tokens + cache_read_input_tokens`.

## Result (2026-12-27, Claude Code 2.1.349, Node v24.22.3, model haiku)

`LEAN` = `--setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}'`

| # | cwd | Extra flags | Input tokens |
| --- | --- | --- | --- |
| 1 | repo root | none (default) | 64,826 |
| 6 | repo root | `--strict-mcp-config --mcp-config '{"mcpServers":{}}'` (no MCP servers) | 6,655 |
| 2 | repo root | `LEAN --disable-slash-commands` | 6,656 |
| 3 | empty folder | `LEAN --disable-slash-commands` | 4,110 |
| 4 | empty folder | `LEAN --disable-slash-commands --system-prompt "<one sentence>"` | 862 |
| 5 | folder with one skill in `.claude/skills/` | `LEAN --system-prompt "<one sentence>"` (skills on) | 864 |
| 7 | empty folder | as 4, plus a small `--json-schema` | 1,401; `structured_output` valid, 2 turns |

All calls succeeded on the Pro login with no API key.

## Findings

- MCP servers account for about 58,000 of the 65,000 tokens (row 1 against row 6). Skills and slash commands make no measurable difference (row 2 against row 6).
- Running in the repo costs about 2,500 tokens more than running in an empty folder (row 2 against row 3): the project's `CLAUDE.md`, `AGENTS.md` and skills.
- The default system prompt is about 3,250 tokens (row 3 against row 4).
- With a custom system prompt, a skill in the working folder adds nothing to the input (row 5), so the CLI does not advertise it. To use a skill, the caller puts the skill's text into the prompt.
