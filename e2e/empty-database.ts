import { rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";
import { openDb } from "../src/core/db/client.ts";
import { migrateDb } from "../src/core/db/migrate.ts";
import * as schema from "../src/core/db/schema.ts";

/** Empties the temporary database and uploads. The running server keeps the file open, so the file stays. */
export function emptyDatabase() {
  const dataDir = process.env.QUARRY_DATA_DIR!;
  const db = openDb(dataDir);
  migrateDb(db);
  db.transaction((tx) => {
    for (const table of [schema.jobs, schema.profileDraftFiles, schema.profileDraft, schema.profileVersionFiles, schema.profileVersions, schema.cvFiles])
      tx.delete(table).run();
  });
  db.$client.close();
  rmSync(join(dataDir, "uploads"), { recursive: true, force: true });
}

/** Call once at the top of each test file. */
export function startFromEmptyDatabase() {
  test.beforeAll(emptyDatabase);
}
