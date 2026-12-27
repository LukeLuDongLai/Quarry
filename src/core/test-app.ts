import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { onTestFinished } from "vitest";
import type { AiTask } from "./ai/engine.ts";
import { fakeExtraction } from "./ai/fake-extraction.ts";
import { FakeEngine, fakeByFileName } from "./ai/fake.ts";
import { openDb, type AppData } from "./db/client.ts";
import { migrateDb } from "./db/migrate.ts";
import * as schema from "./db/schema.ts";

/** For tests: an empty, migrated database in a temporary folder. */
export function tempApp(): AppData {
  const dataDir = mkdtempSync(join(tmpdir(), "quarry-test-"));
  const db = openDb(dataDir);
  migrateDb(db);
  onTestFinished(() => {
    db.$client.close();
    rmSync(dataDir, { recursive: true });
  });
  return { db, dataDir };
}

/** The real fake engine, with a count of its calls and an optional pause before each answer. */
export function countingEngine(pause?: Promise<void>) {
  const calls: AiTask<unknown>[] = [];
  const answer = fakeByFileName(fakeExtraction);
  const engine = new FakeEngine({
    "extract-profile": async (task) => {
      calls.push(task);
      await pause;
      return answer(task);
    },
  });
  return { engine, calls };
}

export function fixture(file: string, name = file) {
  return { name, bytes: new Uint8Array(readFileSync(join(import.meta.dirname, "../../test-fixtures", file))) };
}

/** Everything an upload can leave behind. */
export function stored({ db, dataDir }: AppData) {
  const uploads = join(dataDir, "uploads");
  return {
    files: existsSync(uploads) ? readdirSync(uploads) : [],
    rows: [schema.cvFiles, schema.profileDraft, schema.profileDraftFiles].flatMap((table) => db.select().from(table).all()).length,
  };
}
