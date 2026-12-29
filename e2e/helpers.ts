import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

/** A made-up CV under any name; the fake engine picks its answer from the name. */
export function cv(name = "cv.pdf", fixture = name.endsWith(".docx") ? "cv.docx" : "cv.pdf") {
  return { name, mimeType: "application/octet-stream", buffer: readFileSync(join(import.meta.dirname, "../test-fixtures", fixture)) };
}

/** The confirmed versions the sidebar shows, the current one first. The earlier ones are folded away at first. */
export const versions = (page: Page) => page.getByRole("list", { name: "Versions" }).getByRole("listitem");

/** Shows a section of the confirmed profile. */
export const showSection = (page: Page, name: string) => page.getByRole("group", { name: "Sections" }).getByRole("button", { name }).click();

/** Opens a section of the draft, which closes the one that was open. */
export async function openSection(page: Page, name: string) {
  const heading = page.getByRole("region", { name, exact: true }).getByRole("heading", { level: 2 }).getByRole("button");
  if ((await heading.getAttribute("aria-expanded")) === "false") await heading.click();
}

type Files = ReturnType<typeof cv>[];

export async function chooseAndUpload(page: Page, files: Files) {
  await page.getByLabel(/^CV files/).setInputFiles(files);
  await page.getByRole("button", { name: "Upload and extract" }).click();
}

export async function uploadDraft(page: Page, files: Files = [cv()]) {
  await page.goto("/profile");
  await chooseAndUpload(page, files);
  await expect(page.getByRole("heading", { name: "Review the draft" })).toBeVisible();
}

export async function confirm(page: Page, version: number) {
  await page.getByRole("button", { name: "Save and see the changes" }).click();
  await page.getByRole("button", { name: `Confirm as version ${version}` }).click();
  await expect(versions(page).first()).toContainText(`Version ${version}, current`);
}

export async function discard(page: Page) {
  await page.goto("/profile");
  await page.getByRole("button", { name: "Discard the draft" }).click();
  await expect(page.getByText("A draft is waiting")).toBeHidden();
}
