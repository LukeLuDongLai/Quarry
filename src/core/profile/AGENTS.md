# src/core/profile

The candidate profile: extraction, draft, diff and versions.

- `schemas.ts`: `extractedProfileSchema`, the format Claude returns, and `Profile`, the stored format. Each is the only definition of its shape.
- `extract.ts`: the extraction prompt and call.
- `sources.ts`: checks every passage against its CV and turns the extraction into a `Profile`. `locatePassage` is the only definition of where a passage is; "found" and the mark in the CV pane (`passageRanges`) both use it.
- `upload.ts`: the first upload, from reading the files to storing the draft. Holds the flag that allows one extraction at a time.
- `draft.ts`: the single draft: edit, save, discard. `saveDraft` decides every source itself and ignores what the form sends; it refuses a form opened for an earlier draft.
- `diff.ts`: the differences between two profiles, matched by item id.
- `versions.ts`: confirms a draft, but not from a page opened for an earlier one, and reads the current profile, the history and the text of the CV files (`cvTexts`).

Rules:
- Later features read only `currentVersion()`, never the draft.
- Version rows are only inserted. Never update or delete one; only a reset of all data does.
- A failed extraction stores nothing: no rows and no files.
- Every item keeps its `id` across versions (ADR 0004) and has a source: a CV passage, or entered by me.
- After a change to the prompt or `extractedProfileSchema`, run `npm run smoke:ai`; only a real call proves the rules (RAID A6, A7).
- Work authorisation, levels and skills are never guessed. Do not weaken a rule in the prompt.

Commands: `npm run lint`, `npm run typecheck`, `npx vitest run src/core/profile scripts`.
