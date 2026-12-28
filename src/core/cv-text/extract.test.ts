import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { extractCvText, withLinks } from "./extract.ts";

const fixture = (file: string, name = file) => ({
  name,
  bytes: new Uint8Array(readFileSync(join(import.meta.dirname, "../../../test-fixtures", file))),
});
const textOf = async (file: string) => {
  const result = await extractCvText(fixture(file));
  if (!result.ok) throw new Error(result.reason);
  return result.text;
};

test("a PDF keeps the order of its lines over both pages, where they wrap, and its accents", async () => {
  const lines = (await textOf("cv.pdf")).split("\n");
  expect(lines[0]).toBe("Núria Example");
  const wrapped = lines.indexOf("Built a REST API in Java and Spring Boot that serves telemetry from 40");
  expect(lines[wrapped + 1]).toBe("warehouse robots to the operations dashboard");
  const order = ["Universitat Fictícia de Barcelona Sep 2020 – Jun 2024", "Experience", "Projects", "Languages"].map((line) => lines.indexOf(line));
  expect(order.every((position, i) => position > (order[i - 1] ?? 0))).toBe(true);
});

test("a DOCX keeps the order of its paragraphs and its accents", async () => {
  const lines = (await textOf("cv.docx")).split("\n").filter(Boolean);
  expect(lines[0]).toBe("Núria Example");
  expect(lines.slice(5)).toEqual([
    "Moved nightly report jobs to PostgreSQL, reducing their run time from 50 minutes to 8",
    "Education",
    "BSc in Computer Engineering, Universitat Fictícia de Barcelona, 2020 - 2024",
    "Skills",
    "Python, Java, Docker, Kubernetes, teamwork",
    "Links:",
    "LinkedIn: https://www.linkedin.com/in/nuria-example/",
  ]);
});

test.each(["cv.pdf", "cv.docx"])("%s gives the address behind a linked word, after the CV's own text", async (file) => {
  expect(await textOf(file)).toMatch(/\n\nLinks:\nLinkedIn: https:\/\/www\.linkedin\.com\/in\/nuria-example\/$/);
});

test("an address the CV prints, and one that is not a web or mail address, are not listed again", () => {
  const text = "nuria@example.com | GitHub.com/nuria, www.example.com";
  expect(withLinks(text, [
    { label: "nuria@example.com", url: "mailto:nuria@example.com" },
    { label: "GitHub.com/nuria", url: "https://github.com/nuria/" },
    { label: "www.example.com", url: "http://www.example.com" },
    { label: "file", url: "file:///Users/me/cv.docx" },
  ])).toBe(text);
});

test("a link whose address only starts like a printed one is listed, once", () => {
  const link = { label: "Tapas\nFinder", url: "https://github.com/nuria" };
  expect(withLinks("github.com/nuria/tapas", [link, link])).toBe("github.com/nuria/tapas\n\nLinks:\nTapas Finder: https://github.com/nuria");
});

test("the extension decides the type, in any case", async () => {
  expect(await extractCvText(fixture("cv.pdf", "MY CV.PDF"))).toMatchObject({ ok: true });
});

test.each([
  ["cv.txt", "is not a PDF or DOCX file"],
  ["damaged.pdf", "is damaged and cannot be read"],
  ["password.pdf", "is password-protected"],
  ["password.docx", "is password-protected"],
  ["no-text.pdf", "holds no text; it may be a scan"],
])("%s is rejected: it %s", async (file, reason) => {
  expect(await extractCvText(fixture(file))).toEqual({ ok: false, reason });
});

test("a damaged DOCX is rejected with the app's own reason", async () => {
  expect(await extractCvText({ name: "cv.docx", bytes: new TextEncoder().encode("junk") }))
    .toEqual({ ok: false, reason: "is damaged and cannot be read" });
});
