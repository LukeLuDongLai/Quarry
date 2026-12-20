# Agent-ready project guide

A reusable template for the documentation structure of a software project, so that coding agents and humans can both work from it. It defines only documentation conventions: where each kind of information lives, how documents are named, and when they are updated. It contains no project details.

## This is a template

Use it in phases. First agree on the conventions, then discuss the requirements, then fill in the rest as decisions are made.

1. Copy the starting files (see "Start small") into a new project. Every project-specific detail stays a `<placeholder>`.
2. Confirm or adjust the conventions with the user: document layout, workflow, coding standards, documentation lifecycle. Nothing about the product needs to be known yet.
3. As requirements, technical decisions, code areas and commands are confirmed in later steps, the agent fills in the placeholders and adds the documents that become relevant.

Rules for the agent when completing the template:

- Fill a placeholder only with a detail that has been confirmed: by the user, in an approved spec, in an accepted ADR, or by the code and commands that actually exist. Never guess a detail to make a document look complete.
- Put each confirmed detail in the one document that owns it (see the documentation map), and link to it from elsewhere.
- Leave a placeholder in place while the detail is still open. An unfilled `<placeholder>` means "not decided yet".
- Delete sections and table rows that turn out not to apply, instead of leaving them empty.
- After filling placeholders, tell the user which documents changed and which placeholders are still open.
- When no placeholders remain in a persistent document, remove its template note.

## Principles

1. **One topic, one place.** Every fact lives in exactly one document. Other documents link to it instead of repeating it.
2. **Read only what the task needs.** The root `AGENTS.md` is a short map that tells the agent which document to read for which kind of task.
3. **Requirements, plans and architecture are separate.** Specs say _what_ the product must do. Plans say _how_ one piece of work will be built and verified. Architecture docs describe _how the system is built now_. ADRs say _why_.
4. **Spec first, then plan, then code.** Changes to behavior start with a spec and an approved plan.
5. **Documentation has a lifecycle.** Persistent instructions stay short, living documentation is updated with the code, working documentation tracks work in progress, and historical records are never rewritten.
6. **Evidence over guesses.** Root-cause issues before fixing them, run tests before finishing, and record verification results.
7. **Make unknowns explicit and test them early.** Risks, assumptions, issues and dependencies live in one RAID log. A spec is not approved while a high-impact item in it is unverified, and work stops for replanning when the facts disagree with the plan.

## Repository layout

```text
AGENTS.md                      Root map and repository-wide rules (template A)
CLAUDE.md                      Imports AGENTS.md, plus Claude Code-only notes (template B)
README.md                      Minimal: setup, configuration, run and test commands
<area>/AGENTS.md               One per top-level code area: code map, rules, commands (template C)
docs/
  RAID.md                      Risks, assumptions, issues and dependencies (template L)
  spikes/S<n>-short-title.md   One record per spike (template M)
  specs/README.md              Spec index and conventions (template D)
  specs/<feature-slug>.md      One spec per feature or release (template E)
  plans/README.md              Plan index and conventions (template F)
  plans/<feature-slug>.md      Active plan (template G)
  plans/archive/               Completed plans, never edited
  architecture/overview.md     System-level architecture, interfaces, deployment, testing, security
  architecture/data-model.md   Stored data, formats, validation, persistence (if the project stores data)
  architecture/decisions/      ADR index (template H) and one file per decision (template I)
  design/<topic>.md            Design conventions, for example UI (if the project has a design surface)
  guides/tutorial.md           Learning walkthrough of the actual codebase
  guidelines/                  How to write the overview and tutorial (template K)
  reviews/<version>.md         Code reviews with findings and remediation status (template J)
```

### Start small

For a new project, create only `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/specs/README.md` and `docs/plans/README.md`. Add each other document when there is something confirmed for it to hold: `docs/RAID.md` when the first spec is drafted, the architecture files once the stack is decided, directory `AGENTS.md` files once each code area exists, design files once there are design conventions, guides and reviews once there is working code.

## Workflow

