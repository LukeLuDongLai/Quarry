# Design

## Context

The repository has no application code yet. The stack is set by ADR 0001 (TypeScript and Next.js), ADR 0002 (SQLite with Drizzle) and ADR 0003 (Claude Code CLI behind `AiEngine`), all still proposed. Repository rules in `AGENTS.md` apply: all Claude calls go through `AiEngine`, Zod schemas define every AI output, the Drizzle schema defines the database, and nothing in `data/` or any personal data is committed or used in test fixtures. Requirements are in the four specs of this change.

## Goals / Non-Goals

**Goals:**

- A scaffold the later milestones extend without restructuring: one Next.js app, a server-side domain layer per capability, one engine module.
- Every acceptance scenario testable without Claude, through a fake engine.

**Non-Goals:**

- No background jobs or queues: extraction runs inside the upload request.
- No general settings page; the extraction model is the CLI default.

## Decisions

### Pending: how profile versions are stored (ADR 0004)

Whether each version is one validated document or a set of tables per field type is open. It will be settled in a grilling session and recorded as ADR 0004 before the tasks that depend on it (group 4) start. The rest of the design does not depend on it: the domain code works on a `Profile` object defined by a Zod schema, and only the repository functions in `src/server/profile/store.ts` change with the storage choice.

### Code layout

```text
src/app/                 Pages and server actions (Profile, Jobs)
src/server/ai/           AiEngine interface, ClaudeCodeCliEngine, FakeEngine
src/server/profile/      Profile schema, extraction prompt, diff, drafts, versions
src/server/jobs/         Job entry and fingerprint
src/server/cv-text/      PDF and DOCX text extraction
src/db/                  Drizzle schema and client
test-fixtures/cvs/       Synthetic sample CVs, never real ones
```

Alternative: one folder per page holding its server code. Rejected because later features (scoring, tailoring) read the profile from outside the Profile page.

### Engine contract

`AiEngine.run(task)` takes a prompt, the input text and a Zod schema, and returns either the validated value or a typed failure: `usage_limit`, `invalid_output` or `call_failed`, each with a message the UI shows. It never retries. The prompt describes the schema, generated with Zod's JSON Schema export, so the prompt and the validator cannot drift.

`ClaudeCodeCliEngine` spawns `claude -p --output-format json` without a shell, passes the prompt on stdin, reads the JSON envelope, and validates the result against the schema. How the envelope reports errors and usage limits is settled by the A1 and A3 checks before group 3 starts.

`FakeEngine` returns a configured value or failure, so tests cover every outcome without Claude.

Alternative: throw exceptions for failures. Rejected because the UI must branch on the failure kind, and a returned union makes every caller handle all three.

### Upload and extraction flow

1. The server action receives the files, rejects anything that is not PDF or DOCX, and hashes each file's bytes with SHA-256.
2. If every hash belongs to an uploaded file, it returns "already uploaded" and stops.
3. It extracts the text of each file, then calls the engine once with all texts, each labelled with its file name.
4. Only when the result is valid does it write the files to `data/cvs/<sha256>.<ext>` and create the draft, in one transaction.

Files are written only after a valid result, so a failed call saves nothing and a retry is a resubmission of the same files. Discarding a draft deletes the files that only that draft referenced, so they can be uploaded again.

Alternative: store files first and extract afterwards. Rejected because a failed call would leave files that then count as already uploaded.

### Passage check

After validation, the app checks that each extracted passage occurs in its file's extracted text, ignoring whitespace differences. How a failed match is shown depends on the A4 and A5 spikes; if they show passages are not reliable, the change returns to the proposal before group 4.

### Text extraction

A PDF text extractor and a DOCX text extractor, chosen by the A5 spike from current maintained packages, sit behind one function, `extractText(file): string`. The choice is easy to reverse because only that module depends on it.

### Job fingerprint

`fingerprint(company, title, location)` lowercases each part, removes Unicode punctuation, collapses spaces, trims, and joins the parts with `|`. Level words survive because only punctuation is removed. A unique index on the fingerprint enforces dedup in the database as well as in code.

### Local access

The `dev` and `start` scripts run Next.js with `-H 127.0.0.1`, so the server never listens on the network.

### Testing

- Vitest: engine outcomes with `FakeEngine`, the CLI engine against recorded CLI output in `test-fixtures/`, fingerprint, diff, drafts and versions, and server actions against a temporary database.
- Playwright: the Profile and Jobs pages against the running app, with the fake engine selected by an environment variable that only the test script sets.
- Smoke check: `npm run smoke:extract -- <cv-path>`, run by hand, never part of `npm test`.
- The "another device" scenario is a manual acceptance step.

## Risks / Trade-offs

- [A1, A3] The CLI's envelope and error format are not yet confirmed → the engine parses only the fields the spike observed, and recorded outputs in `test-fixtures/` pin them.
- [A4, A5] Passages may not match the extracted text → the passage check makes mismatches visible instead of trusting them.
- [R1] A long extraction holds the request open → the upload button shows progress and stays disabled until the call returns.
- Extraction inside the request keeps the design simple but blocks the page for the length of one CLI call; acceptable for one user.
