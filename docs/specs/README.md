# Specifications

Specifications state what the product must do: requirements, business rules, limitations and acceptance criteria. They do not describe how it is built. That belongs in the architecture documents and [implementation plans](../plans/README.md).

Until the first spec is approved, requirements are drafted in the [PRD](../PRD.md). A spec overrides the PRD for the area it covers.

## Current specifications

| Spec | Status | Notes |
| ---- | ------ | ----- |
| [M1 Foundation](m1-foundation.md) | Draft | F0 profile from CV, manual job entry, AI engine on the Pro plan. Replaces the PRD's profile section. |

## Conventions

- One file per feature or release: `docs/specs/<feature-slug>.md`. The first one is usually `mvp.md`.
- Start each spec with a metadata block:

  ```markdown
  - Status: Draft | Approved | Implemented | Baseline | Superseded
  - Extends: <spec link> (optional)
  - Supersedes: <spec link and section> (optional)
  - Plan: <plan link> (once one exists)
  ```

- Sections: Purpose, Requirements, Business rules, Limitations, Acceptance criteria. Leave out sections that do not apply.
- A new spec extends earlier specs by default. It lists only the new or changed requirements.
- When a new requirement replaces an earlier one, the new spec names the superseded section in `Supersedes`. Mark that section in the older spec with a one-line note linking the new spec. Do not delete or rewrite the original text.
- When a spec takes over an area of the PRD, replace that PRD section with a link to the spec.
- Precedence: approved or implemented requirements in a newer spec override requirements they supersede. The first spec stays as the historical baseline, and everything in it that is not superseded is still in force.
- Change the status when the state changes: `Approved` before planning starts, `Implemented` once its plan is archived.
