---
status: accepted
---

# TypeScript and Next.js for a local web app

Quarry is one TypeScript codebase: a Next.js app with server actions, listening on `127.0.0.1` only with no login, plus the daily pipeline as Node scripts in the same repository. Agents write most of the code, and I know both TypeScript and Python only at a basic level, so my own skills do not decide the language. career-ops, the source of the job-source adapters, dedup, liveness checks and PDF build, is JavaScript, so TypeScript lets that code be ported with little rewriting. One language then runs front to back, and one app holds the job list, pipeline board, CV preview and chat views. Source: [PRD, Architecture and tech stack](../PRD.md#architecture-and-tech-stack).

## Considered Options

The PRD records only the chosen option; the alternatives are listed so the choice can be revisited.

- **Next.js with server actions (chosen).** One process serves pages and runs server code, and server actions replace a hand-written API layer. Agents write Next.js reliably. The cost is weight: much of the framework (server components, caching, build modes) serves public sites that a single local user does not need, and actions that take tens of seconds, such as CV generation, fit the request-response model poorly.
- **Vite with React for the UI and a small Hono server.** Lighter and easier to follow, with no framework rules to learn, but a thin HTTP API between UI and server to write and keep in step.
- **Separate API server (for example Fastify) and a React single-page app.** Clear split between UI and server, but two apps and an API contract to maintain for one user.
- **Python backend (for example FastAPI).** Strong PDF and text tooling, but the career-ops code would be rewritten instead of ported, and the UI would still need a second language.

## Consequences

- Server actions are the boundary between UI and server code; there is no public HTTP API.
- Business logic lives in shared TypeScript modules that do not depend on Next.js. Server actions and the daily pipeline both call these modules; an action adds only Next.js concerns such as revalidating a page.
- Revisit when: the app must be reached from another device, or the pipeline outgrows running as Node scripts.
