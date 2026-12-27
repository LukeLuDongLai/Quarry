// Spike for RAID A5: does text extracted from my PDF CV keep the reading order and wording well
// enough to quote passages from it? Usage: node extract.mjs <cv.pdf> <out-dir>
// Writes two versions: unpdf's extractText, and lines rebuilt from pdf.js text items (hasEOL).
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { extractText, getDocumentProxy } from "unpdf";

const [input, outDir] = process.argv.slice(2);
const pdf = await getDocumentProxy(new Uint8Array(await readFile(input)));
await mkdir(outDir, { recursive: true });
const name = basename(input, ".pdf");

const { totalPages, text } = await extractText(pdf, { mergePages: true });
await writeFile(join(outDir, `${name}.extractText.txt`), text);

const pages = [];
for (let i = 1; i <= totalPages; i++) {
  const content = await (await pdf.getPage(i)).getTextContent();
  let page = "";
  for (const item of content.items) page += item.str + (item.hasEOL ? "\n" : "");
  pages.push(page);
}
const lines = pages.join("\n\f\n");
await writeFile(join(outDir, `${name}.lines.txt`), lines);

console.log(`pages: ${totalPages}`);
console.log(`extractText: ${text.length} chars; lines: ${lines.length} chars, ${lines.split("\n").length} lines`);
console.log(`non-ASCII characters found: ${[...new Set(lines.match(/[^\x00-\x7F]/g) ?? [])].join(" ")}`);
