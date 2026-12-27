import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema.ts";

/** The folder that holds everything the app stores. Tests replace it with a temporary one. */
export function defaultDataDir(): string {
  return resolve(process.env.QUARRY_DATA_DIR || "data");
}

export function databaseFile(dataDir: string): string {
  return join(dataDir, "quarry.db");
}

export function openDb(dataDir: string) {
  mkdirSync(dataDir, { recursive: true });
  const client = new Database(databaseFile(dataDir));
  client.pragma("journal_mode = WAL");
  client.pragma("busy_timeout = 5000");
  client.pragma("foreign_keys = ON");
  return drizzle(client, { schema });
}

export type Db = ReturnType<typeof openDb>;
