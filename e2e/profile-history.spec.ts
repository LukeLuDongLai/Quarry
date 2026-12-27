import { expect, test } from "@playwright/test";
import { startFromEmptyDatabase } from "./empty-database.ts";
import { confirm, cv, uploadDraft } from "./helpers.ts";

startFromEmptyDatabase();

test("from the first draft to version 2, with the changes shown before confirming", async ({ page }) => {
  const today = new Date().toLocaleDateString("en-GB", { dateStyle: "long" });
  await uploadDraft(page, [cv("cv.pdf"), cv("cv.docx")]);
  await confirm(page, 1);
  const current = page.getByRole("region", { name: "Current version" });
  await expect(current).toContainText(`Confirmed on ${today}`);
  await expect(page.getByLabel(/^CV files/)).toBeHidden();
  await expect(page.getByRole("region", { name: "Earlier versions" })).toBeHidden();

  await page.getByRole("button", { name: "Edit the profile" }).click();
  const skill = page.getByRole("group", { name: "Hard skill 1", exact: true });
  await expect(skill).toContainText("“Java” in cv.pdf");
  await page.getByRole("group", { name: "Experience 1", exact: true }).getByLabel("Dates").fill("Summer 2023");
  await page.getByRole("button", { name: "Delete publication or award" }).last().click();
  await page.getByRole("button", { name: "Add soft skill" }).click();
  await page.getByRole("group", { name: "Soft skill 2" }).getByLabel("Skill").fill("Mentoring");
  await page.getByRole("button", { name: "Save and see the changes" }).click();

  const changes = page.getByRole("region", { name: "Changes" });
  await expect(changes).toContainText("Experience changed: Backend Intern");
  await expect(changes).toContainText("dates: Jul 2023 – Sep 2023 → Summer 2023");
  await expect(changes).toContainText("source: from the CV → entered by me");
  await expect(changes).toContainText("Publication or award removed: First Prize");
  await expect(changes).toContainText("Soft skill added: Mentoring");

  // Until it is confirmed, version 1 stays current.
  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: "Version 1" })).toBeVisible();
  await expect(current).not.toContainText("Mentoring");

  await page.goto("/profile?step=confirm");
  await page.getByRole("button", { name: "Confirm as version 2" }).click();
  await expect(page.getByRole("heading", { name: "Version 2" })).toBeVisible();
  await expect(current).toContainText("Mentoring");
  await expect(current).toContainText("“Java” in cv.pdf");
  await expect(current).toContainText("Source: entered by me");
  for (const file of ["cv.pdf", "cv.docx"]) await expect(current.getByText(`Confirmed on ${today}`)).toContainText(file);

  const earlier = page.getByRole("region", { name: "Earlier versions" });
  await expect(earlier.getByRole("listitem")).toHaveCount(1);
  await expect(earlier).toContainText(`Version 1Confirmed on ${today}`);
  for (const file of ["cv.pdf", "cv.docx"]) await expect(earlier).toContainText(file);
  await expect(earlier.getByRole("link")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /delete/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Edit the profile" })).toBeVisible();
});
