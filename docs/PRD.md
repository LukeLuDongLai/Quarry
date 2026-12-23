# “Quarry” - Barcelona job search platform requirements

Dec 15, 2026&#32;(decisions from the 16 Dec 2026 review applied)

## Overview and goals

A single-user web app, running on my own laptop, that finds software engineering jobs in Barcelona every day, scores them against my profile, tailors my application materials, tracks applications, and turns recurring skill gaps into a learning plan.

Goals for the MVP:

- Spend my time only on roles worth applying to: every new Barcelona posting is collected, deduplicated and pre-scored without my involvement.
- Produce a tailored CV (HTML to PDF) and cover letter in English or Spanish for a chosen job in one session, with hard skills taken only from my profile.
- See every application and its stage in one pipeline view.
- Prepare for each interview with company research, likely questions and mock practice.
- Know which skills the market keeps asking for that I lack, and get a prioritised learning plan from that.

Out of scope for the MVP: multiple users, automatic form submission or sending messages on my behalf, hosting in the cloud, access from any other device, non-Barcelona locations, and CVs in languages other than English and Spanish (no Catalan). The platform prepares; I always press Submit.

Each milestone is delivered as one OpenSpec change in `openspec/changes/`. Once a change is archived, its requirements live in `openspec/specs/` and replace the PRD sections it covers.

## Candidate profile and job filters

The profile comes from an uploaded CV, and filters are user settings; nothing about the candidate or the search is hard-coded.

Profile from CV upload: specified in the [M1 Foundation change](../openspec/changes/m1-foundation/specs/candidate-profile/spec.md).

I have the right to work in Spain without sponsorship, so the filters have no visa rule; work authorisation is a profile field used in cover letters.

Filters are editable settings on a Filters page. Every rule combines preset options with free input, and runs in one of three modes: hard (hide the job), soft (lower the score) or off.

| Rule | Control | Preset options | Custom input |
| --- | --- | --- | --- |
| Location | Tag input with suggestions, plus work-mode checkboxes (on-site, hybrid, remote) | Barcelona, Barcelona area, Remote Spain | Any city or region, for example Madrid |
| Seniority | Level checkboxes plus a number field | Intern, Graduate, Junior, Mid, Senior | Maximum years of experience required |
| Language | One row per language with a maximum accepted level | Spanish, Catalan | Any language; levels none, A2, B1, B2, C1, native |
| Role family | Tag input | Backend, Full-stack, Frontend, Platform, AI application, QA, Support, DevOps, Data | Any keyword, for example "Solutions engineer" |
| Keywords and companies | Three lists | None | Must-include words, must-exclude words, blocked companies |

Starting values for the MVP, based on my current search:

| Rule | Keep | Drop |
| --- | --- | --- |
| Location | Barcelona, Barcelona area, hybrid in Barcelona, remote-Spain with a Barcelona office | Other cities, on-site elsewhere |
| Seniority | Intern, graduate, junior, entry-level, mid with 0-3 years asked | Senior, staff, lead, principal, 4+ years required |
| Language | English working language; Spanish basic or "nice to have" | Spanish native/C1+ required, Catalan required |
| Role family | Software, backend, full-stack, platform, AI application engineer | Sales, support, QA-only, embedded/hardware |

Filter behaviour:

- Hard filters run in code before any AI call, so changing them costs no Claude usage; they re-apply to stored jobs instantly.
- Soft rules lower the fit score instead of hiding the job, so borderline jobs stay visible.
- Filter sets can be saved as presets (for example "Barcelona junior backend"); the daily run uses the active preset.
- Locations match through an alias table ("BCN", "Barcelona, Catalonia, Spain" and "Sant Cugat" all count as Barcelona area); I can add aliases from the Filters page.
- Role families and seniority match on keywords in the job title. Every preset keyword list is bilingual, English and Spanish (for example "Desarrollador/a backend", "Programador/a", "Ingeniero/a de software", "Becario/a" and "Prácticas" for intern), editable on the Filters page, and matched ignoring case and accents. The source setup playbook recommends the same terms for alerts.
- Language requirements are detected with English, Spanish and Catalan keywords (for example "castellano nativo", "nivel alto de catalán"). A job whose location, role or language requirement cannot be matched is marked "unsure" and passed to scoring instead of being dropped; F3 extracts the language requirements, and the language rule is applied again after scoring.
- Search scope is a separate setting from filters: it decides which companies, alert emails and sources are fetched. Adding Madrid to a filter only shows Madrid jobs that the current sources already return.
- Scoring treats projects, capstone and bootcamp work as real evidence, never invents experience, and flags gaps to address honestly.

