# Spec Delta

## Purpose

Lets me delete every piece of data the app has stored, in one step, so I can start again from nothing. Single confirmed profile versions cannot be deleted.

## ADDED Requirements

### Requirement: Reset all data
The Settings page SHALL let me delete all the data the app has stored in one action: every profile version and the draft, every uploaded CV file, every job, and every other record or file the app has saved in the `data/` folder. The deleted data MUST NOT remain readable in the database files. Before deleting, the app MUST ask me to confirm, and say what will be deleted and that it cannot be undone. If I cancel, nothing is deleted.

#### Scenario: Confirming a reset
- **WHEN** profile versions, a draft, uploaded CV files and jobs exist, and I confirm a reset
- **THEN** the Profile page shows no profile and no history, the Jobs page lists no jobs, and no uploaded CV file remains in `data/`

#### Scenario: Nothing left in the database files
- **WHEN** a reset has finished
- **THEN** the text of the deleted CVs, profiles and jobs is no longer in the database file or its write-ahead log

#### Scenario: Cancelling a reset
- **WHEN** I start a reset and cancel at the confirmation
- **THEN** the profile versions, the draft, the uploaded CV files and the jobs are unchanged

#### Scenario: First version after a reset
- **WHEN** I confirm a draft after a reset
- **THEN** it is saved as version 1

#### Scenario: Uploading again after a reset
- **WHEN** I reset all data after a profile version was confirmed
- **THEN** the Profile page offers a CV upload again

#### Scenario: Reset during an extraction
- **WHEN** I try to reset while an extraction is running
- **THEN** the app says an extraction is running, and deletes nothing