1. **Conventions.** Create the starting files from templates A, B, D and F with placeholders. Review the conventions with the user and adjust them. Do not discuss implementation yet.
2. **Requirements.** Discuss the product with the user and write the first spec (usually `docs/specs/mvp.md`) from template E, with `Status: Draft`. Ask about anything unclear. Record every risk, assumption, issue and dependency the discussion surfaces in `docs/RAID.md` (template L), and reference their IDs from the spec. Fill the project summary in `AGENTS.md`.
3. **Technical decisions.** Agree the stack, runtime, storage, external services and deployment. Record significant choices as ADRs (templates H and I), each comparing at least two real options. Add the assumptions behind each choice to the RAID log.
4. **Feasibility gate.** Before the spec moves to `Approved`, settle every high-impact RAID item it references (see the gate in template D). Use the cheapest check first: reading documentation or asking the user. Run a spike (template M) only where that is not enough. Update each item's status and evidence in the RAID log. If a result changes requirements, update the spec and pass the gate again. Then get the spec approved.
5. **Plan.** Write `docs/plans/mvp.md` from template G. Check it against the readiness rules in template F: steps name files and commands, parts have success criteria, and every acceptance criterion maps to a test or a manual step. Get it approved.
6. **Implement** part by part. Tick the checklist and record decisions and verification results in the plan. When a replanning trigger fires (template F), stop and replan instead of pushing on. Add a directory `AGENTS.md` (template C) as each code area appears, and fill the testing and repository-rule placeholders once the real commands and contracts exist.
7. **Accept.** The user performs the plan's manual acceptance steps, and the results are recorded in the plan. A failing step is fixed through the plan, or through the spec if the requirement itself was wrong.
8. **Close out.** When the plan is complete, archive it, mark the spec `Implemented`, close or carry over its RAID items, write ADRs for any remaining significant decisions, write `docs/guidelines/` (template K), and generate the architecture overview and tutorial from them.
9. **Each later change:** new spec that extends the baseline, RAID items, feasibility gate, new plan, implement, accept, update living docs, archive.
10. **Periodically** run a full code review into `docs/reviews/` (template J), then fix findings through a spec and plan.

---

## Template A: root `AGENTS.md`

