import { expect, test, type Page } from "@playwright/test";
import { startFromEmptyDatabase } from "./empty-database.ts";
import { confirm, cv, discard, openSection, showSection, uploadDraft } from "./helpers.ts";

startFromEmptyDatabase();
test.describe.configure({ mode: "serial" });

const pane = (page: Page) => page.getByRole("complementary", { name: "CV" });
const mark = (page: Page) => pane(page).locator("mark");
const file = (page: Page, name: string) => pane(page).getByRole("group", { name: "CV files" }).getByRole("button", { name });
const choose = (page: Page, text: string) => page.getByRole("main").getByText(text, { exact: true }).click();
const API = /^Built a REST API in Java and Spring Boot that serves telemetry from 40\s+warehouse robots to the operations dashboard$/;

test("in the review form the pane is open, follows the focus, and can be closed and opened", async ({ page }) => {
  await uploadDraft(page, [cv("passage-missing.pdf"), cv("cv.docx")]);
  await expect(pane(page)).toContainText("Núria Example");
  await expect(mark(page)).toHaveCount(0);

  const experience = page.getByRole("group", { name: "Experience 1", exact: true });
  await experience.getByLabel("Title").focus();
  await expect(mark(page)).toHaveText("Backend Intern | Acme Robotics Jul 2023 – Sep 2023");
  await experience.getByRole("group", { name: "Highlight 3" }).getByLabel("Text").click();
  await expect(file(page, "cv.docx")).toHaveAttribute("aria-pressed", "true");
  await expect(mark(page)).toHaveText(/^Moved nightly report jobs/);

  await openSection(page, "Languages");
  await page.getByRole("group", { name: "Language 1" }).getByLabel("Language", { exact: true }).focus();
  await expect(mark(page)).toHaveText("English");
  await page.getByRole("group", { name: "Language 1" }).getByLabel("Level").focus();
  await expect(mark(page)).toHaveText("English (C1)");

  await pane(page).getByRole("button", { name: "Hide CV" }).click();
  await expect(pane(page)).toBeHidden();
  await expect(page.getByRole("group", { name: "Language 2" })).toContainText("“I speak Spanish fluently”");
  await expect(page.getByRole("group", { name: "Language 2" })).toContainText("passage-missing.pdf");
  await expect(page.getByRole("button", { name: "Show CV" })).toBeFocused();
  await page.getByRole("button", { name: "Show CV" }).click();
  await expect(pane(page)).toBeVisible();
  await expect(pane(page).getByRole("button", { name: "Hide CV" })).toBeFocused();

  await openSection(page, "Soft skills");
  await page.getByRole("button", { name: "Add soft skill" }).click();
  await page.getByRole("group", { name: "Soft skill 2" }).getByLabel("Skill", { exact: true }).fill("Mentoring");
  await confirm(page, 1);
});

test("in a narrow window, a field of the draft stays in view when it is chosen", async ({ page }) => {
  await page.goto("/profile");
  await page.getByRole("button", { name: "Edit the profile" }).click();
  await page.setViewportSize({ width: 720, height: 800 });
  const field = page.getByRole("group", { name: "Highlight 1" }).getByLabel("Text");
  await field.click();
  await expect(mark(page)).toHaveText(API);
  await expect(field).toBeInViewport({ ratio: 1 });
  await discard(page);
});

test("on the Profile page the pane is closed at first, and every item shows its source", async ({ page }) => {
  await page.goto("/profile");
  const main = page.getByRole("main");
  await expect(pane(page)).toBeHidden();
  await expect(main).toContainText("“Backend Intern | Acme Robotics Jul 2023 – Sep 2023”");
  const line = (text: RegExp) => main.locator(".item").filter({ has: page.getByText(text) });
  await expect(line(/^Backend Intern$/)).toContainText("passage-missing.pdf");
  await expect(line(API)).not.toContainText("passage-missing.pdf");
  await expect(line(/^Moved nightly report jobs/)).toContainText("cv.docx");
  await showSection(page, "Languages");
  await expect(line(/^Level: C1$/)).toContainText("“English (C1)”");
  await expect(line(/^Level: C1$/)).toContainText("passage-missing.pdf");
  await showSection(page, "Soft skills");
  await expect(main).toContainText("Entered by me");
  await page.getByRole("button", { name: "Show CV" }).click();
  await expect(pane(page)).toContainText("Núria Example");
  await expect(main).not.toContainText("Entered by me");
  await pane(page).getByRole("button", { name: "Hide CV" }).click();
  await expect(pane(page)).toBeHidden();
});

