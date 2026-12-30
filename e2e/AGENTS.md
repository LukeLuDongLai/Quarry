# e2e

The Playwright tests: they build the app and run it on port 3100 with the fake engine and a temporary data folder.

- `global-setup.ts`: fails the run when a test started Claude or changed `data/`, and deletes the temporary folder.
- `empty-database.ts`: empties the database and the uploads. `helpers.ts`: upload, confirm and discard steps, and opening a section of the profile or the draft.
- `bin/claude`: stands in for Claude Code and makes the run fail when anything starts it.

Rules:
- Only `playwright.config.ts` sets the data folder. Never take it from the shell: the tests empty it and delete it.
- Start each test file with `startFromEmptyDatabase()`. The files run one at a time against one server.
- The fake engine picks its answer from the uploaded file's name (`src/core/ai/fake.ts`).
- Add a new table to `empty-database.ts` as well as to the reset.

Commands: `npm run lint`, `npm run typecheck`, `npm run test:e2e`.
