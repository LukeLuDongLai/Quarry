---
status: accepted
---

# Profile versions stored as JSON snapshots

Each confirmed profile version is one database row. The row holds the version number, the confirmation date, and the whole profile as one JSON document in the shape of the Zod profile schema, and it links to the CV files the version came from. The single draft is stored the same way. Every item in the profile, such as a project, a highlight or a skill, has an ID that stays the same from one version to the next.

Why this design:
- The Zod schema stays the only definition of the profile's shape. The Drizzle schema only declares the JSON column.
- A version is never changed, so the code only inserts version rows and never updates them.
- Every feature that reads the profile (scoring, document generation, interview prep, skill gaps) reads all of it.
- A profile is about 20 KB, which is small to store in full for each version.

Source: the M1 [candidate-profile spec](../../openspec/changes/m1-foundation/specs/candidate-profile/spec.md) and the [PRD](../PRD.md#mvp-functional-requirements).

RAID: none.

## Considered Options

- **JSON snapshot per version (chosen).** One shape definition, versions that are only inserted, and the least code. The database does not check fields inside the JSON; Zod checks them when they are written. A query inside the profile needs SQLite's JSON functions or code.
- **Normalised tables, one row per item.** The database enforces each field, SQL can query skills or projects directly, and a generated CV line could reference an item row by foreign key. But the profile's shape would be defined twice, in Zod and in Drizzle. Each new version copies every row or tracks validity ranges, every shape change needs a migration, and there are seven or eight tables, with nested highlights.
- **JSON snapshot plus extracted tables for queries.** Fast queries where they are needed, but the same data is stored twice and has to stay in step. No MVP feature queries inside the profile.

## Consequences

- Each snapshot records the profile schema version it was written with. Added fields are optional or have a default, so old snapshots stay valid. A removed field needs no migration: the app ignores it on read, and the stored JSON keeps it. A rename or a change of structure ships with a function that converts old snapshots to the new shape. The function must accept every old snapshot: what it cannot convert, it keeps as text in an optional field of the new schema, so no content is lost and a version still counts as unchanged. A migration runs first on a copy of `data/` and then, after a backup, on the real data, in one transaction validated against the new schema. If it fails, the fix goes into the function or the schema, never into the stored snapshots.
- The diff between a draft and the current version is computed in code. Item IDs tell a changed item apart from an item that was removed and a new one added.
- Other records point to a profile by version number, and to an item inside it by version number and item ID. This covers jobs (M1), cached scores (M2) and the lines of generated documents (M4). No foreign key reaches inside a snapshot.
- Uploaded CV files are kept in their own table, keyed by content hash. Versions link to them, which also covers the "Same CV uploaded again" rule.
- Resetting all data deletes every row and every file the app saved in `data/`, whatever the storage shape.
- Revisit when: a feature needs to query inside profiles across versions or jobs in SQL, or a snapshot grows much larger than a few hundred KB.
