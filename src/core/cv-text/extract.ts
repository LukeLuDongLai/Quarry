import mammoth from "mammoth";
import { getDocumentProxy } from "unpdf";

export type CvText = { ok: true; text: string } | { ok: false; reason: string };

/** Reads the text of a PDF or DOCX. The reason completes a sentence that starts with the file name. */
export async function extractCvText(file: { name: string; bytes: Uint8Array }): Promise<CvText> {
  const extension = file.name.toLowerCase().match(/\.(pdf|docx)$/)?.[1];
  if (!extension) return { ok: false, reason: "is not a PDF or DOCX file" };
  try {
    const text = extension === "pdf" ? await pdfText(file.bytes) : await docxText(file.bytes);
    return text.trim() ? { ok: true, text } : { ok: false, reason: "holds no text; it may be a scan" };
  } catch (error) {
    // The library's own message is not shown: it can quote the file.
    return error instanceof Error && error.name === "PasswordException"
      ? { ok: false, reason: "is password-protected" }
      : { ok: false, reason: "is damaged and cannot be read" };
  }
}

/** Rebuilds the lines as the PDF shows them, one page after the other. */
async function pdfText(bytes: Uint8Array): Promise<string> {
  // pdf.js takes ownership of the bytes it gets, so it gets a copy.
  const pdf = await getDocumentProxy(bytes.slice(), { verbosity: 0 });
  const pages: string[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const { items } = await (await pdf.getPage(number)).getTextContent();
    pages.push(items.map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : "")).join(""));
  }
  return pages.join("\n");
}

async function docxText(bytes: Uint8Array): Promise<string> {
  return (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value;
}
