---
status: proposed
---

# TypeScript and Next.js for a local web app

Quarry is one TypeScript codebase: a Next.js app with server actions, listening on `127.0.0.1` only with no login, plus the daily pipeline as Node scripts in the same repository. One language runs front to back, the career-ops code is ported into it, and one app holds the job list, pipeline board, CV preview and chat views. Source: [PRD, Architecture and tech stack](../PRD.md#architecture-and-tech-stack).

## Considered Options

The PRD records only the chosen option; the alternatives are listed so the choice can be revisited.

- **Next.js with server actions (chosen).** One process serves pages and runs server code; no separate API layer to keep in step.
- **Separate API server (for example Fastify) and a React single-page app.** Clear split between UI and server, but two apps and an API contract to maintain for one user.
- **Python backend (for example FastAPI).** Strong PDF and text tooling, but career-ops is JavaScript and the UI would still need a second language.

## Consequences

- Server actions are the boundary between UI and server code; there is no public HTTP API.
- Revisit when: the app must be reached from another device, or the pipeline outgrows running as Node scripts.
