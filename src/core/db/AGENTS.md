# src/core/db

The SQLite database in `data/quarry.db`, through Drizzle (ADR 0002).

- `schema.ts`: the single source of the database structure. Change it, then run `npm run db:generate`. Never edit `migrations/` or the database by hand.
- `client.ts`: opens the database in WAL mode with a busy timeout and foreign keys. `QUARRY_DATA_DIR` replaces `data/`.
- `migrate.ts`: applies the migrations; `npm run db:migrate` runs it.

Rules:
- Never keep a transaction open across a Claude call or a network request.
- Tests use a temporary folder, never `data/`.

Commands: `npm run lint`, `npm run typecheck`, `npx vitest run src/core/db`.
