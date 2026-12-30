import { expect, test, type Page } from "@playwright/test";
import { startFromEmptyDatabase } from "./empty-database.ts";
import { cv, openSection, uploadDraft } from "./helpers.ts";

startFromEmptyDatabase();
test.describe.configure({ mode: "serial" });

const section = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const item = (page: Page, name: string) => page.getByRole("group", { name, exact: true });
/** What the CV pane says about the chosen item. */
const pane = (page: Page) => page.getByRole("complementary", { name: "CV" });
async function saveAndReopen(page: Page) {
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.goto("/profile?step=review");
}

test("shows every item, its passage and file when it is chosen, and marks a passage that is not in the CV", async ({ page }) => {
  await uploadDraft(page, [cv("passage-missing.pdf")]);
  await openSection(page, "Education");
  await expect(item(page, "Education entry 1").getByLabel("Details")).toHaveValue("GPA: 3.8/4.0");
  await openSection(page, "Publications and awards");
  await expect(item(page, "Publication or award 1").getByLabel("Text")).toHaveValue(/Low-Cost Path Planning/);
  await expect(item(page, "Publication or award 2").getByLabel("Text")).toHaveValue(/First Prize/);
  await openSection(page, "Details");
  await page.getByLabel("Work authorisation").focus();
  await expect(page.getByLabel("Work authorisation")).toHaveValue("Right to work in Spain, EU citizen");
  await expect(pane(page).locator("mark")).toHaveText("Right to work in Spain, EU citizen");
  await openSection(page, "Languages");
  await expect(item(page, "Language 1").getByLabel("Level")).toHaveValue("C1");
  await expect(item(page, "Language 2").getByLabel("Level")).toHaveValue("");

  await openSection(page, "Hard skills");
  await item(page, "Hard skill 1").getByLabel("Skill", { exact: true }).focus();
  await expect(pane(page).locator("mark")).toHaveText("Java");
  await expect(pane(page).getByRole("button", { name: "passage-missing.pdf" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("main").getByText("Passage not found in CV")).toHaveCount(1);
  await expect(item(page, "Hard skill 6")).toContainText("Passage not found in CV");
  await expect(item(page, "Hard skill 6").getByLabel("Skill", { exact: true })).toHaveValue("COBOL");
});

test("one section is open at a time, and a closed one says how many passages were not found", async ({ page }) => {
  await page.goto("/profile?step=review");
  await expect(item(page, "Experience 1")).toBeVisible();
  await expect(section(page, "Hard skills").getByRole("heading")).toContainText("1 not found in CV");
  await expect(section(page, "Languages").getByRole("heading")).not.toContainText("not found");
  await expect(section(page, "Hard skills").getByRole("group")).toHaveCount(0);
  await openSection(page, "Hard skills");
  await expect(section(page, "Hard skills").getByRole("group")).toHaveCount(6);
  await expect(section(page, "Hard skills").getByRole("heading")).toContainText("1 not found in CV");
  await expect(item(page, "Experience 1")).toBeHidden();
});

test("a marked item can be kept, edited and deleted", async ({ page }) => {
  await page.goto("/profile?step=review");
  await saveAndReopen(page);
  await openSection(page, "Hard skills");
  await expect(item(page, "Hard skill 6")).toContainText("Passage not found in CV");
  await item(page, "Hard skill 6").getByLabel("Skill", { exact: true }).fill("Fortran");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(pane(page)).toContainText("Entered by me");
  await saveAndReopen(page);
  await openSection(page, "Hard skills");
  await expect(item(page, "Hard skill 6")).not.toContainText("Passage not found in CV");
  await item(page, "Hard skill 6").getByLabel("Skill", { exact: true }).focus();
  await expect(pane(page)).toContainText("Entered by me");
  await item(page, "Hard skill 6").getByRole("button", { name: "Delete hard skill" }).click();
  await saveAndReopen(page);
  await openSection(page, "Hard skills");
  await expect(section(page, "Hard skills").getByRole("group")).toHaveCount(5);
});

test("items can be added, edited, deleted and moved in several sections, and the edits survive reopening", async ({ page }) => {
  await page.goto("/profile?step=review");
  const experience = item(page, "Experience 1");
  await experience.getByRole("group", { name: "Highlight 1" }).getByLabel("Text").fill("Built a REST API used by 3 teams");
  await openSection(page, "Projects");
  await item(page, "Project 1").getByRole("button", { name: "Delete project" }).click();
  await openSection(page, "Hard skills");
  await expect(item(page, "Hard skill 3").getByRole("button")).toHaveCount(0);
  const place = () => page.getByRole("button", { name: "Add hard skill" }).boundingBox();
  const before = await place();
  await item(page, "Hard skill 3").getByLabel("Skill", { exact: true }).focus();
  await expect(item(page, "Hard skill 3").getByRole("button")).toHaveCount(2);
  expect(await place()).toEqual(before);
  await item(page, "Hard skill 3").getByRole("button", { name: "Move to soft skills" }).click();
  await openSection(page, "Languages");
  await page.getByRole("button", { name: "Add language" }).click();
  await item(page, "Language 3").getByLabel("Language", { exact: true }).fill("Catalan");
  await item(page, "Language 3").getByLabel("Level").selectOption("native");
  await item(page, "Language 2").getByLabel("Level").selectOption("B2");
  await saveAndReopen(page);

  await page.getByRole("button", { name: "Hide CV" }).click();
  await expect(experience.getByRole("group", { name: "Highlight 1" })).toContainText("Entered by me");
  await expect(experience.getByRole("group", { name: "Highlight 2" })).toContainText("passage-missing.pdf");
  await openSection(page, "Projects");
  await expect(section(page, "Projects").getByRole("group")).toHaveCount(0);
  await openSection(page, "Soft skills");
  await expect(item(page, "Soft skill 1").getByLabel("Skill", { exact: true })).toHaveValue("Docker");
  await expect(item(page, "Soft skill 1")).toContainText("passage-missing.pdf");
  await openSection(page, "Hard skills");
  await expect(section(page, "Hard skills").getByRole("group")).toHaveCount(4);
  await openSection(page, "Languages");
  await expect(item(page, "Language 3")).toContainText("Entered by me");
  await expect(item(page, "Language 2")).toContainText("“I speak Spanish fluently”");
  await expect(item(page, "Language 2")).toContainText("Level: entered by me");
});

test("the details a CV rarely states can be entered", async ({ page }) => {
  await page.goto("/profile?step=review");
  await openSection(page, "Languages");
  await expect(item(page, "Language 1").getByLabel("Level").getByRole("option")).toHaveText(["Not stated", "none", "A2", "B1", "B2", "C1", "native"]);
  await openSection(page, "Details");
  await page.getByLabel("Work authorisation").fill("Spanish citizen");
  await page.getByLabel("Salary floor (gross euros per year)").fill("32000");
  await page.getByLabel("Notes on the career gap").fill("Moved country in 2024.");
  await saveAndReopen(page);
  await openSection(page, "Details");
  await page.getByLabel("Work authorisation").focus();
  await expect(page.getByLabel("Work authorisation")).toHaveValue("Spanish citizen");
  await expect(pane(page)).toContainText("Entered by me");
  await expect(page.getByLabel("Salary floor (gross euros per year)")).toHaveValue("32000");
  await expect(page.getByLabel("Notes on the career gap")).toHaveValue("Moved country in 2024.");
});

test("an item without text is not saved, and its section opens at the empty field", async ({ page }) => {
  await page.goto("/profile?step=review");
  await openSection(page, "Hard skills");
  await page.getByRole("button", { name: "Add hard skill" }).click();
  await openSection(page, "Experience");
  let sent = 0;
  page.on("request", (request) => { if (request.method() === "POST") sent++; });
  for (const button of ["Save draft", "Save and see the changes"]) {
    await openSection(page, "Experience");
    await page.getByRole("button", { name: button }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Fill in the empty field, or delete its item." })).toBeVisible();
    await expect(item(page, "Hard skill 5").getByLabel("Skill", { exact: true })).toBeFocused();
  }
  expect(sent).toBe(0);
  await item(page, "Hard skill 5").getByRole("button", { name: "Delete hard skill" }).click();
  await openSection(page, "Experience");
  await page.getByRole("button", { name: "Add highlight" }).click();
  await openSection(page, "Hard skills");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(item(page, "Experience 1").getByRole("group", { name: "Highlight 3" }).getByLabel("Text")).toBeFocused();
});

test("a salary floor below zero is not saved, and Details opens at the field", async ({ page }) => {
  await page.goto("/profile?step=review");
  await openSection(page, "Details");
  await page.getByLabel(/^Salary floor/).fill("-5");
  await openSection(page, "Projects");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Enter the salary floor in whole euros, 0 or more." })).toBeVisible();
  await expect(page.getByLabel(/^Salary floor/)).toBeFocused();
});
