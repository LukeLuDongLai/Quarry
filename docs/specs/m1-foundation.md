# M1 Foundation specification

- Status: Draft

## Purpose

Every later feature reads my confirmed profile and works on stored jobs. M1 delivers the base they need: a local web app where I upload my CV, check and confirm the profile Claude extracts from it (F0), and enter a job by hand. It also delivers the single path through which all later features call Claude on my Pro plan.

It replaces the PRD's "Profile from CV upload" section and the F0 rows. The rest of the [PRD](../PRD.md) still applies.

## Requirements

1. The web app runs on my Mac and is reachable only from it, with no login.
2. On a Profile page I can upload one or more CVs at once, as PDF or DOCX.
3. Claude extracts a draft profile from the uploaded CVs: contact details and links, education, experience, projects, hard skills, soft skills and languages. Each extracted field shows the CV passage it came from and the file it is in.
4. I review the draft in a form where I can edit, add or delete any field. I can move a skill between hard and soft skills.
5. In the same form I enter what a CV rarely states: target roles, seniority, work authorisation, language levels, salary floor and notes on the career gap.
6. Confirming the draft saves it as a new profile version. Before confirming, I see what changed from the current version: fields added, removed and changed.
7. I can discard a draft. A discarded draft leaves the current version as it was.
8. I can edit the current profile without uploading a CV. This opens a draft based on the current version, which follows the same review and confirmation steps.
9. The Profile page shows the current version, the list of earlier versions with their confirmation dates, and the CV files each version came from.
10. On a Jobs page I can add a job by hand: company, title, location, work mode, URL (optional) and JD text. The page lists the jobs I have added.
11. When an AI call fails, the app shows what happened and offers a retry. A failed call saves nothing.
12. AI calls run through the Claude Code CLI signed in with my Claude Pro plan. No API key is needed.

## Business rules

- Nothing extracted is used before I confirm it. Only the latest confirmed version is the current profile, and later features read only the current profile.
- Each field keeps its source: the CV passage and file it came from, or "entered by me" for a field I added or edited. Editing an extracted field changes its source to "entered by me".
- Uploading the same CV file again, the same content even under another name, creates no draft and no version, and the app says it is already uploaded. A set of files counts as already uploaded only if every file in it is.
- Language levels use the scale none, A2, B1, B2, C1, native. Salary floor is gross euros per year. Work authorisation is free text, starting from "Right to work in Spain, no sponsorship needed".
- Version numbers start at 1 and only increase. Confirmed versions are never changed or deleted.
- Uploaded CV files and the database are stored in `data/`.
- Extraction output is checked against a fixed schema. Output that does not match the schema is rejected; the draft is not created.
- When Claude reports a usage limit, the app says so and asks me to try later. It does not retry by itself.
- Entering a job makes no AI call and fetches nothing from the URL.
- Every job gets a dedup fingerprint from its company, title and location, all lowercased with punctuation and extra spaces removed. Seniority and level words in the title (Junior, Senior, I, II, III and similar) are kept. Adding a job whose fingerprint already exists creates nothing and shows the existing job.
- Every job records its source ("manual" in M1), the date I added it, and the profile version that was current at the time.

## Limitations

- No filters, scoring, discovery, alert emails, CV generation, tracker, interview prep or skill gaps. Jobs added in M1 are scored once M2 exists.
- No fetching of the JD from a pasted URL, and no AI extraction of job fields from pasted text.
- No company or location alias tables; they arrive with filters and discovery.
- No Agent SDK engine and no API-key mode.
- The interface is in English. CV files in Spanish are accepted, and their content is extracted as written.

## Acceptance criteria

- [ ] Opening the app's address from another device on the same network fails; opening it on the Mac works.
- [ ] Uploading a PDF CV and a DOCX CV produces a draft in which every extracted field shows its CV passage and file.
- [ ] Before I confirm a draft, the Profile page still shows the previous version as current, or no profile if none exists.
- [ ] Confirming a draft creates version N+1 and shows the added, removed and changed fields against version N.
- [ ] Uploading a file that is already uploaded, renamed or not, creates no draft and no version.
- [ ] Editing a field changes its source to "entered by me", and the change appears in the next version's diff.
- [ ] Discarding a draft leaves the current version unchanged.
- [ ] With a fake engine that returns output not matching the schema, the upload shows an error, offers a retry and saves no draft.
- [ ] With a fake engine that reports a usage limit, the app shows the usage-limit message and makes no further call.
- [ ] Adding a job by hand stores it with source "manual" and the current profile version. Adding the same company, title and location again shows the existing job instead of a new one.
- [ ] "Software Engineer I" and "Software Engineer II" at the same company and location are stored as two jobs.
- [ ] Repeatable tests make no call to Claude. A separate, opt-in smoke check extracts a profile from a real CV through the Claude Code CLI.