## MVP functional requirements

Eight features make up the MVP; F1 to F3 run daily on a schedule, F0 and F4 to F7 run when I trigger them from the web app.

| ID | Feature | Trigger | Output | AI use |
| --- | --- | --- | --- | --- |
| F0 | Profile from CV | CV upload on the Profile page | Specified in the [M1 Foundation change](../openspec/changes/m1-foundation/specs/candidate-profile/spec.md) | One extraction call per upload |
| F1 | Job discovery and dedup | Daily, 10:00 local (catch-up on wake) | New postings in the jobs table, duplicates merged, closed and stale postings marked | None |
| F2 | Configurable filters | After F1, and when filter settings change | Jobs matching the active filter preset; soft rules passed to F3 as score penalties | None |
| F3 | JD scoring | After F2, capped per day | Raw fit score 1-5, matched and missing requirements, language requirements; adjusted score and apply / maybe / skip computed in code | Short structured call |
| F4 | Tailored CV and cover letter | Button on a job | CV PDF and cover letter (PDF and plain text) in English or Spanish, in a chosen template, with a match report | Structured generation call, plus one translation call for Spanish |
| F5 | Application tracker | Manual status changes | Pipeline board: shortlisted, applied, interview, offer, rejected, withdrawn | None |
| F6 | Interview preparation | Button on an application | Company brief, likely questions, STAR stories, mock interview chat | Agent session |
| F7 | Skill gaps and learning plan | On demand only (button); never scheduled | Ranked missing skills across scored jobs, plus a learning plan with resources and milestones | One call per run |

Feature rules:

- F1 dedup: the fingerprint is normalised company + normalised title + location. Company names go through a company alias table ("Delivery Hero SE" = "Delivery Hero"), editable on the Filters page. Title normalisation lowercases and removes punctuation, but keeps seniority and level words (Junior, Senior, I, II, III), because those can be different openings. There is no fuzzy matching; I can merge two jobs by hand. A merged job keeps every source URL and prefers the JD text from a company careers board.
- F1 liveness: a careers-board job is marked closed when it disappears from the board's API. A job from an alert email is marked "stale" 30 days after it was last seen and stays visible with a badge. I can close any job by hand.
- F1 missing JD: alert emails carry no JD text. For a company in `companies.yml`, the app looks for the same job on its careers board through the public API and uses that JD. Otherwise the job is marked "JD missing": hard filters still run on the title and location from the email, and a job that passes waits for me to open the posting and paste the JD before it is scored. The job page offers to add the company to `companies.yml`, linking to the playbook steps. The app never guesses the hiring system of a company that is not in `companies.yml`.
- F3 score: Claude returns a raw score 1-5 without seeing soft rules. Code subtracts 1 for each matched soft rule, with a minimum of 1, and both scores are shown. Code sets the verdict from the adjusted score: 4-5 apply, 3 maybe, 1-2 skip. A filter change updates adjusted scores and verdicts without an AI call.
- F3 cache: a score is cached by fingerprint and profile version. A new profile version does not trigger re-scoring; jobs scored on an older version get a badge and a "re-score" button.
- F4 generation: Claude returns the CV and cover letter as structured content, validated by a schema, in which every line names its profile source and whether it is "inferred". I approve the inferred lines in the app, and the app renders the PDF from a template.
- F4 templates: three templates, ATS-friendly, Modern and Minimal, adapted from the MIT-licensed offer-toolkit resume templates. All keep a single-column text order in the HTML and differ only in styling, so each passes the same ATS check. A default template is set in Settings and can be overridden per job; the cover letter uses the same template as the CV.
- F4 languages: an EN/ES switch covers the CV and cover letter, and defaults to the JD's language (English for English JDs). The Spanish version is a line-by-line translation of the approved English version, in one call, keeping each line's profile source and approval. Hard-skill names are never translated. Spanish documents translate the section headings (Experiencia, Formación, Proyectos, Habilidades, Idiomas) and, like the English ones, contain no photo, date of birth or nationality.
- F4 cover letter: delivered as a one-page PDF in the chosen template and as plain text with a copy button, for application forms with a text field.
- F5: an application in "applied" for 21 days or more shows a computed "no response" flag; it is not a stage.
- F6: the mock interview chat continues one Claude Code session per application, and the session survives app restarts. Web search is allowed only in the company research step. F6 is in English; I can ask the mock interviewer to switch to Spanish in the chat.

