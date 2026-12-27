import { expect, test, type Page } from "@playwright/test";
import { startFromEmptyDatabase } from "./empty-database.ts";
import { cv, uploadDraft } from "./helpers.ts";

startFromEmptyDatabase();
test.describe.configure({ mode: "serial" });

const section = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const item = (page: Page, name: string) => page.getByRole("group", { name, exact: true });
async function saveAndReopen(page: Page) {
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.goto("/profile?step=review");
}

test("shows every item with its passage and file, and marks a passage that is not in the CV", async ({ page }) => {
  await uploadDraft(page, [cv("passage-missing.pdf")]);
  await expect(item(page, "Education entry 1").getByLabel("Details")).toHaveValue("GPA: 3.8/4.0");
  await expect(item(page, "Publication or award 1").getByLabel("Text")).toHaveValue(/Low-Cost Path Planning/);
  await expect(item(page, "Publication or award 2").getByLabel("Text")).toHaveValue(/First Prize/);
  await expect(item(page, "Hard skill 1")).toContainText("Source: “Java” in passage-missing.pdf");
  await expect(page.getByLabel("Work authorisation")).toHaveValue("Right to work in Spain, EU citizen");
  await expect(item(page, "Language 1").getByLabel("Level")).toHaveValue("C1");
  await expect(item(page, "Language 1")).toContainText("Level source: “English (C1)”");
  await expect(item(page, "Language 2").getByLabel("Level")).toHaveValue("");

  await expect(page.getByText("passage not found in CV")).toHaveCount(1);
  await expect(item(page, "Hard skill 6")).toContainText("passage not found in CV");
  await expect(item(page, "Hard skill 6").getByLabel("Skill")).toHaveValue("COBOL");
});

test("a marked item can be kept, edited and deleted", async ({ page }) => {
  await page.goto("/profile?step=review");
  await saveAndReopen(page);
  await expect(item(page, "Hard skill 6")).toContainText("passage not found in CV");
  await item(page, "Hard skill 6").getByLabel("Skill").fill("Fortran");
  await saveAndReopen(page);
  await expect(item(page, "Hard skill 6")).toContainText("Source: entered by me");
  await item(page, "Hard skill 6").getByRole("button", { name: "Delete hard skill" }).click();
  await saveAndReopen(page);
  await expect(section(page, "Hard skills").getByRole("group")).toHaveCount(5);
});

test("items can be added, edited, deleted and moved, and the edits survive reopening", async ({ page }) => {
  await page.goto("/profile?step=review");
  const experience = item(page, "Experience 1");
  await experience.getByRole("group", { name: "Highlight 1" }).getByLabel("Text").fill("Built a REST API used by 3 teams");
  await item(page, "Project 1").getByRole("button", { name: "Delete project" }).click();
  await item(page, "Hard skill 3").getByRole("button", { name: "Move to soft skills" }).click();
  await page.getByRole("button", { name: "Add language" }).click();
  await item(page, "Language 3").getByLabel("Language").fill("Catalan");
  await item(page, "Language 3").getByLabel("Level").selectOption("native");
  await item(page, "Language 2").getByLabel("Level").selectOption("B2");
  await saveAndReopen(page);

  await expect(experience.getByRole("group", { name: "Highlight 1" })).toContainText("Source: entered by me");
  await expect(experience.getByRole("group", { name: "Highlight 2" })).toContainText("in passage-missing.pdf");
  await expect(section(page, "Projects").getByRole("group")).toHaveCount(0);
  await expect(item(page, "Soft skill 1").getByLabel("Skill")).toHaveValue("Docker");
  await expect(item(page, "Soft skill 1")).toContainText("“Docker” in passage-missing.pdf");
  await expect(section(page, "Hard skills").getByRole("group")).toHaveCount(4);
  await expect(item(page, "Language 3")).toContainText("Source: entered by me");
  await expect(item(page, "Language 2")).toContainText("“I speak Spanish fluently” in passage-missing.pdf");
  await expect(item(page, "Language 2")).toContainText("Level source: entered by me");
});

test("the details a CV rarely states can be entered", async ({ page }) => {
  await page.goto("/profile?step=review");
  await expect(item(page, "Language 1").getByLabel("Level").getByRole("option")).toHaveText(["Not stated", "none", "A2", "B1", "B2", "C1", "native"]);
  await page.getByLabel("Work authorisation").fill("Spanish citizen");
  await page.getByLabel("Salary floor (gross euros per year)").fill("32000");
  await page.getByLabel("Notes on the career gap").fill("Moved country in 2024.");
  await saveAndReopen(page);
  await expect(page.getByLabel("Work authorisation")).toHaveValue("Spanish citizen");
  await expect(section(page, "Details")).toContainText("Source: entered by me");
  await expect(page.getByLabel("Salary floor (gross euros per year)")).toHaveValue("32000");
  await expect(page.getByLabel("Notes on the career gap")).toHaveValue("Moved country in 2024.");
});
