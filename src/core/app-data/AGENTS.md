# src/core/app-data

`reset.ts` deletes everything the app stored.

- A new table or a new folder in `data/` must be added to the reset.
- Delete only what the app wrote. My own files in `data/`, such as `data/cv/`, stay.

Commands: `npm run lint`, `npm run typecheck`, `npx vitest run src/core/app-data`.