test("choosing an item opens its file at its passage, also across a line break and after switching by hand", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.goto("/profile");
  await page.getByRole("main").getByText(API).click();
  await expect(file(page, "passage-missing.pdf")).toHaveAttribute("aria-pressed", "true");
  await expect(mark(page)).toHaveText(API);
  await expect(mark(page)).toBeInViewport();

  await page.getByRole("main").getByText(/^Moved nightly report jobs/).click();
  await expect(file(page, "cv.docx")).toHaveAttribute("aria-pressed", "true");
  await expect(mark(page)).toHaveText(/^Moved nightly report jobs/);
  await expect(mark(page)).toBeInViewport();

  await file(page, "passage-missing.pdf").click();
  await expect(pane(page)).toContainText("TapasFinder");
  await expect(mark(page)).toHaveCount(0);
  await page.getByRole("main").getByText(/^Moved nightly report jobs/).click();
  await expect(mark(page)).toHaveText(/^Moved nightly report jobs/);

  await showSection(page, "Hard skills");
  await page.getByRole("button", { name: "Show in the CV: Spring Boot" }).press("Enter");
  await expect(mark(page)).toHaveText("Java (Spring Boot)");
  await page.getByRole("button", { name: "Show in the CV: Docker" }).press("Enter");
  await pane(page).getByRole("button", { name: "Hide CV" }).click();
  await expect(page.getByRole("button", { name: "Show in the CV: Docker" })).toBeFocused();
});

test("in a narrow window, choosing an item goes to its passage, and no section needs sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 800 });
  await page.goto("/profile");
  await page.getByRole("main").getByText(API).click();
  await expect(mark(page)).toBeInViewport({ ratio: 1 });
  await pane(page).getByRole("button", { name: "Hide CV" }).click();
  await expect(page.getByRole("main").getByText(API)).toBeInViewport();
  for (const width of [500, 720]) for (const section of await page.getByRole("group", { name: "Sections" }).getByRole("button").all()) {
    await page.setViewportSize({ width, height: 800 });
    await section.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}, ${await section.textContent()}`).toBe(width);
  }
});

test("an item entered by me, or whose passage was not found, says so and marks nothing", async ({ page }) => {
  await page.goto("/profile");
  await showSection(page, "Hard skills");
  await choose(page, "COBOL");
  await expect(page.getByRole("main").getByText("Passage not found in CV")).toHaveCount(1);
  await expect(pane(page)).toContainText("“Expert in COBOL”");
  await expect(pane(page)).toContainText("Passage not found in CV");
  await expect(mark(page)).toHaveCount(0);
  await showSection(page, "Soft skills");
  await choose(page, "Mentoring");
  await expect(pane(page)).toContainText("Entered by me");
  await expect(pane(page)).not.toContainText("Passage not found in CV");
  await expect(mark(page)).toHaveCount(0);
});

test("the pane keeps its position while the main area scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 400 });
  await page.goto("/profile");
  await page.getByRole("button", { name: "Show CV" }).click();
  const text = pane(page).getByRole("group", { name: "CV, scrollable" });
  const main = page.getByRole("group", { name: "Experience, scrollable" });
  await text.evaluate((area) => { area.scrollTop = 120; });
  await main.evaluate((area) => { area.scrollTop = 9999; });
  expect(await main.evaluate((area) => area.scrollTop)).toBeGreaterThan(0);
  expect(await text.evaluate((area) => area.scrollTop)).toBe(120);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(400);
});
