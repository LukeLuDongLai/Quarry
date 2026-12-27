# A2: Calling Claude Code non-interactively on a Claude Pro subscription

All sources read on 2026-12-27.

## Question

Do Anthropic's Consumer Terms, Usage Policy and the official Claude Code documentation allow a personal, single-user local app to run Claude Code non-interactively (`claude -p`, `--output-format json`, `--resume`) as a subprocess, from a local server and from a daily launchd job, while signed in with a claude.ai Pro account and no API key?

## Answer

**Validated, with caveats.** The Consumer Terms forbid accessing the Services "through automated or non-human means, whether through a bot, script, or otherwise", but only "Except when you are accessing our Services via an Anthropic API Key or where we otherwise explicitly permit it". The Claude Code documentation gives that explicit permission for Claude Code. It says Pro users are under the Consumer Terms. It documents `claude -p` for scripts, CI and "a scheduled job". It documents `claude setup-token` "For CI pipelines, scripts, or other environments where interactive browser login isn't available", and says the token "authenticates with your Claude subscription and requires a Pro, Max, Ultra, Team, or Enterprise plan". The subscription restrictions in the legal page and the Agent SDK note are aimed at third-party developers who offer claude.ai login to their users or route their users' requests through subscription credentials. They do not cover one person running the unmodified binary under their own login. The legal page also says plainly that the rules do not stop "an end user from signing in to the unmodified Claude Code binary with their own Claude subscription". No source names this exact case: a personal app that spawns `claude -p` on a subscription. So the verdict rests on reading these statements together. Two limits apply: usage must stay "ordinary, individual usage", and `--bare` must not be used.

## Evidence

| # | Quote | Source |
| --- | --- | --- |
| 1 | "Except when you are accessing our Services via an Anthropic API Key or where we otherwise explicitly permit it, [...] to access the Services through automated or non-human means, whether through a bot, script, or otherwise." (Section 3, item 7, a list of things users may not do; effective Oct 8, 2025) | https://www.anthropic.com/legal/consumer-terms |
| 2 | "You agree that you will not use our Services for any commercial or business purposes" (Section 11) | https://www.anthropic.com/legal/consumer-terms |
| 3 | "You may not share your Account login information, Anthropic API key, or Account credentials with anyone else [...] or make your Account available to anyone else." (Section 2) | https://www.anthropic.com/legal/consumer-terms |
| 4 | "Consumer Terms of Service - for Free, Pro, Max, and Ultra users" | https://code.claude.com/docs/en/legal-and-compliance |
| 5 | "Advertised usage limits for Pro, Max, and Ultra plans assume ordinary, individual usage of Claude Code and the Agent SDK." | https://code.claude.com/docs/en/legal-and-compliance |
| 6 | "OAuth authentication is intended exclusively for purchasers of Claude Free, Pro, Max, Ultra, Team, and Enterprise subscription plans and is designed to support ordinary use of Claude Code and other native Anthropic applications." | https://code.claude.com/docs/en/legal-and-compliance |
| 7 | "Developers building products or services that interact with Claude's capabilities, including those using the Agent SDK, should use API key authentication [...]. Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users." | https://code.claude.com/docs/en/legal-and-compliance |
| 8 | "Nor does it prevent an end user from signing in to the unmodified Claude Code binary with their own Claude subscription [...]" | https://code.claude.com/docs/en/legal-and-compliance |
| 9 | "Anthropic reserves the right to take measures to enforce these restrictions and may do so without prior notice." | https://code.claude.com/docs/en/legal-and-compliance |
| 10 | "It's available as a CLI for scripts and CI/CD [...]" and "This page covers using the Agent SDK via the CLI (`claude -p`)." | https://code.claude.com/docs/en/headless |
| 11 | "Pass `--permission-prompts none` when nobody is available to answer permission prompts, for example in a scheduled job." | https://code.claude.com/docs/en/headless |
| 12 | "Set `ANTHROPIC_API_KEY` before running it, because bare mode doesn't use your subscription login" and "`--bare` is the recommended mode for scripted and SDK calls that don't need hooks, and will become the default for `-p` in a future release." | https://code.claude.com/docs/en/headless |
| 13 | "For CI pipelines, scripts, or other environments where interactive browser login isn't available, generate a one-year OAuth token with `claude setup-token`" and "This token authenticates with your Claude subscription and requires a Pro, Max, Ultra, Team, or Enterprise plan." | https://code.claude.com/docs/en/authentication |
| 14 | "Subscription OAuth credentials from `/login`. This is the default for Claude Pro, Max, Ultra, Team, and Enterprise users." and "In non-interactive mode (`-p`), the key is always used when present." (about `ANTHROPIC_API_KEY`) | https://code.claude.com/docs/en/authentication |
| 15 | "To drive the same agent loop from a language other than Python or TypeScript, run the CLI as a subprocess with the `-p` flag and `--output-format json`." | https://code.claude.com/docs/en/agent-sdk/overview |
| 16 | "Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK." | https://code.claude.com/docs/en/agent-sdk/overview |
| 17 | "Use of the Claude Agent SDK is governed by Anthropic's Commercial Terms of Service, including when you use it to power products and services that you make available to your own customers and end users [...]" | https://code.claude.com/docs/en/agent-sdk/overview |
| 18 | "These limits are shared across Claude and Claude Code, meaning all activity in both tools counts against the same limits." The article says nothing about scripted, headless or scheduled use. | https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-or-max-plan |
| 19 | "Employment — screening, ranking, advancing, or rejecting candidates; hiring; [...]" listed under High-risk Use Case Requirements, which "apply to anyone who uses our products to make a High-risk AI Recommendation [...]" (effective Dec 8, 2026). The policy has no general rule against automated access. | https://www.anthropic.com/legal/aup |

