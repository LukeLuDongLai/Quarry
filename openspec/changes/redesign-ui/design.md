# Design

## Context

See proposal.md for the motivation. What shapes the approach:

- Pages are server components that read through `src/core/`. Client components import only types from `src/core/`, except `profile/schemas.ts` (`src/app/AGENTS.md`).
- `cv_files.text` already holds the extracted text of every CV, so the CV pane needs no new data.
- `passageFound` normalises dashes, quotes, bullets and spaces before it compares. The prototype searched the raw text, so it could fail to mark a passage that the app counts as found.
- The review form relies on the browser's `required` check, which skips fields that are not on the page, such as those in a closed section.
- The prototype (`prototype/ui-layout`, commit `d6afe47`) is the reference for the look. Its code is thrown away: it has no saving, no moving of skills, no level list and no upload or confirm page.
- The rules for the look are in [docs/DESIGN.md](../../../docs/DESIGN.md) and its values in `src/app/globals.css`.

## Goals / Non-Goals

**Goals:**
- Small shared pieces (sidebar, page frame, pane) that M2 can reuse for filters and scores.
- One definition of where a passage is, so that "found" and the mark cannot disagree.
- Every page works after each task group, so the work can stop between groups.

**Non-Goals:**
- A component library, CSS modules or a CSS framework.
- Sections, the open job or the chosen item in the URL. They are view state; a reload starts at the first section.

## Decisions

### 1. Page frame

`layout.tsx` keeps only `<html>` and `<body>`. Each page renders `<Sidebar current="profile">` and a `<main>`, because the Profile page puts its sections and versions inside the sidebar and that content depends on the page's own state. New shared files in `src/app/`:

- `sidebar.tsx`: the brand, the links with `aria-current`, and a slot for what the page adds.
- `page-main.tsx`: the header (title and actions) and the scroll area. The scroll area can be reached with Tab, so the keyboard can scroll it.
- `pane.tsx`: the `<aside>` with a header, a close button and a scroll area. It slides in with a CSS animation, inside `prefers-reduced-motion: no-preference`. A pane that is open when the page loads does not slide. Its content starts at the top for every other subject. Closing it moves the focus to the item it showed, or to the button that opens it.

Under 1024 pixels the areas stack: beside a pane, the main area would be too narrow for its buttons and tables. The pane is then below the list, so choosing a job or an item of the Profile page also goes to the pane.

Alternative: the sidebar in `layout.tsx` with the sections in a parallel route. Rejected: more machinery for the same result.

### 2. Locating a passage

`sources.ts` gets `locatePassage(passage, text): { start: number; end: number } | undefined`. It turns the normalised passage into a pattern in which a space matches any run of spaces, line breaks and bullets, a hyphen matches every dash, and a quote matches its curly forms, and runs it on the original text. `passageFound` becomes `locatePassage(...) !== undefined`, so the existing tests for found and not found cover both.

`versions.ts` gets `cvTexts(app, files)`, which returns each file with its text. The page computes the ranges on the server and passes them to the client by item id, and by item id plus `:level` for a language level.

Alternative: search in the browser. Rejected: client components may not import from `src/core/`, and a second search would be a second definition of "found".

### 3. CV pane

`profile/cv-pane.tsx` gets the files with their text, the ranges and the chosen source. The file shown is the one picked by hand since the last choice, else the chosen item's file, else the first file. After a choice it scrolls the `<mark>` to the middle of the pane, and never scrolls the page, which could move the field I am in out of view. For an item entered by me, or a passage not found, it says so above the text.

The whole row of an item can be clicked, and it holds a real button ("Show in the CV: ...") for the keyboard. In the review form, moving the focus into a field chooses its item, and the level list chooses the source of the level.

### 4. Profile page with a confirmed version

`profile-view.tsx` becomes a client component that holds the section, the chosen item and whether the pane is open. The section names and their order are in one list, `profile/sections.ts`, which the review form uses too: Experience, Projects, Education, Hard skills, Soft skills, Languages, Publications and awards, Contact details, Details.

- While the pane is closed, sources are in the right margin. A highlight whose passage was found in the same file as its heading shows the file only on the heading; its own text is its passage.
- Skills share one card; every other item has its own.
- The versions are at the bottom of the sidebar, each with its number, date and CV files. Only the current one is shown at first: every edit adds a version, and from the fourth on they no longer fit in a window 860 pixels high. The earlier ones are in a `<details>` element, which needs no code to open and close.

### 5. Review form

`review-form.tsx` keeps its state, `saveDraftAction` and typed `Items` component. It changes as follows:

