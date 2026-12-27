import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { afterEach, expect, test } from "vitest";
import { openDb } from "./client.ts";

const root = mkdtempSync(join(tmpdir(), "quarry-db-"));
afterEach(() => rmSync(root, { recursive: true, force: true }));

test("opens a database file in WAL mode with a busy timeout and foreign keys", () => {
  const dataDir = join(root, "new-folder");
  const db = openDb(dataDir);
  expect(existsSync(join(dataDir, "quarry.db"))).toBe(true);
  expect(db.get(sql`pragma journal_mode`)).toEqual({ journal_mode: "wal" });
  expect(db.get(sql`pragma busy_timeout`)).toEqual({ timeout: 5000 });
  expect(db.get(sql`pragma foreign_keys`)).toEqual({ foreign_keys: 1 });
  db.$client.close();
});