Acceptance criteria:

- F0: specified in the [M1 Foundation change](../openspec/changes/m1-foundation/specs/candidate-profile/spec.md).
- F1: the same job from two sources appears once; a re-run on the same day adds nothing new; "Software Engineer I" and "Software Engineer II" at one company stay separate jobs.
- F2: a changed filter re-applies to stored jobs within seconds with no AI call; presets can be saved and switched; a Spanish title such as "Desarrollador backend junior" matches the backend role family and junior seniority.
- F3: each score lists the JD requirements it used, so I can check it; a skipped job can be re-scored by hand; raw and adjusted scores are both shown.
- F4: every CV line traces back to a profile fact, or is an approved "inferred" soft-skill line; no hard skill appears that the profile lacks; the PDF is one page, ATS-readable text, no tables for layout, and its extracted text follows the section order, in every template and both languages.
- F5: status changes are timestamped; the board shows days since the last change.
- F6: interview prep is stored per application and reused in later rounds.
- F7: a skill counts only if it appears in jobs scored 3 or higher; the plan names the jobs that motivate each skill; it runs only when I press its button.

## Job sources for Barcelona

Company career pages and job-alert emails carry the MVP; no source is scraped against its terms, and every adapter returns the same normalised job record.

| Source | Method | Priority | Notes |
| --- | --- | --- | --- |
| LinkedIn | Parse my LinkedIn job-alert emails from the alerts label; paste a URL by hand | MVP | Main source for junior roles; no scraping or automated login, which breaks LinkedIn's terms |
| InfoJobs | Official developer API if registration is granted; otherwise its alert emails | MVP | Largest Spanish board; consultancies and integrators that hire juniors post here. Verify API terms and rate limits before building |
| Tecnoempleo | Its alert emails | MVP | Spanish IT-only board; many postings in Spanish, so the language filter matters |
| Company career pages | Public job-board APIs of the hiring systems (Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee, Personio) | MVP | Companies in `companies.yml`; adapters ported from career-ops. Mostly senior roles, so used to watch target companies and to find JDs for alert jobs |
| Indeed, Glassdoor, Welcome to the Jungle, Built In Barcelona and others | Their job-alert emails; paste a URL by hand | Phase 2 | No public search API to rely on |
| Manual | Paste a URL or JD text in the web app | MVP | Always available as a fallback |

### Alert email intake

- Alerts arrive in my personal Gmail. The app reads them over IMAP with a Gmail app password stored in `.env` (this needs 2-step verification on the account).
- A Gmail filter, which I create once by hand from text the playbook gives, applies the label `Quarry/Alerts` to mail from the alert senders. The app opens only that label.
- The app opens the label read-only: it never marks, moves, labels or deletes mail. It remembers processed messages by Message-ID and stores only the job fields it extracts, never email bodies.
- Each source's parser accepts only that source's known sender addresses and email layout. Anything else is skipped and counted as "unparsed" in the run summary.
- When M3 starts, the README and playbook give step-by-step setup for 2-step verification, the app password and the filter.