```markdown
# <Project name>

> Template note: this file was created from the agent-ready template before the project details were confirmed. An unfilled `<placeholder>` means the detail is not decided yet. When a detail is confirmed, fill it in the document that owns it, and tell the user what changed and what is still open. Never guess a detail. Delete this note when no placeholders remain.

<Two or three sentences, filled once the first spec and technical decisions are approved: what the product is, how it runs and is deployed, where data is stored, and any external services.> Requirements are in [docs/specs/](docs/specs/README.md). Setup, configuration and run commands are in the [README](README.md).

## Documentation map

Read only what the task needs. Add a row when a document is created, and remove rows for documents the project will not have.

| Document                                                  | Read when                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `<area>/AGENTS.md` (one per code area)                    | Always, before changing anything in that directory. They hold the directory's commands and rules. |
| [README](README.md)                                       | Setting up, running, configuring, running the full test suites                                    |
| [Specifications](docs/specs/README.md)                    | Before adding or changing behavior, or when checking what is in scope                             |
| [Implementation plans](docs/plans/README.md)              | Working on planned work: follow the active plan and its constraints                               |
| [RAID log](docs/RAID.md)                                  | Writing or approving a spec or plan, running a spike, or when an assumption turns out wrong       |
| [Architecture overview](docs/architecture/overview.md)    | Changes to interfaces between components, authentication, or deployment                           |
| [Data model](docs/architecture/data-model.md)             | Changes to stored data, formats, validation or persistence                                        |
| [Decision records](docs/architecture/decisions/README.md) | Before reversing or working around a recorded decision                                            |
| [Code reviews](docs/reviews/)                             | Planning fixes or maintenance: open findings and their remediation status                         |
| [Design](docs/design/)                                    | Work that must follow the recorded design conventions                                             |
| [Tutorial](docs/guides/tutorial.md)                       | Learning the codebase. Not needed for routine changes.                                            |
| [Documentation guidelines](docs/guidelines/)              | Only when regenerating the architecture overview or the tutorial                                  |

## Development workflow

1. Check the relevant spec. If a change adds or alters requirements, write or update a spec first, then a plan in `docs/plans/` that references it. Get approval before implementing.
2. Clarify ambiguous requirements with the user before planning. Do not fill gaps with assumptions. Record the risks, assumptions, issues and dependencies you find in the [RAID log](docs/RAID.md), and reference their IDs instead of repeating them.
3. A spec is approved only after its feasibility gate: no high-impact RAID item it references is still open. Settle items with the cheapest check, and with a spike only where needed.
4. Read the directory `AGENTS.md` before editing in that directory.
5. Keep changes within the approved scope. Do not add unrelated refactoring or dependencies without justification.
6. Stop and replan when a replanning trigger in the [plan conventions](docs/plans/README.md) fires. Do not push on with workarounds.
7. Implement, test as described below, then update the documentation the change affects (see Documentation lifecycle). The user performs the plan's manual acceptance before the plan is complete.

## Testing and quality

- Add or update tests at the lowest layer that reproduces the behavior. Test tools per layer: <filled once the stack is decided>.
- Before finishing, run lint and the test suites for every area you changed, and report the results. Record verification results in the active plan.
- Repeatable tests mock external services. Live checks against real services are opt-in and run separately.

## Coding standards

1. Use the latest stable versions of libraries and idiomatic approaches.
2. Keep it simple. Never over-engineer. No unnecessary defensive programming. No extra features.
3. Be concise. Keep the README minimal. No emojis.
4. When hitting issues, identify the root cause before trying a fix. Do not guess. Prove it with evidence, then fix the root cause.

## Repository rules

- <Contracts that must stay in step across areas, filled once the areas exist.>
- <Single sources of truth, for example shared constants or seed data, filled once they exist.>
- Keep lock files in version control and in sync with their manifests. Check current stable versions and compatibility when adding or updating dependencies.
- Never commit secrets or local configuration files that hold them. Keep secrets out of build artifacts, client-side code and logs.

## Documentation lifecycle

| Category                | Files                                                                                            | Rule                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Persistent instructions | `AGENTS.md`, directory `AGENTS.md`, `CLAUDE.md`                                                  | Lasting rules only. Keep them short. Task-specific constraints go in the plan. `CLAUDE.md` imports this file and holds only Claude Code-specific notes.                                                |
| Living documentation    | `README.md`, `docs/RAID.md`, `docs/specs/`, `docs/architecture/`, `docs/design/`, `docs/guides/` | Update in the same change when behavior, interfaces, stored data, design conventions, setup or commands change, or when a RAID item changes state. Skip changes that do not affect what they describe. |
| Working documentation   | Active plans in `docs/plans/`                                                                    | Update while the work is in progress: checklist, approved decisions, verification results.                                                                                                             |
| Historical records      | `docs/plans/archive/`, superseded specs, accepted ADRs, finished spikes, reviews                 | Do not rewrite. Fix links only. To change one, supersede it with a new spec or ADR.                                                                                                                    |

- Record significant architectural decisions as ADRs, each comparing at least two real options. See [the decision records](docs/architecture/decisions/README.md).
- After a feature that changes the system design or the code paths the learning docs cover has been implemented and tested:
  1. Review the actual codebase and the plan.
  2. Update `docs/architecture/overview.md` following `docs/guidelines/architecture-guidelines.md`.
  3. Update `docs/guides/tutorial.md` following `docs/guidelines/tutorial-guidelines.md`.
  4. Verify both against the actual codebase, and avoid unnecessary duplication.
  5. Do not modify application code during this documentation pass.
```

## Template B: `CLAUDE.md`

Claude Code reads `CLAUDE.md`, and other agents read `AGENTS.md`. Keep the content in `AGENTS.md` and import it.

