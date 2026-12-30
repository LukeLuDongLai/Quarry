import { expect, test, type Page } from "@playwright/test";
import { startFromEmptyDatabase } from "./empty-database.ts";
import { chooseAndUpload, confirm, cv, discard, openSection, uploadDraft } from "./helpers.ts";

startFromEmptyDatabase();

const uploadField = /^CV files/;
/** The files of the draft, which the CV pane shows as tabs. */
const draftFiles = (page: Page) => page.getByRole("group", { name: "CV files" }).getByRole("button");
const chosenFiles = (page: Page) => page.getByRole("list", { name: "Chosen files" }).getByRole("listitem");

test("a PDF and a DOCX become one draft, which can be continued or discarded", async ({ page }) => {
  await uploadDraft(page, [cv("cv.pdf"), cv("cv.docx")]);
  await expect(draftFiles(page)).toHaveCount(2);
  await expect(page.getByRole("group", { name: "Experience 1", exact: true }).getByRole("group")).toHaveCount(3);

  await page.goto("/profile");
  await expect(page.getByText("No profile is confirmed yet.")).toBeVisible();
  await expect(page.getByLabel(uploadField)).toBeHidden();
  await expect(page.getByRole("button", { name: "Edit the profile" })).toBeHidden();
  await page.getByRole("link", { name: "Continue the draft" }).click();
  await expect(page.getByRole("heading", { name: "Review the draft" })).toBeVisible();

  await discard(page);
  await expect(page.getByLabel(uploadField)).toBeVisible();
});

test("files chosen one after the other are uploaded together", async ({ page }) => {
  await page.goto("/profile");
  await page.getByLabel(uploadField).setInputFiles([cv("cv.pdf")]);
  await page.getByLabel(uploadField).setInputFiles([cv("cv.docx")]);
  await expect(chosenFiles(page)).toHaveText([/cv\.pdf/, /cv\.docx/]);
  await page.getByRole("button", { name: "Upload and extract" }).click();
  await expect(draftFiles(page)).toHaveCount(2);
  for (const name of ["cv.pdf", "cv.docx"]) await expect(draftFiles(page).filter({ hasText: name })).toBeVisible();
  await discard(page);
});

test("a removed file is not uploaded, and can be chosen again", async ({ page }) => {
  await page.goto("/profile");
  await page.getByLabel(uploadField).setInputFiles([cv("cv.pdf"), cv("cv.docx")]);
  await page.getByRole("button", { name: "Remove cv.docx" }).click();
  await expect(chosenFiles(page)).toHaveText([/cv\.pdf/]);
  await page.getByLabel(uploadField).setInputFiles([cv("cv.docx")]);
  await expect(chosenFiles(page)).toHaveText([/cv\.pdf/, /cv\.docx/]);
  await page.getByRole("button", { name: "Remove cv.docx" }).click();
  await page.getByRole("button", { name: "Upload and extract" }).click();
  await expect(draftFiles(page)).toHaveText(["cv.pdf"]);
  await discard(page);
});

test("a file over 1 MB is accepted", async ({ page }) => {
  // Bytes after the end of a PDF are ignored, as in a file with a large photo.
  const large = cv();
  large.buffer = Buffer.concat([large.buffer, Buffer.alloc(9 * 1024 * 1024)]);
  await uploadDraft(page, [large]);
  await discard(page);
});

test("files over 10 MB in total are refused without sending anything", async ({ page }) => {
  await page.goto("/profile");
  let sent = 0;
  page.on("request", (request) => { if (request.method() === "POST") sent++; });
  const half = { ...cv(), buffer: Buffer.alloc(6 * 1024 * 1024) };
  await chooseAndUpload(page, [half, { ...half, name: "second.pdf" }]);
  await expect(page.getByRole("alert").filter({ hasText: "10 MB" })).toBeVisible();
  expect(sent).toBe(0);
});

