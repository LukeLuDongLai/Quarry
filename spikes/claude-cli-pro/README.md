# Spike: claude -p from Node on the Pro login (RAID A1)

Question: can a Node process spawn `claude -p` with no terminal attached, on the Claude Pro login and with no API key, and get a result that validates against a Zod schema?

Answer: yes. In bare mode it fails, because `--bare` does not use the login.

## Run

```sh
npm install
node spike.mjs          # main call, --output-format json
node spike.mjs stream   # the same call with stream-json, to read apiKeySource from system/init
node spike.mjs bare     # the same call with --bare
```

The script spawns `claude` without a shell, with stdin ignored and stdout and stderr piped. It removes `ANTHROPIC_API_KEY` and `CLAUDE_CODE_OAUTH_TOKEN` from the child environment and logs only whether they were set in the parent.

Arguments: `-p <prompt> --output-format json --model haiku --tools "" --max-turns 1 --no-session-persistence`.

## Result (2026-12-27, Node v24.22.3, Claude Code 2.1.349, zod 4.6.7)

Neither variable was set in the parent.

| Call | Exit | Wall time | Outcome |
| --- | --- | --- | --- |
| main (json) | 0 | 3.6 s (`duration_ms` 747) | `result` `{"ok": true, "answer": 5}`, valid against the schema |
| stream (stream-json) | 0 | 2.9 s | `system/init` `apiKeySource: "none"`, model `claude-haiku-5-5`, valid |
| `--bare` | 1 | 0.8 s | `is_error: true`, `api_error: "no_credential"`, `result: "Not logged in · Please run /login"` |

Fields from the main call:

- `is_error: false`, `subtype: "success"`, `terminal_reason: "completed"`, `api_error_status: null`
- `total_cost_usd: 0.0126`: a client-side list-price estimate (`modelUsage.*.costBasis: "list"`), not a charge
- `usage.cache_creation_input_tokens: 63113`: the call without `--bare` loads the user's and project's context (CLAUDE.md, skills, 81 tool schemas, MCP servers). The second call read it from cache and cost an estimated $0.0014.
- `credential_expires_at` is present, `fast_mode_disabled_reason: "extra_usage_disabled"`
- The `json` output has no `apiKeySource` field. It appears only in the `system/init` event of `stream-json`.

## Notes

- An error still has `subtype: "success"`. Check `is_error`, then `api_error` and `terminal_reason`.
- A failed login exits with code 1 and puts the message in `result`, on stdout. stderr stays empty.
- The docs say `--bare` will become the default for `-p`. On the Pro login it cannot authenticate, so pass the flags without `--bare` and pin the Claude Code version, or test again after each update.
