# Spec Delta

## ADDED Requirements

### Requirement: Open a job
The Jobs page SHALL list the jobs in a table with title, company, work mode, location and the date added, the newest first. Choosing a job MUST show all its stored details and its JD text in the pane, and mark the job in the table. While the pane is open, or in a window narrower than 640 pixels, the table may leave out the location and the date. While the pane is open beside it in a window at most 1200 pixels wide, it may also leave out the work mode.

#### Scenario: Opening a job
- **WHEN** I choose a job in the table
- **THEN** the pane shows its title, company, location, work mode, URL if it has one, source, date added, profile version and JD text

#### Scenario: Opening another job
- **WHEN** a job is open and I choose another one
- **THEN** the pane shows the other job, and only that job is marked in the table

#### Scenario: No jobs
- **WHEN** no job is stored
- **THEN** the page says there are no jobs yet and offers to add one

### Requirement: Add a job in the pane
"Add a job" SHALL open the form in the pane. After a job is added, the pane MUST show the stored job. Until then, closing the form or opening a job MUST keep what I entered, as long as I stay on the page.

#### Scenario: After adding a job
- **WHEN** I add a job
- **THEN** it is the first row of the table, the pane shows its details, and the form is empty when I open it again

#### Scenario: Looking at a job while filling in the form
- **WHEN** I paste a JD text into the form, open a stored job, and choose "Add a job" again
- **THEN** the form still holds the JD text
