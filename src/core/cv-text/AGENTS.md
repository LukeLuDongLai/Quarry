# src/core/cv-text

`extract.ts` reads the text of a PDF (unpdf, lines rebuilt from the text items) or DOCX (mammoth), and adds the addresses behind linked words at the end.

- The stored text, the text sent to Claude and the text passages are checked against are the same.
- Never show the libraries' own error messages; they can quote the file.
- The CVs in `test-fixtures/` are made up. Their HTML sources are in `test-fixtures/source/`: the PDF is printed with Chromium, the DOCX is made with macOS `textutil`, which drops link addresses, so its hyperlink was added to the file afterwards. The password-protected files are encrypted copies. Never add a real CV.

Commands: `npm run lint`, `npm run typecheck`, `npx vitest run src/core/cv-text`.
