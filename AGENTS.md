# Quarry

Quarry is a single-user web app that finds, scores and tracks software engineering jobs in Barcelona and helps prepare applications and interviews. It is a TypeScript (Next.js) app that runs only on my Mac, with a daily pipeline started by launchd and all data in a local SQLite database and `data/` folder. External services are Claude, called through the Claude Code CLI on my Claude Pro plan, and the job sources: public hiring-system APIs and job-alert emails. Requirements are in [docs/PRD.md](docs/PRD.md) until they are split into specs in [docs/specs/](docs/specs/README.md). Setup, environment variables and run commands are in the [README](README.md).

## Documentation map

Read only what the task needs.

| Document                                                  | Read when                                                                                                               |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `<area>/AGENTS.md` (one per code area)                    | Always, before changing anything in that directory. They hold the directory's commands and rules.                       |
| [README](README.md)                                       | Setting up, running the app, configuring `.env`, running the full test suites                                           |
| [Requirements draft](docs/PRD.md)                         | Before adding or changing behavior, until a spec in `docs/specs/` covers that area                                      |
| [Specifications](docs/specs/README.md)                    | Before adding or changing behavior, or when checking what is in scope. A spec overrides the PRD for the area it covers. |
| [Implementation plans](docs/plans/README.md)              | Working on planned work: follow the active plan and its constraints                                                     |
| [Architecture overview](docs/architecture/overview.md)    | Changes to the daily pipeline, the AI engine, source adapters, the scheduler or the web app structure                   |
| [Data model](docs/architecture/data-model.md)             | Changes to stored formats, validation or persistence                                                                    |
| [Decision records](docs/architecture/decisions/README.md) | Before reversing or working around a recorded decision                                                                  |
| [Code reviews](docs/reviews/)                             | Planning fixes or maintenance: open findings and their remediation status                                               |
| [UI design](docs/design/ui.md)                            | UI work: colors, typography, layout, interaction patterns                                                               |
| [Source setup playbook](docs/SOURCES_PLAYBOOK.md)         | Changes to job sources, alert-email parsing or `companies.yml`                                                          |
| [Tutorial](docs/guides/tutorial.md)                       | Learning the codebase. Not needed for routine changes.                                                                  |
| [Documentation guidelines](docs/guidelines/)              | Only when regenerating the architecture overview or the tutorial                                                        |

## Development workflow

1. Check the relevant spec, or the PRD where no spec exists yet. If a change adds or alters requirements, write or update a spec first, then a plan in `docs/plans/` that references it. Get approval before implementing.
2. Read the directory `AGENTS.md` before editing in that directory.
3. Implement, test as described below, then update the documentation the change affects (see Documentation lifecycle).

## Testing and quality

- Add or update tests at the lowest layer that reproduces the behavior: Vitest for units, components, server actions and the daily pipeline, and Playwright against the running app for browser behavior.
- Before finishing, run lint, type checks and the test suites for every area you changed, and report the results. Record verification results in the active plan.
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
- Never commit `.env`, secrets, my CVs or anything in `data/`. Keep personal data out of logs, test fixtures and error messages.

## Documentation lifecycle

| Category                | Files                                                                                                                       | Rule                                                                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Persistent instructions | `AGENTS.md`, directory `AGENTS.md`, `CLAUDE.md`                                                                             | Lasting rules only. Keep them short. Task-specific constraints go in the plan. `CLAUDE.md` imports this file and holds only Claude Code-specific notes.         |
| Living documentation    | `README.md`, `docs/PRD.md`, `docs/specs/`, `docs/architecture/`, `docs/design/`, `docs/guides/`, `docs/SOURCES_PLAYBOOK.md` | Update in the same change when behavior, the data model, UI conventions, sources, setup or commands change. Skip changes that do not affect what they describe. |
| Working documentation   | Active plans in `docs/plans/`                                                                                               | Update while the work is in progress: checklist, approved decisions, verification results.                                                                      |
| Historical records      | `docs/plans/archive/`, superseded specs, accepted ADRs, reviews                                                             | Do not rewrite. Fix links only. To change one, supersede it with a new spec or ADR.                                                                             |

- Record significant architectural decisions as ADRs. See [the decision records](docs/architecture/decisions/README.md).
- When a spec in `docs/specs/` takes over an area of the PRD, replace that PRD section with a link to the spec, so the two never disagree.
- After a feature that changes the system design or the code paths the learning docs cover has been implemented and tested:
  1. Review the actual codebase and the plan.
  2. Update `docs/architecture/overview.md` following `docs/guidelines/architecture-guidelines.md`.
  3. Update `docs/guides/tutorial.md` following `docs/guidelines/tutorial-guidelines.md`.
  4. Verify both against the actual codebase, and avoid unnecessary duplication.
  5. Do not modify application code during this documentation pass.
