# Spec Delta

## Purpose

The single path through which the app calls Claude on my Pro plan, with every result checked against a fixed format and failures reported without spending more quota.

## ADDED Requirements

### Requirement: Claude on my Pro plan
AI calls SHALL run through the Claude Code CLI signed in with my Claude Pro plan. No API key MUST be needed.

#### Scenario: No API key configured
- **WHEN** no Anthropic API key is set anywhere in the app's configuration and the CLI is signed in with my Pro plan
- **THEN** a profile extraction completes

### Requirement: Results match a fixed format
Every AI result SHALL be checked against the fixed format for its task before anything is saved. A result that does not match MUST be rejected, and nothing from it saved.

#### Scenario: Extraction output in the wrong format
- **WHEN** an extraction returns output that does not match the profile format
- **THEN** the upload shows an error, offers a retry and saves no draft

### Requirement: Failed calls save nothing
When an AI call fails, the app SHALL show what happened and offer a manual retry. The retry MUST use the files I already chose, as long as I have not reloaded or left the page. A call that runs longer than 5 minutes MUST be stopped and counts as failed. A failed call MUST save nothing.

#### Scenario: The CLI fails
- **WHEN** the call to Claude fails during an extraction
- **THEN** the app shows what happened, offers a retry and saves no draft

#### Scenario: Retrying with the same files
- **WHEN** an extraction failed and I choose to retry on the same page
- **THEN** the app starts a new extraction from the same files, without asking me to choose them again

#### Scenario: A call that takes too long
- **WHEN** a call to Claude has run for 5 minutes
- **THEN** the app stops it, shows it as failed and saves no draft

#### Scenario: Claude Code cannot be used
- **WHEN** the Claude Code CLI is not installed or not signed in
- **THEN** the app says which of the two it is and saves no draft

### Requirement: Usage limit
When Claude reports a usage limit, the app SHALL say so and ask me to try later. The manual retry stays available, but the app MUST NOT retry by itself.

#### Scenario: Usage limit reached
- **WHEN** Claude reports a usage limit during an extraction
- **THEN** the app shows the usage-limit message and makes no further call

### Requirement: Tests never call Claude
Repeatable tests SHALL make no call to Claude. A separate, opt-in smoke check SHALL extract a profile from a real CV through the Claude Code CLI. Without a CV, it SHALL use made-up CVs and check the extraction rules that only a real call can prove.

#### Scenario: Running the test suite
- **WHEN** I run the repeatable test suite
- **THEN** it passes without calling the Claude Code CLI

#### Scenario: Running the smoke check
- **WHEN** I run the opt-in smoke check with a real CV
- **THEN** it extracts a profile through the Claude Code CLI and reports whether the result matches the profile format

#### Scenario: Running the smoke check on the made-up CVs
- **WHEN** I run the smoke check without naming a CV
- **THEN** it extracts one profile from two made-up CVs and reports pass or fail for each extraction rule