### Starting company list

Checked on 15 December 2026 by querying each company's public hiring-system API; counts are Barcelona engineering postings on that day and will change. These are the first entries of `companies.yml`.

| Company | Hiring system | Board name | Barcelona engineering roles |
| --- | --- | --- | --- |
| Preply | Ashby | preply | 22 |
| Proton | Greenhouse | proton | 11 |
| Perk (formerly TravelPerk) | Ashby | perk | 6 |
| Delivery Hero | SmartRecruiters | deliveryhero | 6, of which 2 junior (Engineer I) |
| Docplanner | Ashby | docplanner | 3 |
| Emburse | Lever | emburse | 3 |
| Amenitiz | Ashby | amenitiz | 3 |
| Lodgify | Lever | lodgify | 2 |
| ANYbotics | Lever | anybotics | 2 |
| Exoticca | Workable | exoticca | 2 |
| Wallapop | Greenhouse | wallapop | 1 |
| New Relic | Greenhouse | newrelic | 1 |
| Bitpanda | Greenhouse | bitpanda | 1 (data engineering intern) |
| Rover | Lever | rover | 1 |
| Lengow | Workable | lengow | 1 |
| Keyfactor | Greenhouse | keyfactorinc | 1 |
| Holded | Recruitee | holded | 1 |
| Enginy | Greenhouse (EU) | enginy | 1 |
| N26, MongoDB, Abacum, Kantox, Nuvolar | Greenhouse, Ashby, Workable | n26, mongodb, abacum, kantox, nuvolar | Barcelona office with other roles open; watch for engineering |

What the check showed: these companies had 66 Barcelona engineering postings, and only 3 were junior or intern level. Career pages alone will not fill a junior search, so LinkedIn, InfoJobs and Tecnoempleo alerts carry most of the volume, and career pages are for companies I want to watch.

Not reachable through a public API on that day: Glovo, Factorial, Adevinta, King, Skyscanner, Typeform (no Barcelona roles), Wallbox, Red Points and Paack. They are followed through board alerts until an adapter for their careers site is worth building; the playbook explains how to check them again.

Each job record holds: source URLs, company, title, location, work mode, language requirements, posted date, full JD text or a "JD missing" mark, a dedup fingerprint, first-seen and last-seen dates, and a liveness status (open, stale or closed).

### Source setup playbook

Job sources are the main limit on what the platform can find, so the software ships with a written playbook: step-by-step instructions I follow to connect more sources and get more postings into the app. It is a deliverable of the project, written against the finished app, not a design note.

The playbook (`docs/SOURCES_PLAYBOOK.md`, linked from a Sources page in the web app) must cover:

- **One section per source**, each with setup steps, what the app does with it, and a final check that confirms jobs from that source appear in the job list.
- **Gmail intake**: turning on 2-step verification, creating the app password, and creating the `Quarry/Alerts` filter with the exact sender list to paste, including applying it to existing alerts.
- **LinkedIn**: creating job alerts (search terms, Barcelona location, experience levels, daily frequency) and how the app picks them up from the label.
- **InfoJobs**: registering for the developer API, or setting up alert emails if API access is refused.
- **Indeed, Glassdoor, Welcome to the Jungle and other boards**: setting up their alert emails so the same intake reads them.
- **Company career pages**: finding which hiring system a company uses from its careers URL, adding it to `companies.yml`, running a test scan of one company, and where to look for more Barcelona tech employers.
- **Search terms**: the bilingual English and Spanish keywords for each role family and seniority level, taken from the filter presets, so alerts catch postings with different titles.
- **Weekly routine**: read the per-source counts on the run summary page, add companies, remove alerts that bring nothing, and fix sources that fail.
- **Troubleshooting**: a source that returns no jobs, alert emails that are not parsed, a company whose careers page has moved.

To support the playbook, the run summary page shows new jobs per source for the last 7 days and the count of unparsed alert emails, so I can see which sources work and where to add more.

