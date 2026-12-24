---
status: accepted
---

# SQLite with Drizzle ORM

All structured data, including the application tracker, lives in one local SQLite file in `data/`, accessed through Drizzle ORM. The Drizzle schema is the single source of the database structure, and changes go through generated migrations. One file needs no server, is backed up by copying `data/`, never leaves the Mac, and Drizzle gives a typed schema. Source: [PRD, Architecture and tech stack](../PRD.md#architecture-and-tech-stack) and the privacy and backup requirements in the PRD.

## Considered Options

The PRD records only the chosen option; the alternatives are listed so the choice can be revisited.

- **SQLite with Drizzle (chosen).** No server to run, one folder to back up, typed queries, and SQLite handles locking between the web app and the daily pipeline.
- **Markdown files as the source of truth, with SQLite only as a derived index (the career-ops approach).** Files are readable and editable anywhere and suit an agent that edits them directly. In Quarry, though, the web app and the pipeline write at the same time, and the pipeline board needs queries and allowed status values; with files, locking, merging and reconciling would be written by hand, as career-ops does with its tracker scripts.
- **Local PostgreSQL.** Richer types and concurrency, but a server process to install, run and back up for one user.
- **JSON files in `data/`.** No dependencies, but no queries, no constraints and hand-written consistency checks.

## Consequences

- The web app and the daily pipeline open the same file in WAL mode with a busy timeout. Only one write runs at a time, so no transaction is held open across a Claude call or a network request: fetch the result first, then write it in a short transaction.
- Backup is a copy of the whole `data/` folder, taken while the web app and the daily pipeline are stopped. Copying the database file while either is running can miss recent writes or produce an inconsistent copy.
- Revisit when: the daily pipeline and the web app contend for writes, or the data needs to be shared beyond this Mac.
