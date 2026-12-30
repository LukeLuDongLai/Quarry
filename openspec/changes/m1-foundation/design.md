# Design

## Context

The repository has no code yet. The motivation and scope are in proposal.md; the behaviour is in the specs. These earlier results constrain this design:

- [ADR 0001](../../../docs/adr/0001-nextjs-local-web-app.md): Next.js with server actions, and business logic in TypeScript modules that do not depend on Next.js.
- [ADR 0002](../../../docs/adr/0002-sqlite-with-drizzle.md): one SQLite file in `data/` through Drizzle, in WAL mode with a busy timeout. No transaction stays open across a Claude call.
- [ADR 0003](../../../docs/adr/0003-claude-code-cli-engine.md): `claude -p` on the Pro login, never `--bare`, never with `ANTHROPIC_API_KEY` in the environment, and a pinned Claude Code version.
- [ADR 0004](../../../docs/adr/0004-profile-versions-as-json-snapshots.md): each profile version is a JSON snapshot with a schema version and item IDs that stay the same across versions.
- Spikes: A1 (`spike/claude-cli-pro`), A5 (`spike/cv-text-extraction`), A4 and R1 (`spike/profile-extraction`) and R2 (`spike/cli-context`). The results are in [docs/RAID.md](../../../docs/RAID.md).

## Goals / Non-Goals

**Goals:**
- Cut the context each Claude call loads to what the task needs (R2). This is the first priority.
- Keep every rule that touches Claude, the database or `data/` behind one module, so later milestones reuse it unchanged.
- Make every spec scenario testable. The fake engine covers the app's own behaviour, the opt-in smoke check covers the scenarios that depend on Claude's answer, and the manual checks are named under Testing.

**Non-Goals:**
- Conversations with `--resume` (F6) and the daily pipeline. The engine interface leaves room for them, but M1 builds neither.
- Token use in my own Claude Code development sessions. That is a setting of my machine, not app behaviour.

## Decisions

### 1. Code layout

- `src/app/` holds the Next.js routes: `/profile`, `/jobs` and `/settings`, plus their server actions.
- `src/core/` holds modules that do not import Next.js:
  - `db/`: Drizzle schema, client and migrations;
  - `ai/`: the engine;
  - `cv-text/`: text extraction;
  - `profile/`: schemas, draft, diff and versions;
  - `jobs/`;
  - `app-data/`: the reset.
- Server actions only check input, call `src/core`, and revalidate the page.
- Each area gets its own `AGENTS.md`.

*Alternative:* put the logic in the route folders. That breaks ADR 0001, because the M3 pipeline must call the same code without Next.js.

### 2. AiEngine interface

```ts
interface AiEngine {
  run<T>(task: { name: string; system: string; prompt: string; schema: ZodType<T>; model: string }): Promise<AiResult<T>>;
}
type AiResult<T> = { ok: true; value: T; inputTokens: number } | { ok: false; error: AiError };
type AiError = { kind: "failed" | "invalid_output" | "usage_limit" | "not_logged_in" | "cli_not_found"; message: string };
```

- The engine returns errors as values and never throws for an expected failure. It starts `claude` once per call and never retries. Claude Code itself retries temporary API failures, up to 10 times by default; the timeout in decision 4 covers those retries.
- `inputTokens` is the sum of the CLI's `input_tokens`, `cache_creation_input_tokens` and `cache_read_input_tokens`. The smoke check reports it (R2).
- `FakeEngine` returns canned values or errors for each task name. Vitest and Playwright use it. `QUARRY_AI_ENGINE=fake` selects it in the running app.
- In the running app, `FakeEngine` picks its behaviour from the uploaded file's name in the prompt: `usage-limit.pdf`, `failed.pdf`, `invalid.pdf`, `not-logged-in.pdf` and `cli-not-found.pdf` return that error, `slow.pdf` waits a few seconds and succeeds, `passage-missing.pdf` returns one item whose passage is not in the CV, and any other name succeeds at once. A success is a result written for the two made-up CVs in `test-fixtures/`, uploaded alone or together, so its passages are found. The files with special names are copies of the PDF one. Playwright can then reach every state without a test-only page or route.
- `ClaudeCodeCliEngine` is the only code that spawns `claude`.