```markdown
# CLAUDE.md

@AGENTS.md

Claude Code does not load the directory `AGENTS.md` files automatically. Read them as the documentation map in `AGENTS.md` requires.
```

## Template C: directory `<area>/AGENTS.md`

One per top-level code area, created when the area exists. It is a map of the code, not a copy of it.

````markdown
# <Area name>

<One or two sentences: what this area is and its main technologies.> The [architecture overview](../docs/architecture/overview.md) holds <the contracts this area implements>.

## Code map

- `<path>`: <responsibility in one sentence, plus any non-obvious behavior>.
- `<path>`: <...>.

## Rules

- <Invariants an agent could break without knowing, for example registration order, where identity comes from, what must stay in sync.>

## Configuration

- `<SETTING>`: <what it sets, default value, where it is loaded from>.

## Lint and tests

Run from `<area>/` with <runtime and version>.

```bash
<lint command>
<format check command>
<test command>
<single test command>
```

<How tests isolate state and mock external services.>
````

## Template D: `docs/specs/README.md`

````markdown
# Specifications

Specifications state what the product must do: requirements, business rules, limitations and acceptance criteria. They do not describe how it is built. That belongs in [architecture](../architecture/overview.md) and [implementation plans](../plans/README.md).

## Current specifications

| Spec | Status | Notes |
| ---- | ------ | ----- |

## Conventions

- One file per feature or release: `docs/specs/<feature-slug>.md`. The first one is usually `mvp.md`.
- Start each spec with a metadata block:

  ```markdown
  - Status: Draft | Approved | Implemented | Baseline | Superseded
  - Extends: <spec link> (optional)
  - Supersedes: <spec link and section> (optional)
  - RAID: <IDs of the RAID items that affect this spec, for example A1, R2, D1>
  - Plan: <plan link> (once one exists)
  ```

- Sections: Purpose, Requirements, Business rules, Limitations, Acceptance criteria. Leave out sections that do not apply.
- Give each acceptance criterion an ID (`AC1`, `AC2`, ...) and name the requirement it confirms. Every requirement has at least one acceptance criterion, and each criterion states an action and an expected result.
- Risks, assumptions, issues and dependencies live in the [RAID log](../RAID.md). The spec lists only their IDs in the `RAID` line.
- A new spec extends earlier specs by default. It lists only the new or changed requirements.
- When a new requirement replaces an earlier one, the new spec names the superseded section in `Supersedes`. Mark that section in the older spec with a one-line note linking the new spec. Do not delete or rewrite the original text.
- Precedence: approved or implemented requirements in a newer spec override requirements they supersede. The first spec stays as the historical baseline, and everything in it that is not superseded is still in force.
- Change the status when the state changes: `Approved` before planning starts, `Implemented` once its plan is archived.
- Feasibility gate. A spec moves from `Draft` to `Approved` only when all of these hold:
  1. The user has confirmed every requirement, and every acceptance criterion can be checked as written.
  2. Every RAID item in its `RAID` line with Impact `High` is `Validated`, `Mitigated`, `Resolved` or `Accepted`. None is `Open`.
  3. Every `Invalidated` assumption it referenced has been reflected in the requirements.
- An approved spec goes back to `Draft` when replanning changes its requirements, and passes the gate again.
````

## Template E: `docs/specs/<feature-slug>.md`

```markdown
# <Feature> specification

- Status: Draft
- Extends: <earlier spec link, if any>
- RAID: <IDs of the RAID items that affect this spec>
- Plan: <link once one exists>

## Purpose

<The problem and who it is for.>

## Requirements

1. <Observable behavior the product must have.>

## Business rules

- <Rules, limits and validation the product enforces.>

## Limitations

- <What is explicitly out of scope.>

## Acceptance criteria

- [ ] AC1 (requirement 1): <An action someone can perform, and the expected result.>
```

## Template F: `docs/plans/README.md`

````markdown
# Implementation plans

A plan says how a specification will be built, verified and accepted. Requirements belong in the [specifications](../specs/README.md), not in plans.

## Active plans

None.

## Archived plans

