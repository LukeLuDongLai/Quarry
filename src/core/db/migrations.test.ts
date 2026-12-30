import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { openDb, type Db } from "./client.ts";
import { migrateDb } from "./migrate.ts";

let dataDir: string;
let db: Db;
const run = (statement: string) => db.$client.prepare(statement).run();

beforeEach(() => {
  dataDir = mkdtempSync(join(tmpdir(), "quarry-db-"));
  db = openDb(dataDir);
  migrateDb(db);
});
afterEach(() => {
  db.$client.close();
  rmSync(dataDir, { recursive: true });
});

const addFile = () => run("insert into cv_files values ('sha-1', 'CV.pdf', 'uploads/sha-1.pdf', 'text', '2026-12-27')");
const addVersion = (number: number) => run(`insert into profile_versions values (${number}, '2026-12-27', '{}')`);
const addJob = (id: number, fingerprint: string, workMode = "remote", version: number | null = null) =>
  run(`insert into jobs (id, company, title, location, work_mode, jd_text, source, added_on, profile_version, fingerprint)
    values (${id}, 'Acme', 'Engineer', 'Barcelona', '${workMode}', 'JD', 'manual', '2026-12-27', ${version}, '${fingerprint}')`);

test("migrating twice keeps the six tables and their data", () => {
  addFile();
  migrateDb(db);
  const tables = db.$client
    .prepare("select name from sqlite_master where type = 'table' and name not like '\\_\\_%' escape '\\' and name not like 'sqlite%' order by name")
    .pluck().all();
  expect(tables).toEqual(["cv_files", "jobs", "profile_draft", "profile_draft_files", "profile_version_files", "profile_versions"]);
  expect(db.$client.prepare("select count(*) from cv_files").pluck().get()).toBe(1);
});

test("a second draft cannot exist", () => {
  const draft = (id: number) => run(`insert into profile_draft values (${id}, 'upload', null, '{}', '2026-12-27')`);
  draft(1);
  expect(() => draft(1)).toThrow(/UNIQUE/);
  expect(() => draft(2)).toThrow(/CHECK/);
});

test("a job fingerprint is unique and its work mode is a known one", () => {
  addJob(1, "a");
  expect(() => addJob(2, "a")).toThrow(/UNIQUE/);
  expect(() => addJob(3, "b", "sometimes")).toThrow(/CHECK/);
});

test("a version number is unique, and a job can only name an existing version", () => {
  addVersion(1);
  expect(() => addVersion(1)).toThrow(/UNIQUE/);
  addJob(1, "a", "remote", 1);
  expect(() => addJob(2, "b", "remote", 7)).toThrow(/FOREIGN KEY/);
});

test("drafts and versions can only link to stored files", () => {
  addFile();
  addVersion(1);
  run("insert into profile_draft_files values ('sha-1')");
  run("insert into profile_version_files values (1, 'sha-1')");
  expect(() => run("insert into profile_draft_files values ('unknown')")).toThrow(/FOREIGN KEY/);
  expect(() => run("insert into profile_version_files values (1, 'unknown')")).toThrow(/FOREIGN KEY/);
  expect(() => run("delete from cv_files")).toThrow(/FOREIGN KEY/);
});