*Alternative:* throw exceptions. Callers would have to remember that a usage limit is not a bug, and the spec treats it differently from other failures.

### 3. A minimal context for each call (R2)

The R2 spike measured where the input tokens of one call come from:
- the MCP servers configured on my machine, about 58,000 tokens;
- Claude Code's default system prompt, about 3,250 tokens;
- the repository's `CLAUDE.md`, `AGENTS.md` and skills, about 2,500 tokens.

Skills and slash commands made no measurable difference. `ClaudeCodeCliEngine` therefore runs every call like this:

- **Working folder:** an empty folder made for the engine, `os.tmpdir()/quarry-ai/`, never the repository. No project instructions or skills are found there.
- **Fixed flags:** `-p --output-format json --no-session-persistence --tools "" --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --disable-slash-commands`.
- **Per task:** `--model <model>`, `--system-prompt <task.system>`, and `--json-schema <draft-07 JSON Schema built from task.schema>`.
- **Input:** the prompt goes on stdin. The process runs without a shell, and its environment has no `ANTHROPIC_API_KEY` and no `CLAUDE_CODE_OAUTH_TOKEN`.

Measured with this setup: 862 input tokens for a one-line prompt, against 64,826 by default. A small `--json-schema` adds about 540. Structured output still works. A full profile extraction from my CV with this setup loaded 4,309 input tokens, against 65,329 in the A4 spike. Its passages all matched exactly (43 of 43), and it found the same contact, education, experience and project items.

When a later task needs a skill, such as job-description analysis in M2, the task reads that skill's files from `.claude/skills/<name>/` and puts their text into its system prompt. With a custom system prompt, the CLI does not offer skills by itself. This loads only the skill the task uses. It also keeps ADR 0003's point that prompts and skills are shared, so an Agent SDK engine could use the same text.

*Alternatives:*
- Default flags in the repository folder: 65,000 tokens per call, which spends the Pro quota on MCP tool definitions.
- `--bare`: it cannot use the Pro login (A1, ADR 0003).
- Only `--strict-mcp-config`: it removes most of the cost, at 6,655 tokens, but it still loads my user settings, the repository instructions and the default system prompt. Those can change without the app knowing.

### 4. Errors, usage limits and the CLI version (A3, R3)

- An exit code other than 0, or `is_error: true`, is a failure. The spikes showed that `subtype` stays `"success"` even then.
- `api_error`, `api_error_status` and `terminal_reason` decide the error kind:
  - `api_error` `rate_limit`, or status 429, becomes `usage_limit`. A 429 can also be a short throttle that is not my plan's limit; "try later" fits both;
  - `api_error` `no_credential` or `authentication_failed` becomes `not_logged_in`;
  - `terminal_reason` `structured_output_retry_exhausted` becomes `invalid_output`;
  - anything else becomes `failed`.