| Plan | Spec | Completed |
| ---- | ---- | --------- |

## Conventions

- Name a new plan `docs/plans/<feature-slug>.md`, using the same slug as its spec where one exists.
- Start each plan with a metadata block:

  ```markdown
  - Status: Draft | Approved | In progress | Replanning | Complete
  - Spec: <spec link>
  - RAID: <IDs of the RAID items this plan depends on>
  - Started: YYYY-MM-DD
  - Completed: YYYY-MM-DD (once complete)
  ```

- Record any constraints specific to the task in the plan itself, for example "documentation only" or "no dependency changes". Repository-wide rules stay in `AGENTS.md`.
- Break the work into parts. Give each part the files it touches, checklist steps, success criteria, and a note of what was verified and the results. Plans carry no time estimates: replanning is triggered by the signals below, not by elapsed time.
- Readiness. Before approval, check that a developer new to the project could carry out the plan without making design decisions:
  - Every step names the file to change or the command to run.
  - No step says "investigate", "decide" or "figure out". Each of those is a RAID item, settled before approval.
  - Each part delivers one observable piece of behavior that can be reviewed as one change, and leaves the app working with its tests passing.
  - Every acceptance criterion in the spec maps to an automated test or a manual acceptance step.
  - The spec is `Approved`.
- Get the plan approved before implementation starts, and record later approved decisions in the plan.
- Replanning triggers. Stop work and set `Status: Replanning` when any of these happens:
  - The same failure persists after three attempts at a fix, and its root cause is still not proven.
  - A spike, test or real data shows that an assumption is false, or a new risk or issue with Impact `High` appears.
  - A step needs a file the part does not list, a step the plan does not have, or a requirement, dependency or design decision that the spec and plan do not cover.
- To replan: record the trigger in the plan's replan log, update the RAID log, and if requirements change, set the spec back to `Draft` and pass its feasibility gate again. Then revise the remaining parts, get the user's approval, and set `Status: In progress`.
- Manual acceptance. The user performs it, not the agent. Each step gives the starting state, the action and the expected result. Record the date and result of each step. Fix a failed step and repeat it. A plan is not complete until every step passes.
- When a plan is complete, set `Status: Complete`, add `Completed`, move it to `archive/`, add it to the table above and set its spec's status to `Implemented`.
- Archived plans are historical records. Do not edit them except to fix links after files move.
````

## Template G: `docs/plans/<feature-slug>.md`

```markdown
# <Feature> plan

- Status: Draft
- Spec: [<Feature> specification](../specs/<feature-slug>.md)
- RAID: <IDs of the RAID items this plan depends on>
- Started: YYYY-MM-DD

## Constraints

- <Task-specific limits, for example "no dependency changes" or "one area only".>

## Approved decisions

- YYYY-MM-DD: <Decision the user approved, and why. Link the ADR if there is one.>

## Part 1: <name>

- Files: `<path>`, `<path>`
- RAID: <IDs this part depends on, if any>

- [ ] <Step: what to change, in which file.>
- [ ] <Test to add or update, and the command that runs it.>

Success criteria: <what must be true when this part is done, and the command that shows it>.

Verified: <YYYY-MM-DD, what was run, result>.

## Part 2: <name>

...

## Replan log

- YYYY-MM-DD: <Trigger>. <What changed in the RAID log, spec and plan.> Approved by the user on YYYY-MM-DD.

## Documentation

- [ ] <Living docs to update: specs index, RAID log, architecture, design, directory AGENTS.md, README, open placeholders in AGENTS.md.>

## Acceptance mapping

| Criterion | Checked by               | Result             |
| --------- | ------------------------ | ------------------ |
| AC1       | `<test file or command>` | <Pass, YYYY-MM-DD> |
| AC2       | Manual acceptance step 1 | <Pass, YYYY-MM-DD> |

## Manual acceptance

Performed by the user on YYYY-MM-DD.

1. Starting from <state>, <action>. Expected: <result>. Result: <Pass, or Fail and what happened>.

## Verification

Run on YYYY-MM-DD with <runtime versions>.

| Check        | Command     | Result     |
| ------------ | ----------- | ---------- |
| <Test suite> | `<command>` | <N passed> |
```

