# Prompts for each phase

Copy-paste prompts for each phase of the workflow in [AGENTS_GUIDE.md](AGENTS_GUIDE.md). Replace each `<placeholder>` before sending. Skills are named only where they fit the workflow; the other phases need no skill.

## Conventions

```text
Set up the documentation structure from docs/AGENTS_GUIDE.md: create only the starting files, and keep every project detail as a placeholder. Then walk me through the conventions so I can confirm or change them.
```

## Requirements

```text
Read AGENTS.md. Use the grilling skill to work through the requirements for <feature> with me. Look up facts yourself; put decisions to me. When we agree, write docs/specs/<feature-slug>.md as a Draft from template E, record every risk, assumption, issue and dependency we found in docs/RAID.md from template L, reference their IDs from the spec, and fill the confirmed placeholders in AGENTS.md.
```

## Technical decisions

```text
The spec draft docs/specs/<feature-slug>.md is ready. Use the grilling skill to find the technical decisions it needs. For each, propose at least two real options with their trade-offs and your recommendation. Once I choose, write each as an ADR from template I with Status: Proposed, including Revisit when, add the assumptions behind it to the RAID log, and fill the matching placeholders.
```

## Feasibility gate

Step 1, plan the checks:

```text
List the RAID items with Impact High that docs/specs/<feature-slug>.md references and that are still Open. For each, propose the cheapest check: a documentation link, a question for me, or a spike. For each spike, give the question, pass condition, method (Research or Prototype) and attempt limit. Do not run anything yet.
```

Step 2, after approval:

```text
Run the approved checks. For each spike, create docs/spikes/S<n>-short-title.md from template M before starting.
- Research spikes: use the research skill, and write its findings into that spike file, citing primary sources.
- Prototype spikes about UI or a state model: use the prototype skill. Keep the code on the spike/S<n>-short-title branch, never merge it, and do not fold anything into the product.
- Other prototype spikes, such as API or tool integration: write the smallest script that answers the question, on the spike branch.
Stop at the attempt limit. Then update each item's status and evidence in the RAID log, and tell me whether the spec must change or whether it passes the feasibility gate.
```

## Plan

```text
The spec docs/specs/<feature-slug>.md is Approved. Write docs/plans/<feature-slug>.md from template G, with the acceptance mapping and manual acceptance steps. Then check it against the readiness rules in template F and list anything that fails. Do not implement yet.
```

## Implement

```text
The plan docs/plans/<feature-slug>.md is approved. Implement part <n>. Read the AGENTS.md of each directory you change first. Run lint, type checks and tests, record the Verified line in the plan, and fill any placeholders that are now confirmed. If a replanning trigger fires, stop and tell me instead of working around it.
```

## Replan

```text
A replanning trigger fired: <trigger>. Set the plan to Status: Replanning, record the trigger in its replan log and update the RAID log. Tell me whether the spec's requirements change; if they do, set the spec back to Draft for the feasibility gate. Then propose the revised remaining parts and wait for my approval.
```

## Accept

```text
All parts of docs/plans/<feature-slug>.md are done. Run the agent round of acceptance: every check in the acceptance mapping, and every manual acceptance step you can perform, recording results and evidence in the plan. Fix failures before handing over. When everything you can check passes, walk me through the manual acceptance steps one at a time and record my results.
```

## Close out

```text
The plan docs/plans/<feature-slug>.md is complete. Archive it, set the spec to Implemented, close or carry over its RAID items, write ADRs for any remaining significant decisions, then follow docs/guidelines/ to update the architecture overview and the tutorial.
```

## Each later change

```text
I want to <change>. Check the current specs and the RAID log, then use the grilling skill to work through it with me. Write a new spec that extends the baseline, from template E, and continue from the technical decisions phase.
```

## Review

```text
Review the whole repository against the specs and write the findings to docs/reviews/<version>.md from template J.
```

## Status

```text
List every placeholder still open across the persistent and living documents, grouped by what decision would fill it, and every RAID item with Impact High that is still Open.
```
