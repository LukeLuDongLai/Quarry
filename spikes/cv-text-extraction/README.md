# Spike: text extraction from my PDF CV (RAID A5)

Question: does text extracted from my CV keep the reading order and wording well enough to quote passages from it?

Answer for PDF: yes. The DOCX half was not tested, because only a PDF CV exists.

## Run

```sh
npm install
node extract.mjs <cv.pdf> <out-dir>
```

The script writes two files to `<out-dir>`: unpdf's `extractText` output, and lines rebuilt from the pdf.js text items using `hasEOL`. Point `<out-dir>` inside `data/`, which is not committed. The CV and its text never go into this branch.

## Result (2026-12-27, Node v24.22.3, unpdf 3.1.0)

One CV: 2 pages, single column, made with a word processor. 3,563 characters in 53 lines.

| Check | Result |
| --- | --- |
| Section order matches the document (Summary, Technical skills, Projects, Experience, Education, Publications and awards) | Pass |
| Order inside sections: each entry's title line, then its bullets; right-aligned dates stay on the title line | Pass |
| No words split or merged; no hyphenation breaks | Pass. Checked by eye against the rendered pages, and no line ends in a hyphen. |
| Both methods give the same text | Pass. `extractText` and the rebuilt lines have the same words in the same order. Only the line breaks differ. |
| Spanish accents kept | Not tested: the CV has no Spanish text |

## Notes for the passage check (A4)

- Lines break inside sentences where the PDF wraps, for example "test" and "automation" on two lines. Passages from Claude will not keep these breaks, so matching must treat any run of whitespace as one space.
- The text keeps typographic characters: en dash `–` in date ranges, bullets `•`, and curly quotes `“ ”`. Claude may return a hyphen or straight quotes instead, so matching should fold these characters, or the prompt should ask for exact characters.
- Use the rebuilt lines (`hasEOL`) as the stored CV text: they keep one line per visual line, which makes passages easier to show in the review form.
