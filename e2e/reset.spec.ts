import { expect, test } from "@playwright/test";
import { startFromEmptyDatabase } from "./empty-database.ts";
import { chooseAndUpload, confirm, cv, uploadDraft, versions } from "./helpers.ts";

startFromEmptyDatabase();
test.describe.configure({ mode: "serial" });

test("a reset during an extraction is refused and deletes nothing", async ({ page, context }) => {
  await page.goto("/jobs");
  await page.getByRole("button", { name: "Add a job" }).click();
  await page.getByLabel("Company").fill("Acme");
  await page.getByLabel("Title").fill("Engineer");
  await page.getByLabel("Location").fill("Barcelona");
  await page.getByLabel("JD text").fill("Build things.");
  await page.getByRole("button", { name: "Add job" }).click();
  await expect(page.getByRole("row", { name: "Engineer Acme" })).toBeVisible();

  const uploading = await context.newPage();
  await uploading.goto("/profile");
  await page.goto("/settings");
  await chooseAndUpload(uploading, [cv("slow.pdf")]);
  await expect(uploading.getByRole("status")).toBeVisible();
  await page.getByRole("button", { name: "Delete all data..." }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("An extraction is running")).toBeVisible();
  await expect(uploading.getByRole("heading", { name: "Review the draft" })).toBeVisible({ timeout: 10_000 });
  await page.goto("/jobs");
  await expect(page.getByRole("row", { name: "Engineer Acme" })).toBeVisible();
  await confirm(uploading, 1);
});

test("cancelling keeps everything; confirming empties the app", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete all data..." }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("every profile version, the draft, the uploaded CV files and every job. It cannot be undone.");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("link", { name: "Profile" }).click();
  await expect(versions(page)).toHaveText([/^Version 1, current/]);

  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Delete all data..." }).click();
  await dialog.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("All data was deleted.")).toBeVisible();
  await page.getByRole("link", { name: "Jobs" }).click();
  await expect(page.getByText("No jobs yet.")).toBeVisible();
  await page.getByRole("link", { name: "Profile" }).click();
  await expect(page.getByText("No profile is confirmed yet.")).toBeVisible();
  await expect(versions(page)).toHaveCount(0);
  await uploadDraft(page);
  await confirm(page, 1);
});