## Template H: `docs/architecture/decisions/README.md`

```markdown
# Architecture decision records

Record a significant architectural decision as `NNNN-short-title.md`, numbered in sequence. A decision is significant when it is hard to reverse, affects more than one code area, adds a dependency or external service, or is a choice between real alternatives. Each record has Status, Context, Options considered, Decision, Rationale, Consequences and Source. Options considered compares at least two real options, each with its pros, cons and effort. A record stays `Proposed` until the user accepts it. Never rewrite an accepted record. To change a decision, add a new record that supersedes it and set the old record's status to `Superseded by NNNN`.

| ADR | Decision | Status |
| --- | -------- | ------ |
```

## Template I: `docs/architecture/decisions/NNNN-short-title.md`

```markdown
# NNNN. <Decision as a short statement>

Status: Proposed | Accepted | Superseded by NNNN

RAID: <IDs of the items this decision depends on or settles> (optional)

## Context

<The situation and the forces that required a decision.>

## Options considered

At least two real options. Include the simplest option that could work.

### Option 1: <name>

- Pros: <...>
- Cons: <...>
- Effort: <rough size>
- Risks: <RAID IDs, if any>

### Option 2: <name>

...

## Decision

<Which option was chosen, concretely.>

## Rationale

<Why this option over the others, in terms of the trade-offs above. Record only rationale that the user stated or confirmed.>

## Consequences

- <What becomes easier, harder, or must now be respected.>
- Revisit when: <the observation that would reopen this decision, for example a cost, limit or behavior of the chosen option>.

## Source

- <Links to the spec, plan or discussion the decision came from.>
```

## Template J: `docs/reviews/<version>.md`

```markdown
# Code review: <version>

- Date: YYYY-MM-DD
- Commit: `<sha>` (<branch>)
- Scope: <what was reviewed>
- Spec baseline: <spec link>
- Remediation: <which findings were fixed, where, and which are open>

## Summary

<Overall assessment and the most important findings.>

## Verification performed

| Check | Command | Result |
| ----- | ------- | ------ |

## What works well

- <Strengths worth keeping, with file references.>

## Findings

### F1. <Title>

- Severity: High | Medium | Low
- Location: `<file>:<line>`
- Problem: <what is wrong and how to reproduce it>
- Recommendation: <the fix>
```

## Template K: `docs/guidelines/`

These files tell the agent how to generate the two learning documents. Write them once the stack is decided. Tailor the audience line to the reader, for example "The developer knows <languages and frameworks they know> but may be new to <the project's stack>. Compare unfamiliar concepts with <what they know> where helpful."

`architecture-guidelines.md` should cover:

- Objective: analyze the actual codebase after implementation and testing, then write `docs/architecture/overview.md` and its related files. Focus on what the system consists of, why it is designed this way, and how the components work together.
- Documentation structure: the table of which topic lives in which file (overview, data model, ADRs, specs, design, tutorial), and the rule that each topic lives in one place and others link to it.
- Prefer incremental updates. Regenerate the whole document only when its structure no longer fits the system.
- Sections: project overview; technology stack and why each technology was chosen, with trade-offs; system architecture with diagrams; project structure; interfaces between components; key workflows traced through the code; data model summary; deployment; testing strategy; security; known limits. Leave out sections that do not apply.
- Distinguish documented decisions from inferred advantages.

`tutorial-guidelines.md` should cover:

- Objective: use the completed project as a learning resource for `docs/guides/tutorial.md`, not a generic programming tutorial.
- Sections: introduction and learning order; fundamentals of each technology as used in the project; development environment and setup; entry points and startup lifecycle; a walkthrough of each code area; one or two features traced end to end; testing; deployment; exercises.
- Use real code snippets with their source paths, and link to the architecture overview instead of repeating it.

## Template L: `docs/RAID.md`

One log for the whole project, created when the first spec is drafted. It is living documentation: rows change in place as items change state.

