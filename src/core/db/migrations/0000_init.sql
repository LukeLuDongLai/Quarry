CREATE TABLE `cv_files` (
	`sha256` text PRIMARY KEY NOT NULL,
	`original_name` text NOT NULL,
	`stored_path` text NOT NULL,
	`text` text NOT NULL,
	`uploaded_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `jobs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`company` text NOT NULL,
	`title` text NOT NULL,
	`location` text NOT NULL,
	`work_mode` text NOT NULL,
	`url` text,
	`jd_text` text NOT NULL,
	`source` text NOT NULL,
	`added_on` text NOT NULL,
	`profile_version` integer,
	`fingerprint` text NOT NULL,
	FOREIGN KEY (`profile_version`) REFERENCES `profile_versions`(`number`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "jobs_work_mode" CHECK("jobs"."work_mode" in ('on-site', 'hybrid', 'remote', 'not-stated'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `jobs_fingerprint_unique` ON `jobs` (`fingerprint`);--> statement-breakpoint
CREATE TABLE `profile_draft` (
	`id` integer PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`base_version` integer,
	`data` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`base_version`) REFERENCES `profile_versions`(`number`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "profile_draft_single" CHECK("profile_draft"."id" = 1),
	CONSTRAINT "profile_draft_kind" CHECK("profile_draft"."kind" in ('upload', 'edit'))
);
--> statement-breakpoint
CREATE TABLE `profile_draft_files` (
	`sha256` text PRIMARY KEY NOT NULL,
	FOREIGN KEY (`sha256`) REFERENCES `cv_files`(`sha256`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `profile_version_files` (
	`number` integer NOT NULL,
	`sha256` text NOT NULL,
	PRIMARY KEY(`number`, `sha256`),
	FOREIGN KEY (`number`) REFERENCES `profile_versions`(`number`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`sha256`) REFERENCES `cv_files`(`sha256`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `profile_versions` (
	`number` integer PRIMARY KEY NOT NULL,
	`confirmed_at` text NOT NULL,
	`data` text NOT NULL
);
