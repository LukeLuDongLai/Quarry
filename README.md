# Quarry

A single-user web app that finds, scores and tracks software engineering jobs in Barcelona and helps prepare applications and interviews. Requirements are in [docs/PRD.md](docs/PRD.md).

## Setup

Needs macOS and Node.js 24 LTS.

```sh
npm ci
npm run db:migrate   # also after each update that adds a migration
npx playwright install chromium   # only for the browser tests
```

## Configuration

No settings are needed. `QUARRY_DATA_DIR`, set in the shell, replaces `data/` as the folder for the database and the uploaded CVs; set it for `npm run db:migrate` too.

## Run

```sh
npm run dev                  # development server
npm run build && npm start   # production server
```

Reading a CV needs [Claude Code](https://code.claude.com/docs) installed and signed in with a Claude Pro plan; no API key is used.

Open http://127.0.0.1:3000. The app accepts connections only from this Mac.

## Test

```sh
npm run lint
npm run typecheck
npm test           # Vitest
npm run test:e2e   # Playwright: builds the app and runs it on port 3100 with a temporary data folder
```

These suites never call Claude.

### Smoke check with Claude

Opt-in: it makes one real call on the Claude Pro plan.

```sh
npm run smoke:ai                  # two made-up CVs, with a pass or fail for each extraction rule
npm run smoke:ai -- <cv>...       # your own CVs, without the rules
```

Run it after a Claude Code update, when the app logs a version warning or says Claude Code is not signed in. If it passes, set `SUPPORTED_CLAUDE_CODE_VERSION` in `src/core/ai/claude-code-cli-engine.ts` to the new version. If it fails, or the input tokens jump far above the last run, fix the engine's flags or parsing first.
