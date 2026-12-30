# Workflow

How one change goes from idea to merged code, and the prompt to start each step. OpenSpec runs the main line and builds one artifact at a time, so requirements, verification and decisions come before design and tasks. Matt Pocock skills help at fixed points. RAID and ADRs are the two additions of our own.

## The loop

| Step | Skill | Output | You decide |
| --- | --- | --- | --- |
| 1. Explore | `/openspec-explore` | Nothing written | What the change is for, and what is out of scope |
| 2. Requirements | `/openspec-new-change`, `/openspec-continue-change` | `proposal.md`, specs, RAID items | Whether the requirements are right |
| 3. Verify | `/mattpocock-skills:research`, a spike or `/mattpocock-skills:prototype` | RAID status and evidence | Whether the results are good enough to go on |
| 4. Decide | Your questions, then `/mattpocock-skills:grill-with-docs` | ADRs, `GLOSSARY.md` | Which option to take; accept each ADR |
| 5. Design and tasks | `/openspec-continue-change` | `design.md`, `tasks.md` | Nothing, unless it stops and asks |
| 6. Review and approve | A review in a fresh session | Approval in `proposal.md` | Approve the change |
| 7. Implement | `/openspec-apply-change` with `/mattpocock-skills:tdd` | Code and tests | Nothing, unless it stops and asks |
| 8. Accept | `/mattpocock-skills:code-review`, then your manual steps | Results in `tasks.md` | Whether it works |
| 9. Archive | `/openspec-archive-change` | Current specs updated | Nothing |

Steps 3 and 4 are skipped when the proposal lists no open High impact RAID item and needs no new ADR. A small change with no unknowns can use `/openspec-propose`, which writes all four artifacts at once, and go straight to step 6.

## Prompts

Each prompt is short on purpose. Replace `<...>`, and add the details you know at the time.

### 1. Explore

```text
/openspec-explore I want to <goal>. Context: <PRD section, or what exists already>.
```

Ends when you can say in two sentences what the change does and does not do. Explore writes nothing until you say yes.

### 2. Requirements

```text
/openspec-new-change <change-name>
/openspec-continue-change <change-name>: write the proposal.
/openspec-continue-change <change-name>: write the specs.
```

Before you read the RAID items the proposal added, write down your own top three risks. Compare them afterwards.

Read the specs. Every scenario should be something you could check. Product decisions you make here go in the proposal's Decisions section.

### 3. Verify

Facts that live in documentation:

```text
/mattpocock-skills:research <question>. Save the findings in docs/research/. Then update RAID <ID>.
```

Behavior that only running code can show, such as calling the Claude CLI from Node:

```text
Spike for RAID <ID>: <question>. Pass if <observable result>. Write the smallest script that answers it on branch spike/<name>, at most 3 attempts. Do not merge it. Record the result in docs/RAID.md.
```

For a UI or a state model, use `/mattpocock-skills:prototype` instead of a script.

If a result proves an assumption false, mark it `Invalidated`, update the affected specs or ADR with `/openspec-update-change`, and link that revision in the item's Evidence before going on.

### 4. Decide

First ask your own questions about the decision or the proposed ADR:

```text
I have questions about <ADR file, or the decision> before I decide. Answer each one separately:
1. <question>
2. <question>

For each answer: the reasons that apply to Quarry, what we would lose with the chosen option, and what fact would change the answer. Mark which claims you checked and which are your opinion. Argue for the rejected option as well as you can. Change nothing.
```

If an answer rests on an unproven fact, add it to `docs/RAID.md` and verify it in step 3 before you decide. If the answers settle it and the proposed ADR is right, accept it. Otherwise let the agent ask you:

```text
/mattpocock-skills:grill-with-docs Decide <choice>. Compare at least two real options, and write the ADR in docs/adr/ with Considered Options, following docs/adr/README.md.
```

Write an ADR only when the decision is hard to reverse, would surprise a future reader, and had real alternatives. If neither `docs/adr/` nor `GLOSSARY.md` changed by the end, the docs half was skipped: run `/mattpocock-skills:domain-modeling` on the same decision.

When you accept an ADR, set its status to accepted in the file and in `docs/adr/README.md`.

### 5. Design and tasks

```text
/openspec-continue-change <change-name>: write the design.
/openspec-continue-change <change-name>: write the tasks.
```

The design stops if a High impact RAID item is still Open or an ADR it needs is not accepted.

### 6. Review and approve

In a fresh session:

```text
Review openspec/changes/<change-name>/ before I approve it. Run openspec validate <change-name> --strict. Check that proposal, specs, design and tasks agree, that every High impact RAID item it lists is settled and every ADR accepted, that every other Open RAID item has a mitigation in the design or a task that verifies it, and that every scenario can be tested. List problems only; change nothing.
```

If the review finds an open decision, settle it with `/mattpocock-skills:grilling`. Fix the artifacts with `/openspec-update-change`. Then:

```text
Record my approval of <change-name> in its proposal, dated today.
```

An approval lasts until the requirements, scenarios, Decisions or a design decision change. Then Approval goes back to "Not approved", and this step runs again.

### 7. Implement

```text
/openspec-apply-change <change-name>. Use /mattpocock-skills:tdd. Stop and ask me if a task needs something the change does not cover.
```

When a bug survives two fixes:

```text
/mattpocock-skills:diagnosing-bugs <symptom, and the command that shows it>.
```

### 8. Accept

The agent proves the scenarios; you check what tests cannot.

```text
Run lint, type checks and all test suites, and record the results in tasks.md. Then /mattpocock-skills:code-review since main. Spec: openspec/changes/<change-name>/.
```

Then do the manual steps listed in `tasks.md`, use the feature as you would for real, and record the date and result of each manual step in `tasks.md`.

### 9. Archive

```text
/openspec-archive-change <change-name>. Update the RAID items this change closed, and point the PRD's links at the archived specs.
```

## Writing prompts

- Start with the skill, then the goal. One prompt starts one step.
- Name files and IDs, not descriptions: `RAID A3`, `openspec/changes/add-job-entry/`.
- Say where output goes and when to stop.
- Leave out what the agent can find in the repo. Add what only you know: preferences, constraints, what you saw.
- If the answer is wrong, say what is wrong and why, not just "try again".

## Where things live

- Behavior: the change's specs, then `openspec/specs/` once archived.
- Unproven facts, risks, issues and dependencies: `docs/RAID.md`. High impact items must be settled before design.
- Significant architectural decisions: `docs/adr/`, one per file. Never rewrite an accepted ADR; write a new one that supersedes it.
- Implementation decisions for one change: its `design.md`.
- Lasting rules for how pages look and behave: `docs/DESIGN.md`. The values are in `src/app/globals.css`.
- Product decisions and approval: the proposal's Decisions and Approval sections.

## After each milestone

Spend half an hour on these questions, then change this file once:

- Which problems happened that RAID did not list?
- Which step was wasted, and which was missing?
- Which approval should I have refused?
