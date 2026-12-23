# RAID log

Risks, assumptions, issues and dependencies that affect the project. Each item lives only here: OpenSpec changes and ADRs reference it by ID.

| ID | Type | Description | Impact | Likelihood | Verify or mitigate | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A1 | Assumption | The Next.js server can run `claude -p --output-format json` without a terminal, on my Pro login, and get back a result the engine can validate against a schema. | High | Low | Spike: call the CLI from a Node script with a small schema | Open | |
| A2 | Assumption | Anthropic's terms allow calling Claude Code non-interactively from my own local app on a Claude Pro subscription. | High | Low | Read Anthropic's consumer terms and the Claude Code documentation | Open | |
| A3 | Assumption | When the Pro usage limit is reached, `claude -p` reports it in a form the engine can tell apart from other failures (exit code, error field or message). | Medium | Medium | Read the Claude Code documentation; confirm in the A1 spike if it is not documented | Open | |
| A4 | Assumption | The CV passage Claude returns for each extracted field is verbatim text from the CV, so the app can check it against the extracted text. | High | Medium | Spike: extract a profile from my real CVs and match every passage against the CV text | Open | |
| A5 | Assumption | Text extracted from my PDF and DOCX CVs keeps the reading order and wording well enough to quote passages from it. | High | Medium | Spike: extract text from my real CVs with a candidate PDF and DOCX library and compare it with the documents | Open | |
| R1 | Risk | One extraction call over several CVs takes long enough, or returns enough output, that the CLI call fails or the page appears to hang. | Medium | Low | Measure duration and output size in the A4 spike; show progress while the call runs | Open | |

## Conventions

- ID prefixes: `R` risk, `A` assumption, `I` issue, `D` dependency. Number each type in sequence. Never reuse or renumber an ID.
- Description: one or two sentences that can be shown true or false.
- Impact: `High` if it would change requirements, the architecture or more than one task group. `Medium` if it would change one task group. `Low` otherwise.
- Likelihood: `High`, `Medium` or `Low`. An issue has already happened: write `-`.
- Verify or mitigate: the cheapest check that settles it (read the docs, ask me, or a spike), or the mitigation for a risk that cannot be removed.
- Status: `Open`, `Validated`, `Invalidated`, `Mitigated`, `Accepted` (I chose to live with it, with the date) or `Resolved`.
- An item leaves `Open` only with evidence: a link to research notes, a spike result, an ADR, a test or external documentation.
- Settled means `Validated`, `Mitigated`, `Accepted` or `Resolved`. An `Invalidated` item is settled only once its Evidence links the spec, design or ADR revision it caused.
- A change's design is not written, and the change is not implemented, while a `High` impact item it lists is not settled.
- A `Medium` or `Low` impact item may stay `Open` through a change if the design names its mitigation or a task verifies it. Items still `Open` when the change is archived stay in this log.
