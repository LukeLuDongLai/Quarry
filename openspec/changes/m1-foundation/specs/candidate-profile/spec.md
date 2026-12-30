# Spec Delta

## Purpose

Turns my CVs into a structured, versioned profile that I check and confirm, with a source for every field. Later features read only the current confirmed profile.

## ADDED Requirements

### Requirement: Upload CVs
The Profile page SHALL let me upload one or more CV files at once, each as PDF or DOCX and written in English, while no profile version is confirmed and no draft exists. Once a version is confirmed, the app MUST NOT offer a CV upload: I change the profile by editing it, or start again by resetting all data. Uploaded files MUST be stored on this Mac in the `data/` folder.

#### Scenario: Uploading a PDF and a DOCX together
- **WHEN** I upload a PDF CV and a DOCX CV in one upload
- **THEN** the app creates one draft profile from both files

#### Scenario: No upload after a confirmed version
- **WHEN** a profile version is confirmed and I open the Profile page
- **THEN** the page offers no CV upload and offers to edit the profile

### Requirement: Choose files in several steps
Before an upload, each choice of files MUST add to the files already chosen, so that I can take them from different folders. The form SHALL list every chosen file and let me remove each one.

#### Scenario: Choosing files in several steps
- **WHEN** I choose one CV and then choose another
- **THEN** the form lists both files, and the upload sends both

#### Scenario: Removing a chosen file
- **WHEN** I have chosen two CVs and remove one of them
- **THEN** the form lists only the other file, and the upload sends only that file

### Requirement: Reject files that cannot be used
The files of one upload are accepted or rejected together. The app MUST reject the upload, without calling Claude, when any file is not a PDF or DOCX, is damaged or password-protected, or holds no text, such as a scanned PDF, and when the files are larger than 10 MB in total. The message names each rejected file and the reason.

#### Scenario: Uploading an unsupported file
- **WHEN** I upload a file that is neither PDF nor DOCX
- **THEN** the app rejects it, says which formats it accepts, and creates no draft

#### Scenario: One bad file among good ones
- **WHEN** I upload a readable PDF CV together with a file of an unsupported format
- **THEN** the app rejects the whole upload, names the unsupported file, creates no draft and makes no call to Claude

#### Scenario: A file that cannot be read
- **WHEN** I upload a PDF or DOCX that is damaged, is password-protected or holds no text
- **THEN** the app names the file and the reason, creates no draft and makes no call to Claude

#### Scenario: An upload over the size limit
- **WHEN** I choose files larger than 10 MB in total
- **THEN** the app says the limit is 10 MB, and sends nothing

### Requirement: Show that an extraction is running
While an extraction runs, the upload form SHALL show that it is running and for how many seconds, and MUST NOT accept another submission.

#### Scenario: Waiting for an extraction
- **WHEN** I upload a CV and the extraction is still running
- **THEN** the form shows a progress message with the elapsed seconds, and cannot be submitted again

### Requirement: Extract a draft profile with sources
Claude SHALL extract a draft profile from the uploaded CVs with these fields: contact details and links, including the web or mail address behind a linked word, education with details such as a GPA, experience, projects, publications and awards, hard skills, soft skills and languages. Each extracted field MUST show the CV passage it came from and the file that holds it. The draft combines all uploaded CVs, and MUST list an item that several CVs state only once.

#### Scenario: Every extracted field shows its source
- **WHEN** extraction from a PDF CV and a DOCX CV finishes
- **THEN** every field in the draft shows its CV passage and the name of its file

#### Scenario: A linked word
- **WHEN** the CV shows the word "LinkedIn" as a link and does not print its address
- **THEN** the draft holds the address as a contact detail, with its source

#### Scenario: Publications, awards and GPA
- **WHEN** the CV lists a publication, an award and a GPA
- **THEN** the draft holds the publication and the award as separate items, and the GPA in the details of its education entry