## AI engine and Claude Pro quota strategy

All AI work runs through the Claude Code CLI on my laptop, signed in with my Claude Pro plan, behind an engine interface that can later switch to the Claude Agent SDK with an API key.

Why not the Agent SDK first: its documentation requires API-key authentication and does not allow claude.ai login or subscription limits for agents built on it ([Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview)). Claude Code itself, including its non-interactive `claude -p` mode, is covered by the Pro plan.

How the engine works:

- Structured jobs (F0 extraction, F3 scoring, F4 generation and translation, F7 gap analysis): the backend runs `claude -p` with `--output-format json`, a fixed prompt and the input, and validates the result against a schema before saving.
- Conversations (F6): each chat message is a `claude -p --resume <session-id>` call in the project folder, where the job skills live in `.claude/skills/`; the session ID is stored per application.
- One `AiEngine` interface with two implementations: `ClaudeCodeCliEngine` (MVP) and `AgentSdkEngine` (later, API key, not built in the MVP). Prompts and skills are shared by both.

Quota rules, so daily runs fit inside Pro limits:

- Hard filters (F2) remove most postings with zero AI calls.
- F3 scores at most a set number of jobs per day (default 15, configurable), newest first; the rest wait for the next run.
- F3 uses Haiku by default (`--model`, configurable in Settings). In M2, Haiku and Sonnet scores are compared on about 10 jobs I rated by hand before the default is fixed. F4 and F6 use the strongest available model.
- A JD is scored once per profile version; scores are cached by fingerprint and profile version.
- When a run hits a usage limit, it stops cleanly and resumes on the next schedule; it never retries in a loop.

Fallback if Pro is not enough: switch the engine to the Agent SDK with an API key, keeping the same prompts and skills.

## Architecture and tech stack

One TypeScript codebase runs a daily pipeline and a local web app over a single SQLite database; only the AiEngine talks to Claude.

*Diagram: Deterministic code does the daily work; Claude only scores and writes (system architecture · 7 parts, 1 later swap)*

The daily pipeline makes no AI calls until the scoring queue; the web app starts CV generation and interview sessions on demand.

