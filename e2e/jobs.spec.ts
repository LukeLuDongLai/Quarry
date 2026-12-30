import { expect, test, type Page } from "@playwright/test";
import { emptyDatabase, startFromEmptyDatabase } from "./empty-database.ts";

startFromEmptyDatabase();

const rows = (page: Page) => page.getByRole("table", { name: "Jobs" }).locator("tbody tr");
/** The pane with the form or a job. */
const pane = (page: Page) => page.getByRole("complementary");
const openForm = (page: Page) => page.getByRole("button", { name: "Add a job" }).click();
async function fill(page: Page, title: string, more: { url?: string; workMode?: string; company?: string } = {}) {
  await openForm(page);
  await page.getByLabel("Company").fill(more.company ?? "Acme");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Location").fill("Barcelona");
  if (more.workMode) await page.getByLabel("Work mode").selectOption(more.workMode);
  if (more.url) await page.getByLabel("URL (optional)").fill(more.url);
  await page.getByLabel("JD text").fill("Build things in Java.");
  await page.getByRole("button", { name: "Add job" }).click();
}

test("without jobs, the page says so and offers to add one", async ({ page }) => {
  emptyDatabase();
  await page.goto("/jobs");
  await expect(page.getByText("No jobs yet.")).toBeVisible();
  await expect(pane(page)).toBeHidden();
  await openForm(page);
  await expect(page.getByLabel("Company")).toBeVisible();
});

test("adds jobs with every work mode, with and without a URL, and keeps them after a reload", async ({ page }) => {
  const today = new Date().toLocaleDateString("sv-SE");
  await page.goto("/jobs");
  await openForm(page);
  await expect(page.getByLabel("Work mode")).toHaveValue("not-stated");
  await fill(page, "Default mode", { url: "https://example.com/jobs/1" });
  await expect(pane(page).getByRole("heading", { name: "Default mode" })).toBeVisible();
  await expect(pane(page).getByRole("definition")).toHaveText(["Acme", "Barcelona", "Not stated", "https://example.com/jobs/1", "manual", today, "None"]);
  await expect(pane(page)).toContainText("Build things in Java.");
  await expect(pane(page).getByRole("link")).toHaveCount(0);
  for (const workMode of ["On-site", "Hybrid", "Remote"]) {
    await fill(page, `${workMode} job`, { workMode });
    await expect(pane(page).getByRole("definition")).toHaveText(["Acme", "Barcelona", workMode, "manual", today, "None"]);
    await expect(rows(page).first()).toContainText(`${workMode} job`);
    await expect(rows(page).first()).toHaveAttribute("aria-selected", "true");
  }
  await page.reload();
  await expect(page.getByRole("columnheader")).toHaveText(["Title", "Company", "Work mode", "Location", "Added on"]);
  await expect(rows(page).getByRole("button")).toHaveText(["Remote job", "Hybrid job", "On-site job", "Default mode"]);
  await expect(rows(page).first().getByRole("cell")).toHaveText(["Remote job", "Acme", "Remote", "Barcelona", today]);
});

test("another job replaces the open one, and closing the pane leaves only the table", async ({ page }) => {
  await page.goto("/jobs");
  await rows(page).filter({ hasText: "Hybrid job" }).click();
  await expect(pane(page).getByRole("heading")).toHaveText("Hybrid job");
  await rows(page).getByRole("button", { name: "On-site job" }).click();
  await expect(pane(page).getByRole("heading")).toHaveText("On-site job");
  await expect(rows(page).and(page.locator("[aria-selected=true]"))).toHaveText([/On-site job/]);
  await pane(page).getByRole("button", { name: "Close" }).click();
  await expect(pane(page)).toBeHidden();
  await expect(rows(page).and(page.locator("[aria-selected=true]"))).toHaveCount(0);
});

test("the form keeps what I entered while I look at a job, and is empty after a job is added", async ({ page }) => {
  await page.goto("/jobs");
  await openForm(page);
  await page.getByLabel("JD text").fill("A long pasted text");
  await rows(page).getByRole("button", { name: "Hybrid job" }).click();
  await openForm(page);
  await expect(page.getByLabel("JD text")).toHaveValue("A long pasted text");
  await pane(page).getByRole("button", { name: "Close" }).click();
  await openForm(page);
  await expect(page.getByLabel("JD text")).toHaveValue("A long pasted text");
  await fill(page, "Added after a look");
  await expect(pane(page).getByRole("heading")).toHaveText("Added after a look");
  await openForm(page);
  for (const label of ["Company", "Title", "Location", "URL (optional)", "JD text"]) await expect(page.getByLabel(label)).toHaveValue("");
});

test("names a missing required field, keeps the entered values and stores nothing", async ({ page }) => {
  await page.goto("/jobs");
  const before = await rows(page).count();
  await fill(page, "Kept title", { company: "   ", workMode: "Remote" });
  await expect(page.getByText("Fill in: Company")).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("Kept title");
  await expect(page.getByLabel("Work mode")).toHaveValue("remote");
  await expect(page.getByLabel("JD text")).toHaveValue("Build things in Java.");
  await page.reload();
  await expect(rows(page)).toHaveCount(before);
});

test("shows the stored job on a duplicate, and keeps different levels apart", async ({ page }) => {
  await page.goto("/jobs");
  await fill(page, "Software Engineer I");
  await expect(rows(page).first()).toContainText("Software Engineer I");
  const count = await rows(page).count();
  await fill(page, "software engineer, i", { company: "ACME" });
  await expect(page.getByText("This job is already in the list: Software Engineer I at Acme")).toBeVisible();
  await expect(rows(page)).toHaveCount(count);
  await fill(page, "Software Engineer II");
  await expect(rows(page)).toHaveCount(count + 1);
});
