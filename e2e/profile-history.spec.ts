import { expect, test } from "@playwright/test";
import { startFromEmptyDatabase } from "./empty-database.ts";
import { confirm, cv, openSection, showSection, uploadDraft, versions } from "./helpers.ts";

startFromEmptyDatabase();

test("from the first draft to version 2, with the changes shown before confirming", async ({ page }) => {
  const today = new Date().toLocaleDateString("en-GB", { dateStyle: "long" });
  await uploadDraft(page, [cv("cv.pdf"), cv("cv.docx")]);
  await confirm(page, 1);
  const main = page.getByRole("main");
  await expect(versions(page)).toHaveCount(1);
  await expect(versions(page).first()).toContainText(`Confirmed on ${today}`);
  await expect(page.getByText(/earlier version/)).toHaveCount(0);
  await expect(page.getByLabel(/^CV files/)).toBeHidden();

  await page.getByRole("button", { name: "Edit the profile" }).click();
  await expect(page.getByRole("heading", { name: "Review the draft" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Highlight 1" }).getByLabel("Text")).toHaveValue(/^Built a REST API/);
  await page.getByRole("group", { name: "Experience 1", exact: true }).getByLabel("Title").focus();
  await expect(page.getByRole("complementary").locator("mark")).toHaveText("Backend Intern | Acme Robotics Jul 2023 – Sep 2023");
  await page.getByRole("group", { name: "Experience 1", exact: true }).getByLabel("Dates").fill("Summer 2023");
  await openSection(page, "Publications and awards");
  await page.getByRole("group", { name: "Publication or award 2" }).hover();
  await page.getByRole("button", { name: "Delete publication or award" }).last().click();
  await openSection(page, "Soft skills");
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
  await expect(versions(page)).toHaveText([/^Version 1, current/]);
  await showSection(page, "Soft skills");
  await expect(main).not.toContainText("Mentoring");

  await page.goto("/profile?step=confirm");
  await page.getByRole("button", { name: "Confirm as version 2" }).click();
  await expect(versions(page)).toHaveText([/^Version 2, current/]);
  const earlier = page.getByText("1 earlier version", { exact: true });
  await earlier.click();
  await expect(versions(page)).toHaveText([/^Version 2, current/, /^Version 1Confirmed/]);
  await earlier.press("Enter");
  await expect(versions(page)).toHaveCount(1);
  await earlier.press("Enter");
  await showSection(page, "Soft skills");
  await expect(main).toContainText("Mentoring");
  await expect(main).toContainText("Entered by me");
  await showSection(page, "Hard skills");
  await expect(main).toContainText("cv.pdf");
  for (const version of await versions(page).all())
    for (const text of [`Confirmed on ${today}`, "cv.pdf", "cv.docx"]) await expect(version).toContainText(text);
  await expect(versions(page).getByRole("link").or(versions(page).getByRole("button"))).toHaveCount(0);
  await expect(page.getByRole("button", { name: /delete/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Edit the profile" })).toBeVisible();
});

test("the sidebar counts the items of every section, and the page shows only the chosen one", async ({ page }) => {
  await page.goto("/profile");
  const sections = page.getByRole("group", { name: "Sections" }).getByRole("button");
  await expect(sections).toHaveText([
    "Experience 1", "Projects 1", "Education 1", "Hard skills 7", "Soft skills 2", "Languages 2", "Publications and awards 1", "Contact details 3", "Details 1",
  ]);
  await showSection(page, "Hard skills");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hard skills");
  await expect(sections.and(page.locator("[aria-pressed=true]"))).toHaveText(["Hard skills 7"]);
  await expect(page.getByRole("main")).toContainText("Kubernetes");
  await expect(page.getByRole("main")).not.toContainText("Backend Intern");
});