## Interpretation and caveats

- **Automated-access clause (question b).** The clause names no product, so it applies to Claude Code on Pro (rows 1 and 4). The exception "where we otherwise explicitly permit it" is met by the Claude Code docs: they document scripted and scheduled `-p` use (rows 10, 11) and a subscription token for scripts (row 13). The docs never call this a waiver of Section 3, so treating them as the "explicit permission" is our reading, though a strong one.
- **Agent SDK restriction (question c).** The headless page calls `claude -p` "the Agent SDK via the CLI" (row 10), so the Agent SDK statements may reach this app. Their target is "third party developers" offering login or rate limits "for their products" to their users (rows 7, 16). A single user running the unmodified binary under their own login matches the exemption in row 8, not the restriction. The Agent SDK's Commercial Terms clause (row 17) is about the SDK library, which this app does not use.
- **Scheduled jobs (question d).** Nothing forbids them. The docs give scheduled jobs as an example use (row 11). The practical limit is the shared quota (rows 5, 18).
- **Personal versus commercial (question e).** The Consumer Terms forbid "commercial or business purposes" (row 2) and sharing the account (row 3). A personal job search with one user, nothing resold and nothing exposed fits these rules. Exposing the app to others or running it for clients would not.
- **"Ordinary, individual usage" (row 5).** This is the main soft limit. It is undefined. About 15 scorings a day plus document generation and chat looks ordinary, but Anthropic decides, and it may enforce "without prior notice" (row 9).
- **Do not use `--bare`.** Bare mode ignores the subscription login and `CLAUDE_CODE_OAUTH_TOKEN` (row 12). The docs recommend it for scripts and say it "will become the default for `-p` in a future release". If that happens, `-p` calls would need a flag to opt out of bare mode, or they would stop using the subscription.
- **No `ANTHROPIC_API_KEY` in the environment.** If one is set, `-p` always uses it (row 14), and usage is billed to the API instead of the Pro plan.
- **Usage Policy (row 19).** The Employment high-risk category is about decisions on candidates or workers. Here the user scores jobs for themselves, so it does not apply. The policy has no general rule on scripted access.

## Open points

- No primary source names the case "a personal local app spawning `claude -p` on a Pro subscription". The docs' contact for such questions is sales ("For questions about permitted authentication methods for your use case, please contact sales"). A written confirmation would settle it fully.
- "Ordinary, individual usage" has no numbers. The only signal is whether Pro limits are hit.
- Whether a launchd job can read the claude.ai login from the macOS Keychain, or whether it needs `CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token`, is an operational question. The docs do not answer it. Check it with an opt-in smoke run.
- The login expires (`claude auth status --text` shows when), and refreshing it is manual. An unattended daily job will fail once it lapses.
- Recheck these pages if the plan or Claude Code version changes, especially if `-p` starts defaulting to `--bare`.
