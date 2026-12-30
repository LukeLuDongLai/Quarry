# Design

How every page of Quarry looks and behaves on screen. The look is minimalist and close to Notion: little decoration, clear type, one accent color.

The values (colors, sizes, fonts, radii, shadows) are only in the variables at the top of [globals.css](../src/app/globals.css). This file names the variables and never repeats a value. The prototype these rules come from is on the local branch `prototype/ui-layout`.

## Layout

- The page itself does not scroll. A sidebar, a main area and, when needed, a pane fill the window, and each scrolls on its own. A soft edge shows that there is more to scroll.
- The sidebar holds the pages and, on Profile, its sections. The main area shows one section at a time. A draft shows its sections as headings that open one at a time.
- Lists are in the main area. The details of one item open in the pane on the right, and the pane can be closed.
- Content sits on white cards (`--card`) on the page background (`--ground`). The sidebar keeps its own color (`--sidebar`).
- One card holds one thing: a job, a degree, a table. One-line items, such as skills, share a card. Never put a card inside a card.
- On a narrow window the sidebar, main area and pane stack, and the page scrolls. Opening an item then goes to the pane, and closing the pane goes back to the item.
- A table leaves out its least important columns before it breaks words or scrolls sideways. The pane shows them.

## Type

- `--font-app` is for everything the app says. `--font-quote` is only for text quoted from a CV or a job post, so the two are never confused.
- Body text is `--text-body`. Use the other `--text-*` sizes by role, as named in `globals.css`, and add no sizes in between.
- Bold is for page titles, section names, item titles, table headers, and the page or file that is selected. Titles inside table rows are not bold.
- Sentence case everywhere. No all-caps labels.

## Color

- `--accent` is for the selected section, the main button and links. `--accent-wash` marks the chosen item, and `--mark` its passage in the CV. At most one main button per area.
- `--warning` is only for something to check, such as a passage not found in the CV. `--danger` is only for deleting and errors.
- Never show a state by color alone; say it in words too.

## Behavior

- Choosing an item switches the pane to its file, scrolls to its passage and marks it. On Profile and Jobs it also opens the pane. In a draft it does not: there I choose an item by typing in it.
- A draft's fields look like text until the pointer or the focus is on them. "Delete" shows on that item only, in room kept free for it. Items in a row, such as skills, keep that room on a line below the row.
- The only motion is the pane sliding in when it is opened. It is off when the system asks for reduced motion.
- Everything works with the keyboard, and the focus is always visible.
- A button names what it does ("Save draft", not "Submit"). An error says what went wrong and what to do next.

## Changing the design

Reuse a variable and a pattern that exist before adding one. If a page needs something these rules do not cover, or cover wrongly, change this file in the same change as the page.