| Layer | Choice | Why |
| --- | --- | --- |
| Language | TypeScript on the current Node.js LTS | One language front to back; career-ops code is ported to it |
| Web app | Next.js with server actions, listening on `127.0.0.1` only, no login | Job list, pipeline board, CV preview and chat views in one app |
| Database | SQLite with Drizzle ORM | One local file, easy backup, typed schema |
| Scheduler | macOS launchd job running `npm run daily` at 10:00 | Runs a missed job when the laptop wakes from sleep |
| Notification | macOS notification at the end of the daily run, only when there are new jobs or a source failed, for example "12 new jobs, 3 to apply, 1 source failed"; it opens the run summary page | I see results without opening the app |
| PDF | Playwright Chromium rendering HTML templates | Same approach as career-ops; preview equals output |
| AI output checks | Zod schemas on every JSON result | Rejects malformed or truncated answers before saving |
| Email intake | IMAP client reading the Gmail `Quarry/Alerts` label read-only, with an app password | See [Alert email intake](#alert-email-intake) |

## Skills and repos to reuse

Five repos cover the MVP: career-ops supplies code, and four skill packs supply the prompts, copied into the project's `.claude/skills/` after reading each file.

| Repo | Licence | Take | For |
| --- | --- | --- | --- |
| [career-ops-hq/career-ops](https://github.com/career-ops-hq/career-ops) | MIT | Provider adapters (`providers/`), `scan.mjs`, dedup and liveness checks, HTML-to-PDF CV build, `jd-skill-gap.mjs`, `upskill.mjs` | F1, F2, F4 rendering, F7 |
| [Paramchoudhary/ResumeSkills](https://github.com/Paramchoudhary/ResumeSkills) | MIT | `job-description-analyzer`, `resume-tailor`, `resume-ats-optimizer`, `resume-bullet-writer`, `tech-resume-optimizer`, `cover-letter-generator` | F3, F4 |
| [varunr89/resume-tailoring-skill](https://github.com/varunr89/resume-tailoring-skill) | MIT | Resume-library matching with confidence scores and gap reporting | F4 |
| [noamseg/interview-coach-skill](https://github.com/noamseg/interview-coach-skill) | MIT | `research`, `prep`, `stories`, `mock`, `debrief` workflows and the persistent coaching state | F6 |
| [yanliudesign/offer-toolkit-skill](https://github.com/yanliudesign/offer-toolkit-skill) | MIT | `job-description-skill` report structure; `bq-skill` story bank; resume HTML templates as the base of the ATS-friendly, Modern and Minimal templates | F3, F6, F4 templates |

Rules for reuse: pin each repo to a commit, read every file before using or running it, keep the licence files, and adapt prompts to Barcelona, English-first, entry-level hiring. career-ops code is ported into TypeScript modules with attribution, not run as `.mjs` scripts, and each ported adapter is tested against recorded API responses in `test-fixtures/`.

## Non-functional requirements, milestones and open questions

Non-functional requirements:

- Privacy: all data in one local SQLite file and a `data/` folder; nothing leaves the laptop except calls to Claude and the job sources. The web app is reachable only from this Mac.
- Honesty, by skill type: hard skills (languages, frameworks, tools, certifications, for example Django) appear only if the profile lists them; a missing hard skill goes to the gap list for F7, never into the CV. Soft skills and ways of working (for example agile, teamwork, stakeholder communication) may be added when the profile shows related evidence, such as sprints in a bootcamp or a capstone team project; each such line is marked "inferred", names its evidence, and needs my approval before export. Every AI output that claims a match cites the JD line it matched.
- Politeness to sources: identify the client, respect robots.txt and rate limits, cache responses, at most one scan per source per day.
- Resilience: each source adapter fails alone; a failed source is reported in the daily run summary and the rest continue.
- Cost: zero spend beyond the Claude Pro plan for the MVP.
- Backup: `npm run backup` exports the database and `data/` to a dated archive in a local folder set in `.env` (default `~/Documents/Quarry-backups/`), never inside the repository and never uploaded.

Milestones, one OpenSpec change each:

1. M1 Foundation ([change](../openspec/changes/m1-foundation/proposal.md)): repo, SQLite schema, CV upload with profile review (F0), manual entry of a JD, `AiEngine` with `ClaudeCodeCliEngine`.
2. M2 Scoring: F2 filter settings, presets and bilingual keyword lists, and F3 scoring with the daily cap and the Haiku check; job list with filters and scores.
3. M3 Discovery: F1 with company career-page adapters, careers-board JD lookup, Gmail alert intake and LinkedIn alert parsing; local daily scheduler and notification; Gmail setup guide.
4. M4 Applications: F4 CV and cover letter with three templates, EN/ES switch and HTML-to-PDF; F5 pipeline board.
5. M5 Interviews and growth: F6 interview prep and F7 on-demand skill gaps and learning plan.
6. M6 Hardening and handover: InfoJobs, more alert sources, backup, run summary page with per-source counts, and the source setup playbook, tested by following it on a fresh mailbox.

Open questions:

- [x] Do I have the right to work in Spain without sponsorship? Yes; no visa filter.
- [x] Which 30-50 Barcelona employers go into the first `companies.yml`? The starting list is in [Starting company list](#starting-company-list), and the playbook explains how to extend it.
- [x] Which mailbox receives job alerts, and how does the app read it? My personal Gmail, through a `Quarry/Alerts` label over IMAP; see [Alert email intake](#alert-email-intake).
- [ ] Is the daily cap of 15 scored jobs inside my Pro limits? Measure in the first week of M2 and adjust.
- [x] Do I want a Spanish CV variant? Yes, in the MVP: an EN/ES switch in F4; no Catalan.

Facts to verify while planning: how `claude -p` reports a usage limit, whether the CLI's login works when launchd starts the daily run, and the exact sender addresses of each alert source.
