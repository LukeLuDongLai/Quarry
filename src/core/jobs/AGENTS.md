# src/core/jobs

- `fingerprint.ts`: the dedup key from company, title and location. Changing it makes stored fingerprints wrong, so a change needs a migration of the stored ones.
- `records.ts`: adds and lists jobs. Entering a job never calls Claude and never opens its URL.

Commands: `npm run lint`, `npm run typecheck`, `npx vitest run src/core/jobs`.
