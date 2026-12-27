import { sql } from "drizzle-orm";
import { check, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { Profile } from "../profile/schemas.ts";

export const WORK_MODES = ["on-site", "hybrid", "remote", "not-stated"] as const;

export const cvFiles = sqliteTable("cv_files", {
  sha256: text("sha256").primaryKey(),
  originalName: text("original_name").notNull(),
  /** Relative to the data folder. */
  storedPath: text("stored_path").notNull(),
  text: text("text").notNull(),
  uploadedAt: text("uploaded_at").notNull(),
});

export const profileVersions = sqliteTable("profile_versions", {
  number: integer("number").primaryKey(),
  confirmedAt: text("confirmed_at").notNull(),
  data: text("data", { mode: "json" }).$type<Profile>().notNull(),
});

export const profileVersionFiles = sqliteTable(
  "profile_version_files",
  {
    number: integer("number").notNull().references(() => profileVersions.number),
    sha256: text("sha256").notNull().references(() => cvFiles.sha256),
  },
  (table) => [primaryKey({ columns: [table.number, table.sha256] })],
);

/** The id is always 1, so a second draft cannot exist. */
export const profileDraft = sqliteTable(
  "profile_draft",
  {
    id: integer("id").primaryKey(),
    kind: text("kind", { enum: ["upload", "edit"] }).notNull(),
    baseVersion: integer("base_version").references(() => profileVersions.number),
    data: text("data", { mode: "json" }).$type<Profile>().notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    check("profile_draft_single", sql`${table.id} = 1`),
    check("profile_draft_kind", sql`${table.kind} in ('upload', 'edit')`),
  ],
);

export const profileDraftFiles = sqliteTable("profile_draft_files", {
  sha256: text("sha256").primaryKey().references(() => cvFiles.sha256),
});

export const jobs = sqliteTable(
  "jobs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    company: text("company").notNull(),
    title: text("title").notNull(),
    location: text("location").notNull(),
    workMode: text("work_mode", { enum: WORK_MODES }).notNull(),
    url: text("url"),
    jdText: text("jd_text").notNull(),
    source: text("source").notNull(),
    /** Local date, YYYY-MM-DD. */
    addedOn: text("added_on").notNull(),
    profileVersion: integer("profile_version").references(() => profileVersions.number),
    fingerprint: text("fingerprint").notNull().unique(),
  },
  (table) => [check("jobs_work_mode", sql`${table.workMode} in ('on-site', 'hybrid', 'remote', 'not-stated')`)],
);
