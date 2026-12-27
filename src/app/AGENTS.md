# src/app

The Next.js routes: `/profile`, `/jobs` and `/settings`, with their server actions.

- Server actions only check input, call `src/core/` and revalidate the page. Business logic belongs in `src/core/` (ADR 0001).
- Keep the start scripts bound to `127.0.0.1`. There is no login, so the binding is the only access control.
- Read the matching guide in `node_modules/next/dist/docs/` before using a Next.js API; the installed version can differ from what you know.
- Playwright tests in `e2e/` cover this area. Test files run one at a time against one server and a temporary `QUARRY_DATA_DIR`.

Commands: `npm run lint`, `npm run typecheck`, `npm run test:e2e`.