#### Scenario: A hard skill named only in a project
- **WHEN** a project mentions SQLite and the CV's skills section does not
- **THEN** the draft lists SQLite as a hard skill, with the passage that names it

#### Scenario: The same experience in two CVs
- **WHEN** two uploaded CVs describe the same job, each with one highlight the other lacks
- **THEN** the draft lists the job once with both highlights, each showing the file it came from

### Requirement: Details the CV states
When the CV states my work authorisation or a language level, Claude SHALL extract it with its CV passage and file. A language level is extracted only when the CV states it on the scale none, A2, B1, B2, C1, native; a level stated in other words, such as "fluent", is left empty for me to choose.

#### Scenario: Work authorisation stated in the CV
- **WHEN** the CV states my work authorisation
- **THEN** the draft holds it as written, with its CV passage and file

#### Scenario: Language level in other words
- **WHEN** the CV says I speak Spanish "fluently"
- **THEN** the draft lists Spanish with its passage, and its level is empty

### Requirement: Passages are checked against the CV
The app SHALL check each extracted field's passage against the text of the file it names. A field whose passage is not found in that text MUST be marked "passage not found in CV" in the review form, and I can keep, edit or delete it. A passage counts as found only as whole words: "Java" is not found in "JavaScript", nor "C" in "C++" or "C#". An empty passage is never found.

#### Scenario: Passage not found
- **WHEN** extraction returns a field whose passage does not appear in the text of its file
- **THEN** the review form marks that field "passage not found in CV" and lets me keep, edit or delete it

#### Scenario: Passage only inside a longer word
- **WHEN** extraction returns the skill "Java" with the passage "Java", and the CV contains only "JavaScript"
- **THEN** the review form marks it "passage not found in CV"

#### Scenario: Every passage found
- **WHEN** every passage appears in the text of its file
- **THEN** no field is marked

### Requirement: Nothing is used before I confirm it
A draft SHALL NOT become the current profile until I confirm it. Only the latest confirmed version is the current profile, and later features MUST read only the current profile.

#### Scenario: Draft waiting for review
- **WHEN** a draft exists and I have not confirmed it
- **THEN** the Profile page shows the previous version as current, or no profile if none exists

### Requirement: One draft at a time
At most one draft SHALL exist at a time. While a draft exists, the Profile page MUST offer to continue or discard it, and MUST NOT offer a CV upload or a new edit. An upload or edit started from an outdated page MUST be refused, and so MUST saving or confirming from a page that was opened for an earlier draft. While an extraction runs, the app MUST NOT start another one.

#### Scenario: Opening the Profile page while a draft exists
- **WHEN** a draft exists and I open the Profile page
- **THEN** it offers to continue or discard the draft, and offers no upload and no new edit

#### Scenario: Starting from an outdated page
- **WHEN** a draft exists and I submit an upload or start an edit from a page opened before it
- **THEN** the app says a draft exists, keeps it unchanged and makes no call to Claude

#### Scenario: Saving a review form of an earlier draft
- **WHEN** I discard a draft, upload another CV, and then save the review form of the first draft from another tab
- **THEN** the app says that draft no longer exists, and keeps the new draft unchanged

#### Scenario: Confirming from the page of an earlier draft
- **WHEN** I discard a draft, upload another CV, and then confirm from the first draft's page in another tab
- **THEN** the app says that draft no longer exists, creates no version, and keeps the new draft unchanged

#### Scenario: Uploading in a second tab during an extraction
- **WHEN** an extraction is running and I upload a CV in another tab
- **THEN** the app says an extraction is already running, and makes no second call to Claude

### Requirement: Review and edit a draft
The review form SHALL let me edit, add and delete any field of a draft, and move a skill between hard skills and soft skills.

#### Scenario: Moving a skill
- **WHEN** I move "teamwork" from hard skills to soft skills in a draft
- **THEN** the draft lists it under soft skills only