test("one unsupported or unreadable file rejects the whole upload and is named", async ({ page }) => {
  await page.goto("/profile");
  await chooseAndUpload(page, [cv(), cv("notes.txt", "cv.txt")]);
  await expect(page.getByText(/notes\.txt is not a PDF or DOCX file.*Upload PDF or DOCX/)).toBeVisible();
  await page.getByRole("button", { name: "Remove notes.txt" }).click();
  await page.getByLabel(uploadField).setInputFiles([cv("locked.pdf", "password.pdf")]);
  await page.getByRole("button", { name: "Upload and extract" }).click();
  await expect(page.getByText("locked.pdf is password-protected")).toBeVisible();
  await page.reload();
  await expect(page.getByText("A draft is waiting")).toBeHidden();
});

test("a running extraction shows the seconds, blocks its form, and refuses a second tab", async ({ page, context }) => {
  const second = await context.newPage();
  await second.goto("/profile");
  await page.goto("/profile");
  await chooseAndUpload(page, [cv("slow.pdf")]);
  await expect(page.getByRole("status")).toHaveText(/Extracting your profile\.\.\. [1-9]\d* s/);
  await expect(page.getByRole("button", { name: "Upload and extract" })).toBeDisabled();
  await chooseAndUpload(second, [cv()]);
  await expect(second.getByText("An extraction is already running.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Review the draft" })).toBeVisible({ timeout: 10_000 });
  await discard(page);
});

for (const [name, message] of [
  ["invalid.pdf", "format the app cannot use"],
  ["failed.pdf", "The call to Claude failed"],
  ["usage-limit.pdf", "Try again later"],
  ["not-logged-in.pdf", "not signed in"],
  ["cli-not-found.pdf", "was not found"],
]) {
  test(`${name}: says what happened, does not retry by itself, and retries the same files by hand`, async ({ page }) => {
    await page.goto("/profile");
    let sent = 0;
    page.on("request", (request) => { if (request.method() === "POST") sent++; });
    await chooseAndUpload(page, [cv(name)]);
    await expect(page.getByText(message)).toBeVisible();
    await page.waitForTimeout(500);
    expect(sent).toBe(1);

    await page.getByRole("button", { name: "Retry" }).click();
    await expect.poll(() => sent).toBe(2);
    await expect(page.getByText(message)).toBeVisible();
    await expect(chosenFiles(page)).toHaveText([new RegExp(name)]);
    await page.reload();
    await expect(page.getByLabel(uploadField)).toBeVisible();
  });
}

test("the review and confirm pages of a discarded draft cannot change or confirm a newer draft", async ({ page, context }) => {
  await uploadDraft(page);
  const outdated = await context.newPage();
  await outdated.goto("/profile?step=review");
  const outdatedConfirm = await context.newPage();
  await outdatedConfirm.goto("/profile?step=confirm");
  await discard(page);
  await uploadDraft(page, [cv("cv.docx")]);
  await outdated.getByRole("button", { name: "Save draft" }).click();
  await expect(outdated.getByText("This draft no longer exists")).toBeVisible();
  await outdatedConfirm.getByRole("button", { name: "Confirm as version 1" }).click();
  await expect(outdatedConfirm.getByText("This draft no longer exists")).toBeVisible();
  await page.reload();
  await openSection(page, "Education");
  await expect(page.getByRole("group", { name: "Education entry 1" }).getByLabel("Dates")).toHaveValue("2020 - 2024");
  await discard(page);
});

test("an upload and an edit from an outdated page are refused", async ({ page, context }) => {
  const outdated = await context.newPage();
  await outdated.goto("/profile");
  await uploadDraft(page);
  await chooseAndUpload(outdated, [cv()]);
  await expect(outdated.getByText("A draft already exists")).toBeVisible();

  await confirm(page, 1);
  await outdated.goto("/profile");
  await page.getByRole("button", { name: "Edit the profile" }).click();
  await expect(page.getByRole("heading", { name: "Review the draft" })).toBeVisible();
  await outdated.getByRole("button", { name: "Edit the profile" }).click();
  await expect(outdated.getByText("A draft already exists")).toBeVisible();
});