- One section is open at a time and only that one is rendered. The edits are in the form's state, so closing a section loses nothing.
- Fields look like text until the pointer or the focus is on them. They keep their labels as accessible names. One-line fields are text areas that ignore Enter, so long titles wrap.
- Skills are in a row. The chosen skill shows "Move to soft skills" (or hard) and "Delete", on a line kept free below the row.
- "Passage not found in CV" stays in words on its item at all times. Every other source shows in the pane for the chosen item, or under the item while the pane is closed.
- Before saving, the form looks for the first item whose first field is empty. If there is one, it opens that section, moves the focus there and sends nothing. This replaces the browser's `required` check. A salary floor that cannot be saved is handled the same way.
- "Save draft" and "Save and see the changes" are in the page header, so they stay in view.

A changed item keeps showing its old passage until the draft is saved, as today: only the server decides sources.

### 6. Upload, waiting draft, confirm and Settings

The prototype does not cover the first three. They use the same frame, without a pane:

```text
Upload (no version, no draft)       Waiting draft (above the version, if any)
+---------+----------------------+  +---------+-----------------------------+
| Quarry  | Profile              |  | Quarry  | Profile                     |
| Profile | +------------------+ |  | Profile | +-------------------------+ |
| Jobs    | | CV files         | |  | Jobs    | | A draft is waiting for  | |
| Settings| | [Choose files]   | |  | Settings| | your review.            | |
|         | | cv.pdf    Remove | |  |         | | [Continue] [Discard]    | |
|         | | [Upload and      | |  |         | +-------------------------+ |
|         | |  extract]        | |  |         | (section of the version)    |
+---------+----------------------+  +---------+-----------------------------+

Confirm the draft
+---------+-----------------------------------------------------------------+
| Quarry  | Confirm the draft         [Back to the draft] [Confirm as v. 2] |
| Profile | +-------------------------------------------------------------+ |
| Jobs    | | Experience changed: Backend Intern                          | |
| Settings| |   dates    Jul 2023 - Sep 2023  ->  Summer 2023             | |
|         | +-------------------------------------------------------------+ |
|         | | Soft skill added: Mentoring                                 | |
+---------+-----------------------------------------------------------------+
```

- The progress and any error of an upload show in the card, under the button.
- The confirm page lists the changes in one card, one row per change, in the order `diffProfiles` returns.
- While a draft waits, the header has no "Edit the profile". Settings holds the reset in one card; its dialog stays as it is.

### 7. Jobs page

`page.tsx` reads the jobs, and a client component `jobs-view.tsx` holds what the pane shows: nothing, the form or a job. `job-form.tsx` keeps its action. Its entered values move up into `jobs-view.tsx`, so they survive while a job is open. After a job is added, the values are cleared and the pane shows the job that `addJobAction` returns. A duplicate keeps today's message, and the form stays open.

The table drops columns before it breaks words: beside the pane the location and the date, at up to 1200 pixels also the work mode, and under 640 pixels the location and the date. Only the title and the company may break a very long word.

### 8. Styles

`globals.css` keeps the variables, and every old rule below them is replaced. Classes are named after the piece they style (`sidebar`, `card`, `pane`, `item`). A value that is missing from the variables is added there first. The file is written fresh, with the prototype as reference: the prototype's CSS overrides itself in many places.

### 9. Testing

- Vitest: `locatePassage` returns the exact range for every existing "found" case, and nothing for every "not found" case. `cvTexts` returns the text of a version's and a draft's files.
- Playwright: `e2e/layout.spec.ts` is new and covers `page-layout`. The existing files change with their page and keep checking the same behaviour through roles and labels, not through class names.
- By hand: the look against docs/DESIGN.md, and A9 in my own browser with my own CV.

## Risks / Trade-offs

- [The browser tests change together with the pages, so a lost behaviour could go unnoticed] → Each group changes only the steps that reach a value (open a section, choose an item). An M1 scenario is never dropped, and each group's review compares the changed tests with the M1 specs.
- [A9: without `field-sizing`, fields do not grow] → `rows` gives a usable height, and the field scrolls. The manual check settles it.
- [D1: M1 can still change in review] → `redesign-ui` is archived after `m1-foundation`. Before that, its modified requirement is compared with the archived one.
- [The extracted text loses the look of the CV, such as columns] → Accepted: it is the text Claude read, so it is the right thing to check against.
- [The Profile page now sends the full CV text to the browser] → It is served only on this Mac (ADR 0001) and is never part of the build.

## Migration Plan

No data changes. The branch `feat/ui-design` is based on `feat/m1-foundation`, so its pull request targets that branch until M1 is merged. Going back means reverting the pull request.
