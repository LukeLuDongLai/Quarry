---
status: proposed
---

# SQLite with Drizzle ORM

All structured data lives in one local SQLite file in `data/`, accessed through Drizzle ORM. The Drizzle schema is the single source of the database structure, and changes go through generated migrations. One file is easy to back up and never leaves the Mac, and Drizzle gives a typed schema. Source: [PRD, Architecture and tech stack](../PRD.md#architecture-and-tech-stack) and the privacy and backup requirements in the PRD.

## Considered Options

The PRD records only the chosen option; the alternatives are listed so the choice can be revisited.

- **SQLite with Drizzle (chosen).** No server to run, one file to back up, typed queries.
- **Local PostgreSQL.** Richer types and concurrency, but a server process to install, run and back up for one user.
- **JSON files in `data/`.** No dependencies, but no queries, no constraints and hand-written consistency checks.

## Consequences

- The web app and the daily pipeline share one file; writes must stay short so they do not block each other.
- Revisit when: the daily pipeline and the web app contend for writes, or the data needs to be shared beyond this Mac.
