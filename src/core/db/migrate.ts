import { join } from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import type { Db } from "./client.ts";

/** Applies the generated migrations that the database does not have yet. */
export function migrateDb(db: Db) {
  migrate(db, { migrationsFolder: join(import.meta.dirname, "migrations") });
}
