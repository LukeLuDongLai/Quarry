# src/core/profile

The candidate profile: extraction, draft, diff and versions.

- `schemas.ts`: `extractedProfileSchema`, the format Claude returns, and `Profile`, the stored format. Each is the only definition of its shape.
- `extract.ts`: the extraction prompt and call.
- `sources.ts`: checks every passage against its CV and turns the extraction into a `Profile`.

Rules:
- Every item keeps its `id` across versions (ADR 0004) and has a source: a CV passage, or entered by me.
- After a change to the prompt or `extractedProfileSchema`, run `npm run smoke:ai`; only a real call proves the rules (RAID A6, A7).
- Work authorisation, levels and skills are never guessed. Do not weaken a rule in the prompt.

Commands: `npm run lint`, `npm run typecheck`, `npx vitest run src/core/profile scripts`.
