# Tasks

Each group ends with `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:e2e` passing.

## 1. Passages and CV texts

- [x] 1.1 In `src/core/profile/sources.ts`, add `locatePassage` and base `passageFound` on it (design §2). Check: `sources.test.ts` tests the exact range for every existing "found" case, including a line break, a dash, a curly quote and a bullet, and no range for every "not found" case.
- [x] 1.2 In `src/core/profile/versions.ts`, add `cvTexts(app, files)`. Check: `versions.test.ts` reads the texts of a confirmed version with two files, and `draft.test.ts` those of an uploaded draft.
- [x] 1.3 Name both functions in `src/core/profile/AGENTS.md`. Check: read it against the code.

## 2. Page frame and Settings

- [x] 2.1 Add `src/app/sidebar.tsx`, `page-main.tsx` and `pane.tsx`, reduce `layout.tsx` to the document, and put the three pages in the frame with their present content (design §1). Check: `e2e/local-access.spec.ts`, and a new `e2e/layout.spec.ts` for "Sidebar on every page".
- [x] 2.2 Replace the rules below the variables in `src/app/globals.css` with the frame, cards, buttons and fields (design §8). Check: `layout.spec.ts` for "Narrow windows" at 720 pixels.
- [x] 2.3 Put the reset of `src/app/settings/page.tsx` in a card and style `reset-dialog.tsx`. Check: `e2e/reset.spec.ts` passes unchanged.
- [x] 2.4 Update the code map in `src/app/AGENTS.md`. Check: read it against the code.

## 3. Jobs

- [x] 3.1 Add `src/app/jobs/jobs-view.tsx` with the table and the job in the pane (design §7). Check: `e2e/jobs.spec.ts` for "Open a job", including no jobs and opening another job.
- [x] 3.2 Move the values of `job-form.tsx` into `jobs-view.tsx` and open the form in the pane. Check: `jobs.spec.ts` for "Add a job in the pane", and its M1 tests for work modes, missing fields and duplicates.
- [x] 3.3 Check in `layout.spec.ts`, with 40 stored jobs: the title and table header stay in view, the pane opens and closes with the keyboard, it slides in, and it does not with reduced motion.

## 4. Profile with a confirmed version

- [x] 4.1 Add `src/app/profile/sections.ts` and make `profile-view.tsx` show one section at a time, with the sections, counts and versions in the sidebar (design §4). Check: `e2e/profile-history.spec.ts` for "One section at a time" and "Profile history".
- [x] 4.2 Add `src/app/profile/cv-pane.tsx` and pass the texts and ranges from `page.tsx` (design §2 and §3). Check: a new `e2e/cv-pane.spec.ts`, from `cv.pdf` and `cv.docx`, for "CV pane" and "Go to the passage of an item" on the Profile page.
- [x] 4.3 Check in `cv-pane.spec.ts` that the CV pane keeps its position while the main area scrolls.

## 5. Review form

- [x] 5.1 Fold the sections of `review-form.tsx` and show how many passages were not found in each heading (design §5). Check: `e2e/profile-review.spec.ts` for "Fold the sections of a draft".
- [x] 5.2 Open the CV pane beside the form, choose an item by click or focus, and show the source of a language level. Check: `cv-pane.spec.ts` for the review form, and `profile-review.spec.ts` for "Passages are checked against the CV" and "Field sources follow my edits".
- [x] 5.3 Restyle the fields, and show moving and deleting on the chosen skill. Check: the M1 tests in `profile-review.spec.ts` for adding, editing, deleting and moving.
- [x] 5.4 Replace the browser's `required` check with the form's own. Check: `profile-review.spec.ts` for "Items without text are not saved".

## 6. Upload, waiting draft and confirm

- [x] 6.1 Put `upload-form.tsx` and the waiting draft in cards (design §6). Check: `e2e/upload.spec.ts`; only the steps that read a source change.
- [x] 6.2 Show the changes on the confirm page in one card, with the buttons in the header. Check: `profile-history.spec.ts` for the changes, and `upload.spec.ts` for the pages of an earlier draft.

## 7. Final checks

- [x] 7.1 Compare every page with `docs/DESIGN.md`, and correct the document where the finished pages showed a rule to be wrong. Check: no color, size, font, radius or shadow value in `src/app/` outside the variables in `globals.css`.
- [x] 7.2 Compare the changed browser tests with the M1 specs, and list here any scenario that lost its check. Check: the list is empty. Result, 2026-12-29: one check had been lost ("Starting an edit" keeps the sources) and is back in `profile-history.spec.ts`; the list is empty.
- [x] 7.3 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` and `openspec validate redesign-ui --strict`, and record the results here. Result, 2026-12-29: lint and types pass, 172 unit tests and 44 browser tests pass, and the change is valid.
- [x] 7.4 By hand, in my own browser with my own CV: upload, review beside the CV, confirm, look through every section, add and open a job. Fields grow with their text (A9). Record the date and result here, and update A9 in `docs/RAID.md`. Result, 2026-12-29: done in Chrome with two real CVs on a temporary data folder, which was then reset; I was satisfied with the result. That fields grow was measured separately with a made-up CV (A9).

## 8. Findings of the code review

- [x] 8.1 Fix the pane: the focus after closing and opening it, the scroll position for another job, the source of an item after saving, and a field that left the view in a narrow window. Check: `layout.spec.ts`, `cv-pane.spec.ts` and `profile-review.spec.ts`.
- [x] 8.2 Show the source of a language level on the Profile page. Check: `cv-pane.spec.ts`.
- [x] 8.3 Stack the areas under 1024 pixels, and fit the job table and long links in every window. Check: `layout.spec.ts` from 500 to 1440 pixels with 40 jobs, and `cv-pane.spec.ts` for every section at 500 and 720 pixels.
- [x] 8.4 Keep a job that has the focus out from under the table header. Check: `layout.spec.ts`.
- [x] 8.5 Open Details at a salary floor that cannot be saved. Check: `profile-review.spec.ts`.
- [x] 8.6 Bring the styles and `docs/DESIGN.md` in line: fields of a draft, room for the buttons of a skill, the soft edge of the sidebar, text sizes and bold.
- [x] 8.7 Run every check of 7.3 again, and record the results here. Result, 2026-12-30: lint and types pass, 172 unit tests and 51 browser tests pass, and the change is valid.

## 9. Earlier versions

- [x] 9.1 Fold the earlier versions away in `src/app/profile/page.tsx`. Check: `profile-history.spec.ts` for "Profile history", with one and with two versions.
- [x] 9.2 Run every check of 7.3 again, and record the results here. Result, 2026-12-30: lint and types pass, 172 unit tests and 51 browser tests pass, and the change is valid.

## Workflow follow-up

- Archive `m1-foundation` first (D1), then compare the modified requirements of `candidate-profile` with the archived ones, then archive this change.