```markdown
# RAID log

Risks, assumptions, issues and dependencies that affect the specs and plans. Each item lives only here: specs, plans and ADRs reference it by ID. Decisions are not RAID items. They go in [ADRs](architecture/decisions/README.md) or in a plan's approved decisions.

## Items

| ID  | Type       | Description                                    | Impact | Likelihood | Verify or mitigate                         | Status | Evidence |
| --- | ---------- | ---------------------------------------------- | ------ | ---------- | ------------------------------------------ | ------ | -------- |
| A1  | Assumption | <What we believe is true but have not proven.> | High   | Medium     | <Read the docs, ask the user, or spike S1> | Open   | <link>   |

## Conventions

- Types and ID prefixes: Risk `R`, Assumption `A`, Issue `I`, Dependency `D`. Number each type in sequence (`R1`, `A1`, ...). Never reuse or renumber an ID. Find the documents an item affects by searching for its ID.
- Description: one or two sentences, phrased so it can be shown true or false. A risk is something that might go wrong, and its effect. An assumption is something we believe but have not proven. An issue is a problem happening now. A dependency is something outside our control that the work needs.
- Impact: `High` if the item would change requirements, the architecture or more than one plan part. `Medium` if it would change one part. `Low` otherwise.
- Likelihood: `High`, `Medium` or `Low`. For a risk, how likely it is to happen. For an assumption, how likely it is to be false. For a dependency, how likely it is to fail. An issue has already happened: write `-`.
- Verify or mitigate: the cheapest check that settles the item, or for a risk that cannot be removed, the mitigation. Run a spike only when reading documentation or asking the user cannot settle it.
- Status: `Open`, `Validated` (shown true), `Invalidated` (shown false), `Mitigated`, `Accepted` (the user chose to live with it) or `Resolved` (issue fixed, dependency delivered). An `Invalidated` assumption is a replanning trigger for any plan that references it.
- Evidence: a link to a spike record in `docs/spikes/` (template M), an ADR, a recorded test fixture or external documentation. For `Accepted`, the date the user accepted it. An item leaves `Open` only with evidence.
- When an item leads to a new problem, add a new item that names the original ID, instead of changing the original's type.
```

## Template M: `docs/spikes/S<n>-short-title.md`

One file per spike, created when the spike is planned. A spike settles one or more RAID items that reading documentation or asking the user cannot settle. Once it is `Done` or `Stopped`, it is a historical record.

```markdown
# S<n>. <Question the spike answers>

- Status: Planned | Done | Stopped
- RAID: <IDs this spike settles>
- Method: Research | Prototype
- Attempt limit: 3. Used: <number>.
- Code: `spike/S<n>-short-title` branch, never merged (prototype only)
- Date: YYYY-MM-DD

## Question and pass condition

<The question, and the observable result that answers it. Written before the spike starts.>

## Attempts

1. <What was tried and what happened.>

## Findings

- Verified: <fact, with evidence: command output, numbers, or a primary source link>.
- Not verified: <what still rests on assumption>.

## Recommendation

<Proceed | Proceed with conditions | Do not proceed>. <One or two sentences that cite the findings.>

## Follow-up

- <New status of each RAID item, new RAID items for open questions, ADR to write, spec or plan changes.>
```

Conventions:

- Write the question, attempt limit and pass condition before the spike starts. An attempt is one approach tried until it gives an observable result.
- The default limit is three attempts. When it is reached, set `Status: Stopped` and record what is known. Raise the limit only with the user's approval.
- Research cites primary sources: official documentation, source code, first-party APIs. A quick lookup does not need a spike: link the source from the RAID item directly.
- Prototype code is throwaway. Commit it to its `spike/` branch, never merge it, and never fold it into the product directly: the product changes only through a plan. Recorded data that tests can reuse, such as a saved API response, may be copied into the test fixtures.
- Answer the question directly. Mark anything not shown by evidence as not verified.
- If the result leads to a technical choice, write an ADR and link it from Follow-up.
