# Tasks

## 1. Local app and test setup

- [x] 1.1 Scaffold the TypeScript app in `src/app/layout.tsx` and the Profile, Jobs and Settings routes. Set up `package.json`, `package-lock.json`, `tsconfig.json` and ESLint with compatible stable versions. Bind both start scripts to 127.0.0.1. Verify a clean `npm ci`, lint, type check and production build on Node LTS.
- [x] 1.2 Configure `vitest.config.ts`, `playwright.config.ts` and the test scripts in `package.json`. Run Playwright with `QUARRY_AI_ENGINE=fake` and `QUARRY_DATA_DIR` set to a temporary folder, one test file at a time. Verify in `e2e/local-access.spec.ts` that all three routes open on loopback without login and tests leave the user's data directory untouched.
- [x] 1.3 Add setup, run and repeatable test commands to `README.md`. Add an `AGENTS.md` in each new code area as it is created, with its map, rules and commands. Follow the README from a clean install and verify both dev and production starts serve the pages locally.

## 2. Local storage

- [x] 2.1 Add Drizzle and the SQLite driver to `package.json` and its lockfile. Implement `src/core/db/client.ts` and `drizzle.config.ts`. Verify with `src/core/db/client.test.ts` that the driver loads on Node LTS and a temporary file opens with WAL and a busy timeout (ADR 0002).
- [x] 2.2 Define the six tables and their links in `src/core/db/schema.ts`, generate the first migration in `src/core/db/migrations/` and wire up `npm run db:migrate`. In `src/core/db/migrations.test.ts`, migrate an empty database twice and check the single draft, unique fingerprints, version numbers and file references. Make the Playwright set-up start each test file from an empty, migrated database. Document and run the migration command from `README.md`.

## 3. AI engine

- [x] 3.1 Implement `AiEngine`, the result types and `FakeEngine` in `src/core/ai/` with the selector in `src/core/ai/index.ts`. In `src/core/ai/fake.test.ts`, return task-specific values and errors, check the behaviour chosen by file name (design §2), and fail the test if fake mode starts any Claude process, including a version check.
- [x] 3.2 Implement `src/core/ai/claude-code-cli-engine.ts` per design §§2–3 and ADR 0003. Use a fake child process in `src/core/ai/cli.test.ts` to check the empty working directory, flags, model, system prompt, Zod-derived draft-07 schema, stdin and excluded credentials (R2).
- [x] 3.3 Add validation, error mapping, timeout and version handling to `src/core/ai/claude-code-cli-engine.ts`. Test nonzero exits, `is_error` with a success subtype, each value in design §4's error mapping, a missing `claude` program, malformed JSON, invalid output, timeout and version drift in `cli.test.ts`. Assert the `inputTokens` sum, one attempt, process termination on timeout, one version lookup per process and no personal text in messages or logs (A3, R1, R3).

## 4. CV text and profile extraction

- [x] 4.1 Add unpdf and mammoth to `package.json` and the lockfile. Implement `src/core/cv-text/extract.ts` and add the made-up PDF and DOCX CVs of design §12 in `test-fixtures/`. In `src/core/cv-text/extract.test.ts`, check line order, wrapped text, accented characters and rejection of unsupported, damaged, password-protected and text-free files, without the extractor's error text (A5, A8).
- [x] 4.2 Define `ExtractedProfile` and `Profile` in `src/core/profile/schemas.ts` and the extraction task in `src/core/profile/extract.ts`. Test all sections, separate level sources, the allowed scale, missing levels and invalid file numbers in `src/core/profile/extract.test.ts`. Use `sonnet`. Cover wrapped passages, highlights, publications and awards copied in full, education details, hard skills from the whole CV, one hard skill per item and listing an item shared by several CVs once in the prompt.
- [x] 4.3 Implement passage checks and snapshot conversion in `src/core/profile/sources.ts`. In `sources.test.ts`, cover design §6 normalisation, a highlight's text used as its passage, a reworded highlight marked as not found, a passage found only in the wrong file, whole-word matching ("Java" against "JavaScript", "C" against "C++" and "C#"), an empty passage, identical names with distinct contents, duplicate content, stated and default work authorisation, and a missing level for “fluent” (A4). Give `FakeEngine` its success and `passage-missing.pdf` results for the made-up CVs, and check that only the invented passage is not found.
- [x] 4.4 Wire `npm run smoke:ai` in `package.json` to `scripts/smoke-ai.ts` through the same extraction task and engine, with both modes of design §12: the made-up CVs with rule checks, and named CVs without them. Test the report with a fake engine in `scripts/smoke-ai.test.ts`, with a pass and a fail for each rule (A6, A7). Verify validity, match counts, input tokens, duration and CLI version appear without CV content or paths. Document the opt-in command and upgrade checks in `README.md` (R1–R3).

