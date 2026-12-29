# src/app

The Next.js routes, with their server actions.

- `profile/`: upload, review (`?step=review`), changes and confirmation (`?step=confirm`), current version and history.
- `jobs/`: the form and the list. `settings/`: the reset.
- `action-button.tsx`: a button for one server action that shows why it was refused.
- `globals.css`: the design variables, then the styles.

Rules:
- Read `docs/DESIGN.md` before changing how a page looks or is laid out. Colors, sizes, fonts, radii and shadows come from the variables in `globals.css`; never write a value anywhere else.
- Server actions only check input, call `src/core/` and revalidate the page. Business logic belongs in `src/core/` (ADR 0001).
- Keep the start scripts bound to `127.0.0.1`. There is no login, so the binding is the only access control.
- Call `await connection()` before reading the database in a page; otherwise the build runs the query.
- React resets a form after `<form action>`, also a controlled `<select>`. A form that must keep its values submits through `onSubmit`.
- Client components import only types from `src/core/`, except `profile/schemas.ts`.
- Read the matching guide in `node_modules/next/dist/docs/` before using a Next.js API; the installed version can differ from what you know.

Tests: Playwright in `e2e/`; read its `AGENTS.md` first.

Commands: `npm run lint`, `npm run typecheck`, `npm run test:e2e`.