#### Scenario: Deleting a field
- **WHEN** I delete an extracted project from a draft
- **THEN** the draft no longer contains that project

### Requirement: Field sources follow my edits
Each item SHALL keep its source: the CV passage and file it came from, or "entered by me". An item is one contact detail, education entry, experience or project heading (title, organisation and dates), highlight, publication or award, skill, language or work authorisation. An item I add, or an extracted item in which I change any value, MUST have the source "entered by me". A language level has its own source, separate from its language.

#### Scenario: Editing an extracted item
- **WHEN** I change the text of an extracted item and confirm the draft
- **THEN** the item's source is "entered by me", and the change appears in the diff for the new version

#### Scenario: Editing one highlight
- **WHEN** I edit one highlight of an extracted experience and confirm the draft
- **THEN** only that highlight's source is "entered by me"; the heading, the other highlights and the earlier version are unchanged

#### Scenario: Adding a level to an extracted language
- **WHEN** the CV lists Spanish without a level and I set it to B2
- **THEN** Spanish keeps its CV passage and file, and the level's source is "entered by me"

#### Scenario: Adding an item
- **WHEN** I add a skill that no CV mentions
- **THEN** the skill's source is "entered by me"

### Requirement: Details a CV rarely states
The review form SHALL let me enter or change work authorisation, language levels, salary floor and notes on the career gap. Language levels use the scale none, A2, B1, B2, C1, native. Salary floor is in gross euros per year. Work authorisation is free text.

#### Scenario: Default work authorisation
- **WHEN** the CV does not state my work authorisation
- **THEN** the draft's work authorisation starts as "Right to work in Spain, no sponsorship needed" with the source "entered by me", which I can edit

#### Scenario: Language level outside the scale
- **WHEN** I try to set a language level that is not none, A2, B1, B2, C1 or native
- **THEN** the form does not accept it

### Requirement: Confirm a draft as a new version
Confirming a draft SHALL save it as a new profile version. Before I confirm, the app MUST show the fields added, removed and changed against the current version. Version numbers start at 1 and only increase; after a reset of all data they start at 1 again.

#### Scenario: Confirming the first draft
- **WHEN** no profile exists and I confirm a draft
- **THEN** the app saves it as version 1 and it becomes the current profile

#### Scenario: Confirming a later draft
- **WHEN** version N is current and I review a draft
- **THEN** the app shows the fields added, removed and changed against version N, and confirming saves version N+1

### Requirement: Confirmed versions never change
A confirmed version SHALL NOT be changed. It SHALL NOT be deleted on its own; only a reset of all data deletes it.

#### Scenario: Editing after confirmation
- **WHEN** I edit the current profile after version N is confirmed
- **THEN** version N stays as it was, and my edits go into a new draft

#### Scenario: No deleting a single version
- **WHEN** I view the current profile version or the list of earlier versions
- **THEN** the app offers no way to delete a single version

### Requirement: Discard a draft
The app SHALL let me discard a draft. Discarding MUST leave the current version unchanged.

#### Scenario: Discarding
- **WHEN** I discard a draft
- **THEN** the draft is gone and the current version is unchanged

#### Scenario: Discarding an uploaded draft
- **WHEN** I discard a draft created from an upload
- **THEN** its CV files and their extracted text are deleted

### Requirement: Edit without a new CV
The app SHALL let me edit the current profile without uploading a CV. This opens a draft based on the current version, which follows the same review and confirmation steps.

#### Scenario: Starting an edit
- **WHEN** I choose to edit the current profile
- **THEN** the app opens a draft with the current version's fields and sources

### Requirement: Profile history
The Profile page SHALL show the current version, the list of earlier versions with their confirmation dates, and the CV files each version came from. Earlier versions are only listed; the page does not open their contents.

#### Scenario: Viewing history
- **WHEN** versions 1 and 2 are confirmed and I open the Profile page
- **THEN** it shows version 2 as current, version 1 with its confirmation date, and the CV files of each
