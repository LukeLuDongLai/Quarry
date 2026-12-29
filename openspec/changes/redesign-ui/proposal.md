# Proposal

## Why

The M1 pages stack everything in one long column: a confirmed profile or a draft is several screens long, and checking an item against the CV means reading a quoted line under every field. M2 adds filters, scores and a longer job list, so the layout and its building blocks are settled first. The layout was chosen in a prototype (branch `prototype/ui-layout`, commit `d6afe47`), and its lasting rules are in [docs/DESIGN.md](../../../docs/DESIGN.md).

## What Changes

- Every page fills the window: a sidebar, a main area and, when needed, a pane on the right, each scrolling on its own.
- The Profile page shows one section at a time, chosen in the sidebar.
- A CV pane shows the text of my CV files. Choosing an item switches to its file, scrolls to its passage and marks it. The pane can be opened and closed.
- The draft is reviewed in folding sections beside the CV pane. A closed section says how many of its passages were not found.
- In a draft, the source of an item shows when I choose the item, no longer under every item. A passage that was not found stays marked at all times.
- The sidebar shows the current version, and the earlier ones on request.
- The Jobs page is a table. A job and the form to add one open in the pane.
- The upload, the waiting draft, the confirmation and Settings get the same look.
- One new look for all pages: white cards, Avenir Next, a serif for quoted text, one accent color, and the pane sliding in as the only motion.

## Capabilities

### New Capabilities

- `page-layout`: how every page uses the window: areas that scroll on their own, the pane, keyboard use, reduced motion and narrow windows.

### Modified Capabilities

- `candidate-profile`: a draft shows an item's source when the item is chosen; the earlier versions are folded away at first; new requirements for the sections, the CV pane, folding and items without text.
- `job-records`: new requirements for opening a job and for adding one in the pane. The stored data and the rules for adding a job stay the same.

## Out of scope

- New data or rules: no change to the database, the extraction, the prompt, versions, the job fingerprint or the reset.
- Filters, scores, sorting and search on the Jobs page (M2).
- Showing the original PDF or DOCX. The pane shows the text the app extracted, which is the text Claude read.
- Opening the contents of an earlier version.
- A dark theme, and a layout made for phones. The app runs only on my Mac.

## Dependencies

- RAID: A4, A9, D1.
- ADR: 0001, 0004.

## Impact

- Code: `src/app/` (all pages, `layout.tsx` and `globals.css`), and in `src/core/profile/` one function that locates a passage and one that reads the stored CV texts.
- Tests: the Playwright tests that read sources, the job list or the profile sections change with the pages.
- No new dependency and no migration.

## Decisions

- 2026-12-29: Layout B (sidebar index) for every page, with a CV pane on the Profile page that I can open and close (candidate-profile, "CV pane").
- 2026-12-29: A draft is reviewed in folding sections beside the CV (candidate-profile, "Fold the sections of a draft").
- 2026-12-29: Choosing an item switches to its CV file by itself (candidate-profile, "Go to the passage of an item").
- 2026-12-29: In a draft, the source of an item may show only when I choose the item (candidate-profile, "Extract a draft profile with sources").
- 2026-12-29: Avenir Next, larger text, and white cards on a ground between white and the sidebar color. The pane sliding in is the only motion (page-layout, "Only the pane moves"; docs/DESIGN.md).
- 2026-12-29: On the Profile page, a highlight from the same file as its heading may leave the file out (candidate-profile, "CV pane").
- 2026-12-30: The areas stack in a window narrower than 1024 pixels, instead of 820 (page-layout, "Narrow windows").
- 2026-12-30: Where the areas stack, choosing a job or an item of the Profile page goes to the pane, and closing the pane goes back to it (page-layout, "Narrow windows").
- 2026-12-30: The job table may leave out columns it has no room for; the pane shows them (job-records, "Open a job").
- 2026-12-30: The earlier versions are folded away at first (candidate-profile, "Profile history").

## Approval

Approved on 2026-12-29. Approved again on 2026-12-29 with one addition: a highlight does not repeat the file of its heading. Approved again on 2026-12-30 with one change: the areas stack in a window narrower than 1024 pixels. Approved again on 2026-12-30 with two additions from the code review: in such a window the page goes to the pane and back, and the job table may leave out more columns. Approved again on 2026-12-30 with one change: the earlier versions are folded away at first.
