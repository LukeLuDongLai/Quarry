import mammoth from "mammoth";
import { getDocumentProxy } from "unpdf";

type Link = { label: string; url: string };
export type CvText = { ok: true; text: string } | { ok: false; reason: string };

/** Reads the text of a PDF or DOCX. The reason completes a sentence that starts with the file name. */
export async function extractCvText(file: { name: string; bytes: Uint8Array }): Promise<CvText> {
  const extension = file.name.toLowerCase().match(/\.(pdf|docx)$/)?.[1];
  if (!extension) return { ok: false, reason: "is not a PDF or DOCX file" };
  try {
    const { text, links } = extension === "pdf" ? await readPdf(file.bytes) : await readDocx(file.bytes);
    return text.trim() ? { ok: true, text: withLinks(text, links) } : { ok: false, reason: "holds no text; it may be a scan" };
  } catch (error) {
    // The library's own message is not shown: it can quote the file.
    return (error instanceof Error && error.name === "PasswordException") || isEncryptedOffice(file.bytes)
      ? { ok: false, reason: "is password-protected" }
      : { ok: false, reason: "is damaged and cannot be read" };
  }
}

/** Office stores a password-protected DOCX in another container, with the content in a stream of this name. */
function isEncryptedOffice(bytes: Uint8Array): boolean {
  return Buffer.from(bytes).includes("EncryptedPackage", 0, "utf16le");
}

/** Adds the web and mail addresses behind linked words that the text does not print. They come last, so the CV's own lines stay as they are. */
export function withLinks(text: string, links: Link[]): string {
  const bare = (address: string) => address.toLowerCase().replace(/^(https?:\/\/|mailto:)?(www\.)?/, "").replace(/\/$/, "");
  const printed = new Set(text.split(/[\s|,;()<>]+/).map(bare));
  const lines = links.filter(({ url }) => /^(https?|mailto):/i.test(url) && !printed.has(bare(url)))
    .map(({ label, url }) => `${label.replace(/\s+/g, " ").trim() || "Link"}: ${url}`);
  return lines.length ? `${text.trimEnd()}\n\nLinks:\n${[...new Set(lines)].join("\n")}` : text;
}

/** Rebuilds the lines as the PDF shows them, one page after the other. */
async function readPdf(bytes: Uint8Array): Promise<{ text: string; links: Link[] }> {
  // pdf.js takes ownership of the bytes it gets, so it gets a copy.
  const pdf = await getDocumentProxy(bytes.slice(), { verbosity: 0 });
  const pages: string[] = [];
  const links: Link[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const { items } = await page.getTextContent();
    pages.push(items.map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : "")).join(""));
    for (const { url, overlaidText } of await page.getAnnotations()) if (url) links.push({ label: overlaidText ?? "", url });
  }
  return { text: pages.join("\n"), links };
}

async function readDocx(bytes: Uint8Array): Promise<{ text: string; links: Link[] }> {
  const buffer = Buffer.from(bytes);
  const links: Link[] = [];
  // mammoth's raw text leaves out link addresses. Its HTML conversion passes the parsed document, which has them.
  await mammoth.convertToHtml({ buffer }, { transformDocument: (document: DocxNode) => {
    collectLinks(document, links);
    return document;
  } });
  return { text: (await mammoth.extractRawText({ buffer })).value, links };
}

type DocxNode = { type: string; value?: string; href?: string; children?: DocxNode[] };

function collectLinks(node: DocxNode, links: Link[]): void {
  if (node.type === "hyperlink" && node.href) links.push({ label: textOf(node), url: node.href });
  else node.children?.forEach((child) => collectLinks(child, links));
}

function textOf({ value, children }: DocxNode): string {
  return value ?? (children ?? []).map(textOf).join("");
}
