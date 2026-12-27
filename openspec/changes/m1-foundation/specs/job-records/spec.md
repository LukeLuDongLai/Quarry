# Spec Delta

## Purpose

Stores the jobs I consider, each with a dedup fingerprint, so later features can score and track them. In M1, jobs are entered by hand.

## ADDED Requirements

### Requirement: Add a job by hand
The Jobs page SHALL let me add a job with company, title, location, work mode (on-site, hybrid, remote or not stated), an optional URL and the JD text, and SHALL list the jobs I have added.

#### Scenario: Adding a job
- **WHEN** I fill in company, title, location, work mode and JD text, leave the URL empty, and save
- **THEN** the job appears in the list on the Jobs page

### Requirement: Manual entry calls nothing
Adding a job SHALL make no AI call and SHALL fetch nothing from the URL.

#### Scenario: Adding a job with a URL
- **WHEN** I add a job with a URL
- **THEN** the app stores the URL as entered, without opening it or calling Claude

### Requirement: Job record details
Every job SHALL record its source, the date I added it, and the profile version that was current when I added it, or none if no profile is confirmed yet. Jobs entered by hand have the source "manual".

#### Scenario: Recording details
- **WHEN** version 2 is the current profile and I add a job
- **THEN** the job is stored with source "manual", today's date and profile version 2

#### Scenario: No profile yet
- **WHEN** no profile version is confirmed and I add a job
- **THEN** the job is stored with source "manual", today's date and no profile version

### Requirement: Dedup fingerprint
Every job SHALL get a fingerprint from its company, title and location, each lowercased, with punctuation treated as a space and extra spaces removed. "+" and "#" are kept, so "C++", "C#" and "C" stay different. Seniority and level words in the title, such as Junior, Senior, I, II and III, MUST be kept. Adding a job whose fingerprint already exists MUST create nothing and show the existing job.

#### Scenario: Adding the same job twice
- **WHEN** I add a job with the same company, title and location as a stored job, differing only in case, punctuation or spacing
- **THEN** no new job is created and the app shows the existing job

#### Scenario: Different levels are different jobs
- **WHEN** I add "Software Engineer I" and "Software Engineer II" at the same company and location
- **THEN** the app stores two jobs