## 5. Drafts and confirmed versions

- [x] 5.1 Implement `src/core/profile/upload.ts` per design §7. Check eligibility on the server, set the shared flag before asynchronous extraction and clear it on every exit. In `upload.test.ts`, use a temporary database and folder to verify a PDF and DOCX produce one call, one draft and the correct file links. Reject a whole upload that holds an unsupported or unreadable file, and uploads while a draft or a confirmed version exists, before calling the engine.
- [x] 5.2 Cover the failure paths in `src/core/profile/upload.ts` and `upload.test.ts`. Pause the fake engine and attempt a second upload. Verify one call. Simulate invalid output, failure, usage limit, timeout and a save failure after success. Check that no draft, files or text remain and a later manual upload works.
- [x] 5.3 Implement continue, edit, save and discard in `src/core/profile/draft.ts`. Test in `draft.test.ts` that a second draft cannot replace the first, starting an edit while a draft exists is refused, discarding an upload removes its files and text, and discarding an edit preserves the confirmed version and its files.
- [x] 5.4 Implement edits and comparisons in `src/core/profile/diff.ts` and the draft module. Reproduce design §6 in `diff.test.ts`. Check added, removed and changed items, a single edited highlight, a manually added level, a skill moved between sections with its ID and source intact, and changes to salary and gap notes.
- [x] 5.5 Implement confirmation, current profile and history in `src/core/profile/versions.ts`. In `versions.test.ts`, confirm versions 1 and 2, check dates and file links, and verify that an unconfirmed edit never changes the current profile or an earlier snapshot. Check that a second confirmation of the consumed draft creates no version.

## 6. Profile page

- [x] 6.1 Connect `src/app/profile/page.tsx` and `actions.ts` to upload and draft handling, and set the 10 MB upload limit in the form and `next.config.ts` (design §10). In `e2e/upload.spec.ts`, cover mixed files, a file over 1 MB, files over 10 MB in total, a good file with an unsupported one, an unreadable file, continue or discard with no upload or new edit offered while a draft exists, an upload and an edit refused from an outdated page, elapsed seconds, disabled submission and the second-tab message.
- [x] 6.2 Implement failure feedback in `src/app/profile/upload-form.tsx`. Test with Playwright in `e2e/upload.spec.ts` that invalid output and failed calls offer a manual retry that reuses the chosen files, usage limits ask the user to try later and keep the manual retry, a missing or signed-out Claude Code gets its own message, and no failure starts an automatic retry or leaves a draft.
- [x] 6.3 Build `src/app/profile/review-form.tsx` and its save action. In `e2e/profile-review.spec.ts`, check publications, awards and education details, source names and passages, missing-passage marks, keeping, editing, adding and deleting items, skill moves, authorisation, allowed levels, salary units and gap notes. Verify edits survive reopening the draft.
- [x] 6.4 Add the pre-confirmation diff and history to `src/app/profile/page.tsx` and the confirmation action to `actions.ts`. In `e2e/profile-history.spec.ts`, confirm the first draft, edit without a new CV, review the diff, confirm version 2 and verify both versions' files and dates, the current version's sources, and that the earlier version is only listed. Check that after the first confirmation the page offers an edit and no upload, and that no individual deletion is offered.
- [x] 6.5 Let `src/app/profile/upload-form.tsx` add each choice to the chosen files and remove a single file (design §10). In `e2e/upload.spec.ts`, choose two files one after the other and check that both are listed and used, remove one of two and check that only the other is used, and choose a removed file again.

## 7. Manual jobs

- [x] 7.1 Implement `src/core/jobs/fingerprint.ts` per design §8. In `fingerprint.test.ts`, check case, composed and decomposed accents, accented against plain letters, punctuation, repeated and trailing spaces, seniority, I versus II, and C versus C++ versus C#.
- [x] 7.2 Implement insertion and listing in `src/core/jobs/records.ts`. In `records.test.ts`, check manual source, local date, optional URL, refusal of an empty or blank required field, null or current confirmed version at entry, and returning the existing job on conflict. Verify a later confirmation preserves the original job's version and that entry never fetches a URL or calls AI.
- [x] 7.3 Build `src/app/jobs/page.tsx` and `actions.ts`. In `e2e/jobs.spec.ts`, add jobs with and without a URL, check all work modes and the default, name a missing required field and keep the entered values, reload the list, show the existing job on a duplicate and keep different levels separate.

## 8. Reset

- [x] 8.1 Implement `src/core/app-data/reset.ts` per design §11. In `reset.test.ts`, check refusal during a paused extraction, deletion of all app rows and uploads, preservation of migrations and user-owned files, recovery by repeating a failed reset, and version 1 after a fresh upload.
- [x] 8.2 Connect `src/app/settings/page.tsx` and `actions.ts` to reset. In `e2e/reset.spec.ts`, check the irreversible deletion notice, cancellation, refusal during extraction and confirmed reset. Revisit Profile and Jobs to verify empty history, available upload and an empty list.