- Only `no_credential` was seen in a spike. The other values come from the [Agent SDK reference](https://code.claude.com/docs/en/agent-sdk/typescript), read on 2026-12-27; that `claude -p` puts the same names in `api_error` is not tested (A3).
- When the `claude` program is not found (spawn error `ENOENT`), also during the version check, the kind is `cli_not_found`, and the message says to check that Claude Code is installed. Any other spawn error is `failed`.
- **Messages:** the app shows and logs a fixed text for each error kind, plus `api_error`, `terminal_reason` and the exit code. It never shows or logs the CLI's `result`, stderr, the prompt or a file path, because they can contain CV text or personal data.
- A3 is accepted, so a usage limit the engine does not recognise shows as a generic failure, and nothing is saved.
- A JSON result that does not parse, or a `structured_output` that does not validate against the Zod schema, is `invalid_output`.
- Each call has a timeout of 5 minutes. When it runs out, the engine kills the process and returns `failed`. One CV took 19 seconds (R1).
- `SUPPORTED_CLAUDE_CODE_VERSION` is a constant in `src/core/ai/`. The engine reads `claude --version` once per process.
  - If the version differs, the engine logs a warning.
  - If the version differs and the call fails, the `not_logged_in` message adds: "Claude Code changed from <supported> to <found>; run the smoke check."
  - The engine does not refuse to run, because Claude Code updates itself and refusing would stop the app after every update. R3 fails loudly anyway: with no API key in the environment, `--bare` cannot bill anything, and it fails with `no_credential`.
- **What "pins" means in ADR 0003:** the constant records the last version that passed the smoke check. It does not lock the installed version, because my development sessions use the same program.
- **When to run the smoke check:** after a version warning, or after a `not_logged_in` error. If it passes, update the constant. If it fails, find the cause and fix the engine's flags or parsing first. The app takes no action by itself.

### 5. CV text

- PDF: unpdf. The stored text is the lines rebuilt from the pdf.js text items, which is the A5 method.
- DOCX: mammoth's raw text. It was accepted without a test (A8).
- **Links:** the visible text does not hold the address behind a linked word such as "LinkedIn". The app reads the addresses from the PDF's link annotations and the DOCX's hyperlinks, and adds those the text does not print under a last line "Links:", as `LinkedIn: https://...`. They come last and not beside the word, because a highlight must stay an exact copy of its bullet.
- **Unreadable files:** an extractor that throws (a damaged or password-protected file), or a text that is empty after trimming (a scanned PDF), rejects the whole upload before the engine is called. The message names each such file and the reason, and never the extractor's own error text. mammoth does not say that a DOCX is password-protected; the app recognises it by the `EncryptedPackage` stream Office stores it in.
- The text of each file is stored with the file. The passage check compares against the same text that was sent to Claude.
- **What leaves the Mac:** the extraction sends Claude the text and names of the uploaded CVs, with the instructions and the output schema. It does not send the files themselves. Nothing else in M1 calls Claude.

### 6. Extraction and the passage check (A4)

Two Zod schemas, each the only definition of its shape:

- **`ExtractedProfile`** is the AI output format. Every item has `source: { file, passage }`, where `file` is a file number. A highlight is only `{ file, text }`: its text is a verbatim copy of the whole bullet, and the app uses it as the passage too. `publicationsAndAwards` is a list of the same shape. An education entry has an optional `details` text for a GPA or honours. Work authorisation and language levels are optional. A level is the scale enum or missing, and a stated level has its own `levelSource`.
- **`Profile`** is the stored format, with `schemaVersion: 1`. The app adds:
  - an `id` (UUID) to every item;
  - a `found` flag to every CV source;
  - the details a CV rarely states: work authorisation, salary floor in gross euros per year, and notes on the career gap.

  A source is either `{ kind: "cv", file, passage, found }`, where `file` is the sha256, or `{ kind: "me" }`.

- **Model:** `sonnet`, the only model tested; it passed the third A4 run below. Extraction runs only on upload, so quota is not the reason. If later extractions reword or shorten highlights, compare `opus`.
- **Several CVs:** one call gets all the files. The prompt says to combine them and to list an item they share once, with the fullest wording and the file that wording is in. Highlights are items too, so a job in two CVs keeps the different highlights of both.
- **File numbers:** the prompt labels the files "File 1: CV.pdf", "File 2: CV.pdf". Claude returns the number, and the app stores the file's sha256. A number that is not in the list makes the result `invalid_output`. The review form adds "(2)" to a repeated name. Files with the same content in one upload are used once.
- **Source per item:** changing any value of an item sets its source to `{ kind: "me" }` and keeps its ID. Highlights are items of their own. A language has `source` and `levelSource`. Moving a skill between hard and soft keeps its ID and source.

After Claude answers:
1. The app checks every passage against its file's text. Before comparing, both sides are normalised: every run of whitespace, line breaks included, becomes one space, en and em dashes become `-`, curly quotes become straight quotes, and bullets are removed. The passage must match as whole words: the characters just before and after the match are not a letter, a digit, `+` or `#`. Any occurrence in the text counts. So "Java" is not found in "JavaScript", nor "C" in "C++".
2. A passage that matches is `found: true`. One that does not match, or is empty, is `found: false`, and the review form shows the "passage not found in CV" mark.
3. If the CV did not state work authorisation, the app sets the default text with `{ kind: "me" }`.

`found: true` means the passage is in the CV, not that it supports the whole item. A name inside a dotted name still matches, such as "Node" in "Node.js". The review form shows the passage beside the item, so I judge that.

Example, with `a1…` for a file's sha256:

```jsonc
// 1. ExtractedProfile, from Claude
"experience": [{
  "title": "Backend Intern", "organisation": "Acme", "dates": "Jul 2022 – Sep 2022",
  "source": { "file": 1, "passage": "Backend Intern | Acme Jul 2022 – Sep 2022" },
  "highlights": [{ "file": 1, "text": "Built a REST API" }, { "file": 1, "text": "Wrote tests" }]
}],
"languages": [{ "language": "Spanish", "source": { "file": 1, "passage": "Spanish" } }]

// 2. Profile, version 1: IDs and `found` added, file number replaced, highlight text used as its passage
"experience": [{
  "id": "e1", "title": "Backend Intern", "organisation": "Acme", "dates": "Jul 2022 – Sep 2022",
  "source": { "kind": "cv", "file": "a1…", "passage": "Backend Intern | Acme Jul 2022 – Sep 2022", "found": true },
  "highlights": [
    { "id": "h1", "text": "Built a REST API", "source": { "kind": "cv", "file": "a1…", "passage": "Built a REST API", "found": true } },
    { "id": "h2", "text": "Wrote tests", "source": { "kind": "cv", "file": "a1…", "passage": "Wrote tests", "found": true } }]
}],
"languages": [{ "id": "l1", "language": "Spanish", "source": { "kind": "cv", "file": "a1…", "passage": "Spanish", "found": true } }]

// 3. Version 2, after I edit h1 and set the level. Only these items differ:
{ "id": "h1", "text": "Built a REST API used by 3 teams", "source": { "kind": "me" } }
{ "id": "l1", "language": "Spanish", "source": { /* as in version 1 */ }, "level": "B2", "levelSource": { "kind": "me" } }

// 4. Diff, by ID: h1 changed (text, source), l1 changed (level, levelSource)
```

The prompt tells Claude to:
- extract only what the CVs state, and give the shortest passage that supports each item;
- copy every passage character for character, and write a space where it crosses a line break;
- copy each highlight, publication and award in full, from its first word to its last, without rewording or dropping a part;
- take hard skills from the whole CV, projects and experience included, and list each skill once;
- list one hard skill per item: "Java (Spring Boot)" becomes "Java" and "Spring Boot", each with the same passage. A combined item would not match a job that names only one of them;
- combine all files into one profile, as described under "Several CVs" above;
- list each publication and each award as a separate entry, and put a GPA or honours in the `details` of its education entry;
- give a language a level only when the CV states it on the scale, and never convert words such as "fluent" into a level;
- set the work authorisation only when a CV states it, copied as written.

The tested wording is `system` in `spikes/extraction-rules/extract.mjs` on branch `spike/extraction-rules`. The implementation starts from it.

**Why a highlight has no separate passage:** in the first two A4 runs, the passage of 7 of 12 and 8 of 13 highlights stopped at the first line. Worse, the text of 1 and 3 highlights was reworded or cut, and nothing was marked, because the short passage was in the CV. With one copy, a reworded highlight is not found in the CV and gets the mark. In the third run, with the copy and skill-splitting rules above and this format, all 13 highlights were complete and in the CV, and combined skills were split.

The third run also showed two gaps. My CV's publications, awards and GPAs had no field, and skills named only in projects or experience, such as SQLite, were missing. The fields and the whole-CV rule above close them; a later spike with two made-up CVs confirmed them, and the combining of several CVs, in 3 of 3 runs (RAID A6, A7). My own CV was not tested with these rules, so the smoke check and the real extraction in tasks.md check them again after implementation.

A highlight cut short at its end, with nothing else changed, is still found in the CV and is not marked. I check that in the review form.

*Alternative:* join the lines of each paragraph before the call. That needs a paragraph detector for every layout, and the text stored and shown would differ from what the PDF shows.

### 7. Storage (ADR 0004)

Drizzle tables:

| Table | Columns |
| --- | --- |
| `cv_files` | `sha256` (primary key), `original_name`, `stored_path`, `text`, `uploaded_at` |
| `profile_draft` | `id` (primary key, always 1, so a second draft cannot exist), `kind` (`upload` or `edit`), `base_version`, `data` (JSON `Profile`), `created_at` |
| `profile_draft_files` | `sha256` |
| `profile_versions` | `number` (primary key), `confirmed_at`, `data` (JSON `Profile`) |
| `profile_version_files` | `number`, `sha256` |
| `jobs` | `id`, `company`, `title`, `location`, `work_mode` (`on-site`, `hybrid`, `remote` or `not-stated`), `url`, `jd_text`, `source`, `added_on`, `profile_version` (nullable), `fingerprint` (unique) |

- **Uploads:** an upload is offered only while there is no version and no draft. The server checks this again before the steps below, and refuses an upload from an outdated page without calling the engine. No transaction is open during the Claude call.
  1. Set an in-memory "extracting" flag. If it is already set, refuse the upload. The flag is cleared when the upload ends, whatever the result, and a restart clears it too. It lives on `globalThis`, so every route of the one Next.js process sees the same flag.
  2. Keep the files in memory and extract their text. If any file is rejected (decision 5), stop here. Otherwise call the engine.
  3. If the call succeeded, empty `data/uploads/`, store the files as `data/uploads/<sha256>.<ext>`, and write `cv_files`, the draft and its file links in one transaction. If this step fails, empty `data/uploads/` again.

  A failed call has written nothing, so there is nothing to clean up. Emptying `data/uploads/` is safe, because with no version and no draft no file in it is in use. Only the app writes to that folder; CVs I keep in `data/cv/` myself are never touched.
- **Discard:** the app deletes the draft. For an upload draft it also deletes the `cv_files` rows and empties `data/uploads/`: no version exists yet, so nothing else uses them.
- **Confirm:** one transaction inserts version `max(number) + 1`, or 1 when the table is empty. It copies the draft's file links: an edit draft takes the files of its base version. Then it deletes the draft.
- **Edit:** offered only while a version exists and no draft does; the server checks this again and refuses otherwise. A new draft copies the current version's `data`. Items keep their IDs, added items get new IDs, and a changed item gets the source `{ kind: "me" }` (decision 6).
- **Outdated pages:** the review form and the confirm page send the `created_at` of the draft they were opened for. If the stored draft has another one, the app refuses to save or confirm.
- **Empty values:** when the app compares items, for their source or in the diff, an empty value is the same as a missing one.
- **Diff:** for each section, the app compares items by ID: added, removed, or changed (a field value or the source differs). The details are compared field by field.
- **The ADR 0004 note on "Same CV uploaded again":** that requirement was removed after the ADR was accepted. The `cv_files` table is still keyed by content hash, which gives sources a stable reference to a file; no upload rule depends on it now.

### 8. Jobs

- **Fingerprint:** `company|title|location`. For each part, in this order: Unicode NFC, lowercase, replace punctuation except `+` and `#` with a space, collapse spaces, trim. Accents and level words are kept.
- **Required fields:** the server action trims company, title, location and JD text, and refuses an empty one. The form shows which field is missing and keeps the values.
- **Adding a job:** an insert that conflicts on `fingerprint` returns the existing job, and the page shows it.
- **Profile version:** `profile_version` holds the current version number when the job is added, or null.

### 9. Local access

`npm run dev` and `npm start` pass `-H 127.0.0.1`. The pages have no auth middleware. A test cannot run from another device, so that scenario is a manual step in tasks.md.

### 10. Long calls (R1)

The upload form disables itself while the extraction runs, and shows "Extracting your profile..." with the elapsed seconds. It uses React's pending state for server actions, so it needs no polling or job queue. The limit for one upload is 10 MB in total, because the Next.js default of 1 MB is too small for several CVs or one with a photo. The form checks it before sending, because a request over the Next.js limit fails without a useful message. `experimental.serverActions.bodySizeLimit` is `11mb`, which leaves room for the form data around the files.

The form keeps the chosen files in component state, because a file input replaces its files on every choice and React clears it after the action returns. Each choice is added to that list and the input is emptied, so a removed file can be chosen again. The server already uses files with the same content once, so the form does not look for duplicates. "Retry" submits the same files again; after a reload I choose them again.

The disabled form covers one tab. The flag in decision 7 covers the others: an upload there is refused with "An extraction is already running".

### 11. Reset

The Settings page asks for confirmation in a dialog that lists what will be deleted. While an extraction runs, the app refuses the reset and says why; the 5-minute timeout limits the wait. Otherwise the app:
1. deletes `data/uploads/`;
2. deletes every row of every app table in one transaction;
3. runs `VACUUM` and truncates the write-ahead log, because SQLite keeps the content of deleted rows in its files. If another process is reading the database, the log cannot be truncated and this step fails.

If a step fails, the page shows an error, and running the reset again finishes it.

It does not delete the database file. This keeps the migrations applied, and leaves files in `data/` that the app did not write, such as spike output.

### 12. Testing

- **Vitest unit tests:**
  - fingerprint;
  - passage normalisation and matching;
  - the diff;
  - the engine's argument list and error mapping, with a fake child process;
  - the extraction-to-`Profile` conversion, including the default work authorisation and two files named `CV.pdf`;
  - the version 1 to version 2 example in decision 6, with version 1 unchanged;
  - `ACME,` = `ACME`, `Front-End` = `Front End`, `Engineer I` ≠ `Engineer II`, `C++` ≠ `C#` ≠ `C`;
  - CV text in the CLI's `result` or stderr never reaches a message or a log.
- **Vitest integration tests:** `src/core` against a temporary SQLite file and `FakeEngine`. They cover upload, confirm, edit, discard, reset, version numbers and job dedup.
- **Failure tests**, with the same setup:
  - while an extraction runs, a second upload and a reset are refused, and the engine is called once;
  - a failed call or a timeout leaves no rows and no files, and makes no second call;
  - a failed save after a successful call leaves no rows and no files;
  - discarding an uploaded draft leaves no files or text.
- **Playwright:** the running app with `QUARRY_AI_ENGINE=fake`, for the scenarios in the specs. `QUARRY_DATA_DIR` replaces `data/` with a temporary folder. Test files run one at a time, each from an empty, migrated database.
- **Fixtures in `test-fixtures/`:** a made-up two-page PDF CV and a DOCX CV, both in English. Together they hold:
  - the same job in both, each with one highlight the other lacks;
  - the word "LinkedIn" as a link, in both;
  - Spanish spoken "fluently", and a stated work authorisation;
  - a publication, an award and a GPA;
  - SQLite, named only in a project;
  - names with accented characters, which covers the A5 note on accents.

  Small bad files cover the rejections: a damaged PDF, a password-protected PDF and DOCX, and a PDF without text. My own CV is never a fixture.
- **Opt-in smoke check:** `npm run smoke:ai` runs one real extraction from the two made-up CVs and prints pass or fail for each rule: the shared job listed once with both highlights, the address behind the linked word, the empty level for "fluently", the stated work authorisation, the publication, award and GPA, and SQLite as a hard skill (A6, A7). `npm run smoke:ai -- <cv>...` runs one real extraction from my own CVs, without the rule checks. Both print whether the result is valid, the passage match counts, the input tokens (R2), the duration (R1) and the Claude Code version (R3).
- **Manual checks in tasks.md:**
  - another device cannot connect;
  - the real CV extraction through the UI;
  - one real upload of two CVs, with its duration (R1).

## Risks / Trade-offs

- [R2: a CLI update starts loading context that these flags do not cover] → The smoke check prints the input tokens. Rerun it after each Claude Code update; a large jump means the flags need a change.
- [R3: `--bare` becomes the default for `-p`] → The version warning and the `not_logged_in` message point to the smoke check. With no API key in the environment, nothing is billed.
- [A custom system prompt drops Claude Code's own instructions] → The task prompts must say everything they need. The R2 spike showed structured output still works.
- [A3: an unrecognised usage limit] → It shows as a generic failure, saves nothing and is not retried (RAID A3 accepted).
- [R1: several CVs in one upload take longer than measured] → The pending state, the 5-minute timeout and one extraction at a time. One real run in tasks.md uploads two CVs and records the duration.
- [A4: Claude rewords or shortens a highlight] → Rewording is marked "passage not found in CV". A cut at the end is not; I check it in review, and tasks.md checks one real extraction.
- [A server action that runs for tens of seconds, as noted in ADR 0001] → Acceptable for one local user. Revisit if CV generation in M4 needs progress steps.
- [The SQLite driver is a native module] → Check the install on the current Node LTS when the dependency is added, as AGENTS.md requires.

## Migration Plan

This is a new repository. The first Drizzle migration creates the tables. There is no data to move and nothing to roll back.
