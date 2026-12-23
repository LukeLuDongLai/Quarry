# Workflow

How one change goes from idea to merged code, and the prompt to start each step. OpenSpec runs the main line. Matt Pocock skills help at fixed points. RAID and ADRs are the two additions of our own.

## The loop

| Step | Skill | You decide |
| --- | --- | --- |
| 1. Explore | `/openspec-explore` | What the change is for, and what is out of scope |
| 2. Record risks | none | Impact of each RAID item |
| 3. Verify high risks | `/mattpocock-skills:research` or a spike | Whether the results are good enough to go on |
| 4. Record decisions | `/mattpocock-skills:domain-modeling` | Which option to take |
| 5. Propose | `/openspec-propose`, then `/mattpocock-skills:grilling` | Approve the proposal |
| 6. Implement | `/openspec-apply-change` with `/mattpocock-skills:tdd` | Nothing, unless it stops and asks |
| 7. Review and accept | `/mattpocock-skills:code-review`, then your own manual check | Whether it works |
| 8. Archive | `/openspec-archive-change` | Nothing |

Steps 2 to 4 are skipped when the change has no real unknowns or decisions. A small fix can go straight from step 1 to step 5.

## Prompts

Each prompt is short on purpose. Replace `<...>`, and add the details you know at the time.

### 1. Explore

```text
/openspec-explore I want to <goal>. Context: <PRD section, or what exists already>.
```

Ends when you can say in two sentences what the change does and does not do. Explore writes nothing until you say yes.

### 2. Record risks

```text
List the risks, assumptions, issues and dependencies for this change, with impact and likelihood, and the cheapest way to verify each. Add them to docs/RAID.md.
```

Before reading the agent's list, write down your own top three. Compare them afterwards.

### 3. Verify high risks

Facts that live in documentation:

```text
/mattpocock-skills:research <question>. Save the findings in docs/research/. Then update RAID <ID>.
```

Behavior that only running code can show, such as calling the Claude CLI from Node:

```text
Spike for RAID <ID>: <question>. Pass if <observable result>. Write the smallest script that answers it on branch spike/<name>, at most 3 attempts. Do not merge it. Record the result in docs/RAID.md.
```

For a UI or a state model, use `/mattpocock-skills:prototype` instead of a script.

If a result proves an assumption false, go back to step 1.

### 4. Record decisions

```text
/mattpocock-skills:domain-modeling Decide <choice>. Compare at least two real options with trade-offs and recommend one. When I choose, write the ADR in docs/adr/ with Considered Options.
```

Write an ADR only when the decision is hard to reverse, would surprise a future reader, and had real alternatives.

### 5. Propose

```text
/openspec-propose <change-name>: <one-line summary>. RAID: <IDs>. ADR: <numbers>.
```

Then stress-test it in a fresh session:

```text
/mattpocock-skills:grilling Review openspec/changes/<change-name>/ before I approve it.
```

Approve only when every requirement has a scenario you could test, and every task names what it changes.

### 6. Implement

```text
/openspec-apply-change <change-name>. Use /mattpocock-skills:tdd. Stop and ask me if a task needs something the change does not cover.
```

When a bug survives two fixes:

```text
/mattpocock-skills:diagnosing-bugs <symptom, and the command that shows it>.
```

### 7. Review and accept

```text
/mattpocock-skills:code-review since main. Spec: openspec/changes/<change-name>/.
```

Then run the app and check each scenario yourself.

### 8. Archive

```text
/openspec-archive-change <change-name>. Update the RAID items this change closed.
```

## Writing prompts

- Start with the skill, then the goal. One prompt starts one step.
- Name files and IDs, not descriptions: `RAID A3`, `openspec/changes/add-job-entry/`.
- Say where output goes and when to stop.
- Leave out what the agent can find in the repo. Add what only you know: preferences, constraints, what you saw.
- If the answer is wrong, say what is wrong and why, not just "try again".

## RAID and ADR in brief

- `docs/RAID.md` is one table: ID (`R1`, `A1`, `I1`, `D1`), description, impact, likelihood, how to verify, status, evidence. High-impact items must be verified or accepted before step 5.
- `docs/adr/NNNN-title.md` is one decision per file, a few sentences long. Never rewrite an accepted ADR; write a new one that supersedes it.

## After each milestone

Spend half an hour on these questions, then change this file once:

- Which problems happened that RAID did not list?
- Which step was wasted, and which was missing?
- Which approval should I have refused?