## 9. Integration and acceptance

- [x] 9.1 Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e` with isolated test data. Record each result in this file and verify the repeatable suites never start Claude.
  - 2026-12-27, Node 24.22.3: `npm ci`, lint, type check and build passed; `npm test` 155 of 155; `npm run test:e2e` 25 of 25. The e2e run puts a stand-in `claude` first on the server's PATH and fails if anything starts it; nothing did. A unit test checks the same for fake mode.
  - 2026-12-28, after 6.5: lint and type check passed; `npm test` 155 of 155; `npm run test:e2e`, with its production build, 27 of 27.
  - 2026-12-28, after the review: `playwright.config.ts` now always creates its own temporary folder. Before, a `QUARRY_DATA_DIR` exported in the shell was used and then deleted. Lint and type check passed; `npm test` 155 of 155; `npm run test:e2e` 27 of 27, both with the variable unset and with it set to a decoy folder, which stayed intact.
- [x] 9.2 Manually check `npm run dev` and `npm start` on the Mac. Open each page without login and try the Mac's network address from another device on the same network. Record the date and connection results here.
  - 2026-12-28, checked by me: all pages opened without login under `npm run dev` and `npm start`, and another device on the same network could not connect.
- [x] 9.3 Opt-in only. On the Pro login without an API key, run `npm run smoke:ai` on the made-up CVs, then `npm run smoke:ai -- <cv>` on a real CV. Every rule check must pass (A6, A7). Record the date, rule results, validation result, match counts, input tokens, duration and CLI version here. Compare with RAID R2 and update the supported version in `src/core/ai/` only after a pass (R3).
  - 2026-12-28, made-up CVs, Claude Code 2.1.349 on the Pro login: 7 of 7 rules passed, output valid, 30 of 30 passages found, 4,320 input tokens (R2: 4,309 in the spike), 13.6 s.
  - 2026-12-28, one real CV, same version and login: output valid, 58 of 58 passages found, 5,125 input tokens, 22.5 s. The rule checks apply only to the made-up CVs. The supported version stays 2.1.349.
- [x] 9.4 Opt-in only. Use `/profile` with a real CV and compare every highlight with the original, to its last word. Check that publications, awards and GPAs are present, and that skills named only in projects or experience are listed. Check that combined hard skills are split and retain their passage. Discard the draft without confirming it, so that 9.5 can upload again. Record the date and outcome here without personal data (A4).
  - 2026-12-28, checked by me against one real CV: passed.
- [x] 9.5 Opt-in only. Use `/profile` with two CVs together before confirming a version, for example the PDF and a DOCX version of the same CV. Verify one extraction, elapsed time feedback, one draft, and no item listed twice. Record the date, duration and outcome here (R1).
  - 2026-12-28, two PDF CVs in one upload: passed, one draft from both files, no item listed twice, 30.7 s (request time in the dev server trace).

## 10. Fixes from the code review

- [x] 10.1 In `src/core/cv-text/extract.ts`, add the addresses behind linked words to the text and name a password-protected DOCX as such (design §5). Add the link to both made-up CVs, a `password.docx`, and a smoke rule for the link. Check in `extract.test.ts` and `smoke-ai.test.ts`.
- [x] 10.2 In `src/core/profile/draft.ts` and `diff.ts`, treat an empty value as missing, and refuse a save from the form of an earlier draft (design §7). Check in `draft.test.ts` and `e2e/upload.spec.ts`.
- [x] 10.3 In `src/core/app-data/reset.ts`, erase the deleted rows from the database files (design §11). Check in `reset.test.ts` that the CV text is no longer in them, also after an earlier discard, and that the reset reports a log it cannot truncate.
- [x] 10.4 Run lint, type check, `npm test` and `npm run test:e2e`.
  - 2026-12-28: lint and type check passed; `npm test` 165 of 165; `npm run test:e2e` 28 of 28.
- [x] 10.5 Opt-in only. Run `npm run smoke:ai` on the made-up CVs. Every rule must pass, the new one for the linked word included. Record the results here as in 9.3.
  - 2026-12-28, Claude Code 2.1.349 on the Pro login: 8 of 8 rules passed, output valid, 32 of 32 passages found, 4,396 input tokens, 14.9 s.
- [x] 10.6 In `src/core/profile/versions.ts`, refuse a confirmation from the page of an earlier draft (design §7). Check in `versions.test.ts` and `e2e/upload.spec.ts`.
  - 2026-12-28: lint and type check passed; `npm test` 166 of 166; `npm run test:e2e` 28 of 28.
