# Proposal

## Why

Every later feature reads my confirmed profile and works on stored jobs, and every AI feature calls Claude on my Pro plan. M1 builds that base: a local web app where I upload my CV, check and confirm the profile Claude extracts from it (F0), and enter a job by hand, plus the single path through which all AI calls run. Source requirements: the [PRD](../../../docs/PRD.md) and the former M1 spec (`docs/specs/m1-foundation.md`, removed after this change took it over; see git history).

## What Changes

- A Next.js web app that runs on my Mac, reachable only from it, with no login.
- A Profile page: upload one or more PDF or DOCX CVs before the first version is confirmed, review the profile Claude extracts with the CV passage behind each field, marked when the passage is not found in the CV, edit it, add what a CV rarely states, see the diff against the current version, and confirm it as a new version or discard it. Later changes are edits.
- Profile versioning: confirmed versions are numbered, never changed, and listed with their dates and source CV files.
- A Jobs page: add a job by hand and list the jobs added, with a dedup fingerprint that keeps level words such as I and II.
- The `AiEngine` interface with `ClaudeCodeCliEngine`, which runs the Claude Code CLI on my Pro login, validates every result against a Zod schema, and reports failures and usage limits without retrying.
- A fake engine for repeatable tests, and an opt-in smoke check against the real CLI.
- A Settings page with a reset that deletes all app data in one step, after a confirmation. Single profile versions cannot be deleted.

## Capabilities

### New Capabilities

- `local-access`: how the app is reached: only from this Mac, with no login.
- `candidate-profile`: CV upload, extraction into a draft with sources, review and editing, versioning and the current profile that later features read.
- `job-records`: manual job entry, the dedup fingerprint and the job list.
- `ai-engine`: the single path for Claude calls, schema validation of results, failure and usage-limit handling, and test isolation.
- `app-data`: deleting all the data the app has stored, in one step.

### Modified Capabilities

None.

## Out of scope

- Filters, scoring, discovery, alert emails, CV generation, the tracker, interview prep and skill gaps. Jobs added in M1 are scored once M2 exists.
- Fetching a JD from a pasted URL, and AI extraction of job fields from pasted text.
- Company and location alias tables; they arrive with filters and discovery.
- The Agent SDK engine and API-key mode.
- A user interface in any language but English.
- CVs in any language but English as profile input. A Spanish CV is only an output, translated from the approved English version in M4.

## Dependencies

- RAID: A1, A2, A3, A4, A5, A6, A7, A8, R1, R2, R3.
- ADR: 0001, 0002, 0003, 0004.

## Impact

- New repository scaffold: Next.js app, Drizzle schema and first migration, Vitest and Playwright set-up.
- New dependencies: Next.js, React, Drizzle ORM with a SQLite driver, Zod, a PDF text extractor, a DOCX text extractor, Vitest, Playwright.
- New local data: the SQLite database and uploaded CV files in `data/`, which is never committed.
- External system: the Claude Code CLI, signed in with my Claude Pro plan.

## Decisions

- 2026-12-23: At most one profile draft exists at a time (candidate-profile, "One draft at a time").
- 2026-12-23: A job can be added before any profile is confirmed; it is stored with no profile version (job-records, "Job record details").
- 2026-12-26: A file counts as already uploaded only once it is in a confirmed version; after a failed extraction or a discarded draft it can be extracted again (candidate-profile, "Same CV uploaded again") (superseded 2026-12-27, see below).
- 2026-12-26: Each extracted passage is checked against the CV text; a field whose passage is not found is marked, and I keep, edit or delete it (candidate-profile, "Passages are checked against the CV").
- 2026-12-26: Target roles and seniority are not profile fields; they belong to the M2 filters (candidate-profile, "Details a CV rarely states").
- 2026-12-27: Confirmed profile versions cannot be deleted one by one. All app data (profiles, CV files, jobs and every later record) can be deleted at once after a confirmation, and version numbers then start at 1 again (app-data, "Reset all data").
- 2026-12-27: CVs can be uploaded only until the first version is confirmed. Later changes are edits; starting again means resetting all data (candidate-profile, "Upload CVs").
- 2026-12-27: Work authorisation and language levels are extracted when the CV states them, with their passage. Otherwise work authorisation starts with the default, and language levels are left for me (candidate-profile, "Details the CV states").
- 2026-12-27: Sources are kept per item, not per value; a language level has its own source (candidate-profile, "Field sources follow my edits").
- 2026-12-27: Only one extraction runs at a time, across tabs (candidate-profile, "One draft at a time").
- 2026-12-27: A reset is refused while an extraction runs (app-data, "Reset all data").
- 2026-12-27: "+" and "#" count in the job fingerprint (job-records, "Dedup fingerprint").
- 2026-12-27: Several CVs in one upload are combined into one draft, and an item they share is listed once (candidate-profile, "Extract a draft profile with sources").
- 2026-12-27: The profile also holds publications and awards, and education details such as a GPA. Hard skills are taken from the whole CV, not only its skills section (candidate-profile, "Extract a draft profile with sources").
- 2026-12-27: Only English CVs are uploaded. A Spanish CV is made later by translating the finished English one (candidate-profile, "Upload CVs").
- 2026-12-27: While a draft exists, the Profile page offers no upload and no new edit, only to continue or discard the draft (candidate-profile, "One draft at a time").
- 2026-12-27: A passage counts as found only as whole words (candidate-profile, "Passages are checked against the CV").
- 2026-12-27: An upload with an unsupported or unreadable file, or over 10 MB in total, is rejected as a whole (candidate-profile, "Reject files that cannot be used").
- 2026-12-27: A manual retry reuses the chosen files until the page is reloaded, also after a usage limit (ai-engine, "Failed calls save nothing" and "Usage limit").
- 2026-12-27: A job needs a company, title, location and JD text; only the URL is optional, and work mode starts as not stated (job-records, "Add a job by hand").
- 2026-12-27: Accents count in the job fingerprint (job-records, "Dedup fingerprint").
- 2026-12-27: Earlier profile versions are only listed, with their number, confirmation date and CV files; their contents cannot be opened in M1 (candidate-profile, "Profile history").
- 2026-12-28: Choosing more CV files adds to the files already chosen, and each chosen file can be removed before the upload (candidate-profile, "Choose files in several steps").

- 2026-12-28: A reset also erases the deleted data from the database files (app-data, "Reset all data").
- 2026-12-28: The number added to a repeated file name, as in "CV.pdf (2)", may differ between a draft and its confirmed version. I will not upload two different CVs with the same name.

## Approval

Approved on 2026-12-27. Approved again on 2026-12-28 with one addition: choosing CV files in several steps and removing chosen files. Approved a third time on 2026-12-28 with the fixes from the code review: linked words, password-protected DOCX files, saving or confirming from an earlier draft's page, and erasing deleted data from the database files (design §5, §7 and §11).

Reason: I am the only user and want a working MVP first. The remaining review findings do not block its basic functions, and I do not want much design effort spent on handling user misuse.
