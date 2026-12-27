# Spec Delta

## Purpose

Lets me delete every piece of data the app has stored, in one step, so I can start again from nothing. Single confirmed profile versions cannot be deleted.

## ADDED Requirements

### Requirement: Reset all data
The Settings page SHALL let me delete all the data the app has stored in one action: every profile version and the draft, every uploaded CV file, every job, and every other record or file the app has saved in the `data/` folder. Before deleting, the app MUST ask me to confirm, and say what will be deleted and that it cannot be undone. If I cancel, nothing is deleted.

#### Scenario: Confirming a reset
- **WHEN** profile versions, a draft, uploaded CV files and jobs exist, and I confirm a reset
- **THEN** the Profile page shows no profile and no history, the Jobs page lists no jobs, and no uploaded CV file remains in `data/`

#### Scenario: Cancelling a reset
- **WHEN** I start a reset and cancel at the confirmation
- **THEN** the profile versions, the draft, the uploaded CV files and the jobs are unchanged

#### Scenario: First version after a reset
- **WHEN** I confirm a draft after a reset
- **THEN** it is saved as version 1

#### Scenario: Uploading a CV again after a reset
- **WHEN** after a reset I upload a CV that was in a confirmed version before it
- **THEN** the app extracts a draft from it instead of saying it is already uploaded
