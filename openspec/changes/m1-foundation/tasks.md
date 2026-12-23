# Tasks

## 1. Settle open items before building

- [ ] 1.1 Research A2 (terms for calling Claude Code from my own app on Pro) from Anthropic's primary sources, save the notes in `docs/research/`, and update A2's status and evidence in `docs/RAID.md`
- [ ] 1.2 Spike A1 and A3 on branch `spike/claude-cli`: a Node script that runs `claude -p --output-format json` with a small schema and records the envelope for a success, an invalid output and, if documented, a usage limit; verify by updating A1 and A3 in `docs/RAID.md` and copying the recorded outputs to `test-fixtures/claude-cli/`
- [ ] 1.3 Spike A4, A5 and R1 on branch `spike/cv-extraction`: extract text from my real CVs with candidate PDF and DOCX packages, run one extraction, and match every returned passage against the text; verify by updating A4, A5 and R1 in `docs/RAID.md` with match rate, duration and output size, without committing any CV content
- [ ] 1.4 Review ADRs 0001 to 0003 and set each to accepted or revise it; verify in `docs/adr/README.md`
- [ ] 1.5 Decide profile storage in a grilling session and write `docs/adr/0004-*.md`; verify it is listed as accepted in `docs/adr/README.md`

## 2. Scaffold

- [ ] 2.1 Create the Next.js app with TypeScript in the repository root, with `dev` and `start` scripts that pass `-H 127.0.0.1`; verify with `npm run dev` that `curl http://127.0.0.1:3000` responds and `lsof -iTCP:3000 -sTCP:LISTEN` shows only `127.0.0.1`
- [ ] 2.2 Add lint, type check (`npm run typecheck`), Vitest (`npm test`) and Playwright (`npm run test:e2e`) with one placeholder test each; verify all four commands pass
- [ ] 2.3 Add Drizzle with a SQLite driver, `src/db/client.ts` opening `data/quarry.db`, and `npm run db:generate` and `npm run db:migrate`; verify migrate creates the database file and `git status` shows nothing under `data/`
- [ ] 2.4 Fill the Setup, Run and Test sections of `README.md` and add `src/AGENTS.md` with the code map from design.md; verify each README command runs as written

## 3. AI engine

- [ ] 3.1 Define `AiEngine`, the task type and the three failure kinds in `src/server/ai/engine.ts`, and implement `FakeEngine` in `src/server/ai/fake-engine.ts`; verify with `src/server/ai/fake-engine.test.ts` covering a value and each failure kind
- [ ] 3.2 Implement `ClaudeCodeCliEngine` in `src/server/ai/cli-engine.ts` from the envelope recorded in 1.2; verify with `src/server/ai/cli-engine.test.ts` replaying `test-fixtures/claude-cli/` for success, invalid output, CLI failure and usage limit, and asserting no retry
- [ ] 3.3 Add the engine factory in `src/server/ai/index.ts` that returns `FakeEngine` only when the test environment variable is set; verify with a unit test for both settings
- [ ] 3.4 Add `npm run smoke:extract -- <cv-path>` in `scripts/smoke-extract.ts`, excluded from `npm test`; verify `npm test` makes no CLI call (the CLI engine test spies on process spawning) and the smoke script runs on a real CV

## 4. Profile domain and storage

- [ ] 4.1 Define the `Profile` Zod schema with per-field sources and the candidate-entered fields in `src/server/profile/schema.ts`; verify with `schema.test.ts` for the language scale and default work authorisation
- [ ] 4.2 Implement `extractText` for PDF and DOCX in `src/server/cv-text/index.ts` with the packages chosen in 1.3; verify with `index.test.ts` on synthetic CVs in `test-fixtures/cvs/`
- [ ] 4.3 Add the tables chosen in ADR 0004 to `src/db/schema.ts` and generate the migration; verify `npm run db:migrate` applies it to an empty database
- [ ] 4.4 Implement drafts, confirmation, versions and discard in `src/server/profile/store.ts`, including the one-draft rule and deleting files only a discarded draft referenced; verify with `store.test.ts` against a temporary database
- [ ] 4.5 Implement the diff between a draft and the current version in `src/server/profile/diff.ts`; verify with `diff.test.ts` for added, removed and changed fields
- [ ] 4.6 Implement the extraction prompt and passage check in `src/server/profile/extract.ts`; verify with `extract.test.ts` using `FakeEngine` for matching and non-matching passages
- [ ] 4.7 Implement the upload server action in `src/app/profile/actions.ts` (format check, hashing, already-uploaded check, extraction, write on success only); verify with `actions.test.ts` for each candidate-profile upload scenario and each engine failure
- [ ] 4.8 Update `src/AGENTS.md` with the profile module's rules; verify it names the one-draft rule and the write-on-success rule

## 5. Profile page

- [ ] 5.1 Build the Profile page in `src/app/profile/page.tsx` showing the current version, history with confirmation dates and source files; verify with `e2e/profile-history.spec.ts`
- [ ] 5.2 Build the upload form with progress and error and retry states; verify with `e2e/profile-upload.spec.ts` for success, unsupported file, already uploaded, invalid output and usage limit
- [ ] 5.3 Build the review form: edit, add, delete, move between hard and soft skills, candidate-entered fields, sources shown per field; verify with `e2e/profile-review.spec.ts` that an edited field shows "entered by me"
- [ ] 5.4 Build the diff view, confirm, discard and "edit current profile"; verify with `e2e/profile-confirm.spec.ts` that confirming creates version N+1 and discarding leaves version N current

## 6. Jobs

- [ ] 6.1 Implement `fingerprint` in `src/server/jobs/fingerprint.ts`; verify with `fingerprint.test.ts` for case, punctuation and spacing, and for "Software Engineer I" versus "II"
- [ ] 6.2 Add the jobs table with a unique fingerprint index to `src/db/schema.ts` and generate the migration; verify `npm run db:migrate` applies it
- [ ] 6.3 Implement the add-job server action in `src/app/jobs/actions.ts` (profile required, source "manual", current profile version, no AI call and no fetch); verify with `actions.test.ts` for each job-records scenario, asserting the engine and network are never called
- [ ] 6.4 Build the Jobs page with the form and list in `src/app/jobs/page.tsx`; verify with `e2e/jobs.spec.ts` for adding, duplicate and the no-profile message
- [ ] 6.5 Update `src/AGENTS.md` with the jobs module and fingerprint rule; verify it names the fingerprint rule

## 7. Integration and acceptance

- [ ] 7.1 Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:e2e`, and record the commands and results below this group
- [ ] 7.2 Manual acceptance by me: open the app from my phone on the same network and confirm it fails; run `npm run smoke:extract` on my real CV; upload my real CVs and confirm a first version. Record the date and result of each step below this group

## Workflow follow-up

- Archive the change with `/openspec-archive-change m1-foundation` and update the RAID items it settled.
- Point the PRD's links to `openspec/changes/m1-foundation/` at the archived specs in `openspec/specs/`.
