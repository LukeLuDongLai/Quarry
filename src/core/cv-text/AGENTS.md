# src/core/cv-text

`extract.ts` reads the text of a PDF (unpdf, lines rebuilt from the text items) or DOCX (mammoth).

- The stored text, the text sent to Claude and the text passages are checked against are the same.
- Never show the libraries' own error messages; they can quote the file.
- The CVs in `test-fixtures/` are made up. Their HTML sources are in `test-fixtures/source/`: the PDF is printed with Chromium, the DOCX is made with macOS `textutil`. Never add a real CV.

Commands: `npm run lint`, `npm run typecheck`, `npx vitest run src/core/cv-text`.
