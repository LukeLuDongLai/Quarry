# Spec Delta

## Purpose

Defines how every page uses the window, so that a long profile, draft or job list never becomes one long page. What each page shows is defined by the capability that owns it.

## ADDED Requirements

### Requirement: Areas scroll on their own
On a window at least 1024 pixels wide, a page SHALL fill the window without scrolling itself. The sidebar, the main area and the pane MUST each scroll on their own when their content does not fit.

#### Scenario: A long job list
- **WHEN** 40 jobs are stored and I scroll to the last one
- **THEN** the sidebar, the page title and the table header stay in view

#### Scenario: A long section beside a long CV
- **WHEN** I scroll the main area of the Profile page while the CV pane is open
- **THEN** the CV pane keeps its position

### Requirement: Sidebar on every page
Every page SHALL show a sidebar with links to Profile, Jobs and Settings, and mark the page I am on.

#### Scenario: Going to another page
- **WHEN** I choose Jobs in the sidebar of the Profile page
- **THEN** the Jobs page opens and its link is marked as the current page

### Requirement: Usable with the keyboard
Everything that can be done with the mouse SHALL be possible with the keyboard, and the element that has the focus MUST be visible.

#### Scenario: Opening and closing the pane with the keyboard
- **WHEN** I move to a job in the table with Tab, press Enter, move to "Close" and press Enter
- **THEN** the job opens in the pane, and then the pane closes

### Requirement: Only the pane moves
The pane SHALL slide in when I open it. Nothing else on a page moves by itself, and when the system asks for reduced motion the pane MUST appear without sliding.

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion and I open the pane
- **THEN** the pane is shown at once, with no animation

### Requirement: Narrow windows
On a window narrower than 1024 pixels, the sidebar, the main area and the pane SHALL stack below each other, and no page may need sideways scrolling. Choosing a job, or an item of the Profile page, MUST then go to the pane, and closing the pane MUST go back to it.

#### Scenario: Half of a small screen
- **WHEN** I open the Profile page in a window 720 pixels wide
- **THEN** the sidebar is above the main area, and the page has no sideways scrolling

#### Scenario: Opening a job far down the list
- **WHEN** I choose the 20th job in a window 900 pixels wide, and then choose "Close"
- **THEN** the page first goes to the job's details, and then back to that job in the table
