# Quarry

Quarry is a single-user web app that finds, scores and tracks software engineering jobs in Barcelona and helps prepare applications and interviews. It is a TypeScript (Next.js) app that runs only on my Mac, with a daily pipeline started by launchd and all data in a local SQLite database and `data/` folder. External services are Claude, called through the Claude Code CLI on my Claude Pro plan, and the job sources: public hiring-system APIs and job-alert emails. Setup, configuration and run commands are in the [README](README.md).

## Documentation map

Read only what the task needs. Add a row when a document is created.

| Document | Read when |
| --- | --- |
| `<area>/AGENTS.md` (one per code area) | Always, before changing anything in that directory. They hold the directory's commands and rules. |
| [README](README.md) | Setting up, running the app, configuring `.env`, running the full test suites |
| [PRD](docs/PRD.md) | Planning a change in an area that `openspec/specs/` does not cover yet |
| `openspec/specs/` | Before adding or changing behavior: the current requirements, by capability |
| `openspec/changes/` | Working on a change: its proposal, design, tasks and spec deltas |
| [RAID log](docs/RAID.md) | Writing or implementing a change, or when an assumption turns out wrong |
| [Decision records](docs/adr/README.md) | Before making, reversing or working around an architectural decision |
| [Workflow](docs/WORKFLOW.md) | When I ask which step comes next or how to run one |

## Development workflow

1. Every change to behavior goes through an OpenSpec change in `openspec/changes/`. The steps are in [docs/WORKFLOW.md](docs/WORKFLOW.md); the RAID and ADR rules in `openspec/config.yaml` apply to every step.
2. Clarify ambiguous requirements with me before proposing. Do not fill gaps with assumptions.
3. Read the directory `AGENTS.md` before editing in that directory. When a new code area is created, add its `AGENTS.md`: what the area is, a code map, the rules an agent could break, and its lint and test commands.
4. Keep changes within the approved change. Do not add unrelated refactoring or dependencies without justification.
5. Implement, test as described below, then update the documentation the change affects (see Documentation lifecycle).

## Testing and quality

- Add or update tests at the lowest layer that reproduces the behavior: Vitest for units, components, server actions and the daily pipeline, and Playwright against the running app for browser behavior.
- Before finishing, run lint, type checks and the test suites for every area you changed, and report the results. Record them in the change's `tasks.md`.
- Repeatable tests mock external services: a fake `AiEngine` instead of Claude, and recorded responses or sample emails from `test-fixtures/` instead of job sources. Live smoke checks against Claude or real sources are opt-in and run separately, because they use my Claude Pro quota and hit real APIs.

## Coding standards

1. Use the latest stable versions of libraries and idiomatic approaches.
2. Keep it simple. Never over-engineer. No unnecessary defensive programming. No extra features.
3. Be concise. Keep the README minimal. No emojis.
4. When hitting issues, identify the root cause before trying a fix. Do not guess. Prove it with evidence, then fix the root cause.

## Repository rules

- All Claude calls go through the `AiEngine` interface. No other code runs `claude` or calls an Anthropic API directly.
- The Zod schemas are the single definition of every AI output format. Prompts describe them and the engine validates against them; never parse AI output without a schema.
- The Drizzle schema is the single source of the database structure. Change it, then generate a migration; never edit the database or old migrations by hand.
- `companies.yml` is the single source of the companies the pipeline scans. Do not hard-code company names or board names in code.
- Generated CVs and cover letters take hard skills only from the confirmed profile. Do not change prompts, skills or checks in a way that weakens this rule or the approval step for inferred soft-skill lines.
- Never scrape or log in to a job source against its terms. LinkedIn is read only through alert emails or pasted URLs.
- Skills in `.claude/skills/` are copied from `vendor/`, which stays unchanged and is not committed. Read every script in a skill before running it, and keep each skill's licence file.
- Keep lock files in version control and in sync with their manifests. Check current stable versions and compatibility when adding or updating dependencies.
- Never commit `.env`, secrets, my CVs or anything in `data/`. Keep secrets and personal data out of build artifacts, client-side code, logs, test fixtures and error messages.

## Documentation lifecycle

| Category | Files | Rule |
| --- | --- | --- |
| Persistent instructions | `AGENTS.md`, directory `AGENTS.md`, `CLAUDE.md`, `openspec/config.yaml` | Lasting rules only. Keep them short. `CLAUDE.md` imports this file and holds only Claude Code-specific notes. |
| Living documentation | `README.md`, `openspec/specs/`, `docs/RAID.md`, `docs/WORKFLOW.md` | Update in the same change when behavior, setup, commands or a RAID item's state change. |
| Working documentation | Active changes in `openspec/changes/` | Update while the work is in progress: tasks, decisions, verification results. |
| Historical records | `openspec/changes/archive/`, accepted ADRs | Do not rewrite. Fix links only. To change a decision, supersede its ADR with a new one. |

- When an archived change covers an area of the PRD, replace that PRD section with a link to the spec in `openspec/specs/`, so the two never disagree.
- Tutorials in `docs/guides/` are written only when I ask for one.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
