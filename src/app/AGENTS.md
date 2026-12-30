# src/app

The Next.js routes, with their server actions.

- `profile/`: upload, review (`?step=review`), changes and confirmation (`?step=confirm`), current version and history.
  - `sections.ts`: the sections of a profile and their order, for the confirmed profile and the draft.
  - `cv-pane.tsx`: the text of the CV files, with the passage of the chosen item marked. The page computes the ranges on the server.
- `jobs/`: the table, with a job or the form in the pane. `settings/`: the reset.
- `sidebar.tsx`, `page-main.tsx`, `pane.tsx`: the three areas every page is built from. A page renders its own sidebar, because Profile adds its sections to it.
- `action-button.tsx`: a button for one server action that shows why it was refused.
- `globals.css`: the design variables, then the styles by area and page.

Rules:
- Read `docs/DESIGN.md` before changing how a page looks or is laid out. Colors, sizes, fonts, radii and shadows come from the variables in `globals.css`; never write a value anywhere else.
- Server actions only check input, call `src/core/` and revalidate the page. Business logic belongs in `src/core/` (ADR 0001).
- Keep the start scripts bound to `127.0.0.1`. There is no login, so the binding is the only access control.
- Call `await connection()` before reading the database in a page; otherwise the build runs the query.
- React resets a form after `<form action>`, also a controlled `<select>`. A form that must keep its values submits through `onSubmit`.
- The review form renders only the open section, so the browser's own field checks miss the others. Add a check for all sections to `firstInvalid`.
- `PageMain` gets `besidePane` while a pane is open. A CSS `:has(+ .pane)` did not apply when the pane was added.
- Where the areas stack, the pane is below the list. Open something in it through `showInPane` (`pane.tsx`), so that the page goes there, but never while I type in a field.
- Client components import only types from `src/core/`, except `profile/schemas.ts`.
- Read the matching guide in `node_modules/next/dist/docs/` before using a Next.js API; the installed version can differ from what you know.

Tests: Playwright in `e2e/`; read its `AGENTS.md` first.

Commands: `npm run lint`, `npm run typecheck`, `npm run test:e2e`.
