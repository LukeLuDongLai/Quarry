# Spec Delta

## MODIFIED Requirements

### Requirement: Extract a draft profile with sources
Claude SHALL extract a draft profile from the uploaded CVs with these fields: contact details and links, including the web or mail address behind a linked word, education with details such as a GPA, experience, projects, publications and awards, hard skills, soft skills and languages. When I choose an extracted field, the page MUST show the CV passage it came from and the file that holds it. The draft combines all uploaded CVs, and MUST list an item that several CVs state only once.

#### Scenario: Every extracted field shows its source
- **WHEN** extraction from a PDF CV and a DOCX CV finishes and I choose any field in the draft
- **THEN** the page shows that field's CV passage and the name of its file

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
- **THEN** the draft lists the job once with both highlights, and choosing a highlight shows the file it came from

### Requirement: Profile history
The Profile page SHALL show the current version, the list of earlier versions with their confirmation dates, and the CV files each version came from. The earlier versions MUST be folded away at first, under a line that says how many there are and opens and closes the list. Without earlier versions there is no such line. Earlier versions are only listed; the page does not open their contents.

#### Scenario: Viewing history
- **WHEN** versions 1 and 2 are confirmed and I open the Profile page
- **THEN** it shows version 2 as current with its confirmation date and CV files, and "1 earlier version"

#### Scenario: Opening the earlier versions
- **WHEN** I choose "1 earlier version"
- **THEN** the page also shows version 1 with its confirmation date and CV files

## ADDED Requirements

### Requirement: One section at a time
The Profile page SHALL show the current version one section at a time. The sidebar lists every section with its number of items and marks the one that is shown.

#### Scenario: Choosing a section
- **WHEN** the current version has 19 hard skills and I choose "Hard skills" in the sidebar
- **THEN** the sidebar shows 19 beside "Hard skills", and the main area shows the hard skills and no other section

### Requirement: CV pane
The Profile page and the review form SHALL have a pane with the extracted text of the CV files, which I can open and close. It is closed at first on the Profile page and open at first in the review form. While it is closed, every item with a source MUST show its source beside or below it. On the Profile page, a highlight from the same file as its heading may leave the file out when its passage was found.

#### Scenario: Closing and opening the pane
- **WHEN** I close the CV pane in the review form and then choose "Show CV"
- **THEN** the pane is gone after the first step, and shows the CV again after the second

#### Scenario: Sources while the pane is closed
- **WHEN** the CV pane is closed on the Profile page
- **THEN** every item with a source shows its file, or "entered by me", and its passage when that differs from the item's own text

#### Scenario: Highlights from the file of their heading
- **WHEN** the CV pane is closed on the Profile page, and an experience from "cv.pdf" has one highlight from "cv.pdf" and one from "cv.docx", both found
- **THEN** the heading shows "cv.pdf", the first highlight shows no file, and the second shows "cv.docx"

### Requirement: Go to the passage of an item
Choosing an item with a CV source SHALL show that item's file in the CV pane, scroll to its passage and mark it. On the Profile page this also opens the pane. A passage the app counts as found MUST be marked in the text, also when it differs from the CV only in line breaks, bullets, dashes or quotation marks.

#### Scenario: Items from two files
- **WHEN** I choose an item from a PDF CV and then an item from a DOCX CV
- **THEN** the pane first shows the PDF's text with the first passage marked, then the DOCX's text with the second passage marked

#### Scenario: A passage across a line break
- **WHEN** I choose a highlight that runs over two lines in the CV
- **THEN** the whole highlight is marked in both lines

#### Scenario: Switching the file by hand
- **WHEN** I switch the pane to another file and then choose an item
- **THEN** the pane shows the item's file again

#### Scenario: An item without a passage to show
- **WHEN** I choose an item that is "entered by me", or whose passage was not found
- **THEN** the pane says so and marks nothing

### Requirement: Fold the sections of a draft
The review form SHALL show the sections of a draft as headings that open and close, one open at a time. A section MUST say how many of its passages were not found in the CV, also while it is closed. Closing a section MUST keep my edits in it.

#### Scenario: A passage not found in a closed section
- **WHEN** one hard skill has a passage that is not in the CV and the "Hard skills" section is closed
- **THEN** its heading says "1 not found in CV"

#### Scenario: Edits in a closed section
- **WHEN** I edit an experience, open "Projects", and save the draft
- **THEN** the saved draft holds my edit

### Requirement: Items without text are not saved
The review form SHALL refuse to save a draft while an item has no text in its first field, open the section that holds the item, and move to the empty field.

#### Scenario: An empty item in a closed section
- **WHEN** I add a hard skill, leave it empty, open another section and save
- **THEN** nothing is saved, the "Hard skills" section opens, and the empty field has the focus
