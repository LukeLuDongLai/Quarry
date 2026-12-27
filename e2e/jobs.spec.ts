import { expect, test, type Page } from "@playwright/test";
import { startFromEmptyDatabase } from "./empty-database.ts";

startFromEmptyDatabase();

const list = (page: Page) => page.getByRole("list", { name: "Added jobs" }).locator("> li");
async function fill(page: Page, title: string, more: { url?: string; workMode?: string; company?: string } = {}) {
  await page.getByLabel("Company").fill(more.company ?? "Acme");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Location").fill("Barcelona");
  if (more.workMode) await page.getByLabel("Work mode").selectOption(more.workMode);
  if (more.url) await page.getByLabel("URL (optional)").fill(more.url);
  await page.getByLabel("JD text").first().fill("Build things in Java.");
  await page.getByRole("button", { name: "Add job" }).click();
}

test("adds jobs with every work mode, with and without a URL, and keeps them after a reload", async ({ page }) => {
  await page.goto("/jobs");
  await expect(page.getByLabel("Work mode")).toHaveValue("not-stated");
  await fill(page, "Default mode", { url: "https://example.com/jobs/1" });
  await expect(list(page).first()).toContainText("Default mode at Acme, Barcelona (Not stated)");
  await expect(list(page).first()).toContainText("https://example.com/jobs/1");
  await expect(page.getByLabel("Company")).toHaveValue("");
  for (const workMode of ["On-site", "Hybrid", "Remote"]) {
    await fill(page, `${workMode} job`, { workMode });
    await expect(list(page).first()).toContainText(`${workMode} job at Acme, Barcelona (${workMode})`);
  }
  await page.reload();
  await expect(list(page)).toHaveCount(4);
  await expect(list(page).first()).toContainText("source: manual, no profile version");
});

test("names a missing required field, keeps the entered values and stores nothing", async ({ page }) => {
  await page.goto("/jobs");
  const before = await list(page).count();
  await fill(page, "Kept title", { company: "   ", workMode: "Remote" });
  await expect(page.getByText("Fill in: Company")).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("Kept title");
  await expect(page.getByLabel("Work mode")).toHaveValue("remote");
  await expect(page.getByLabel("JD text").first()).toHaveValue("Build things in Java.");
  await page.reload();
  await expect(list(page)).toHaveCount(before);
});

test("shows the stored job on a duplicate, and keeps different levels apart", async ({ page }) => {
  await page.goto("/jobs");
  await fill(page, "Software Engineer I");
  await expect(list(page).first()).toContainText("Software Engineer I at");
  const count = await list(page).count();
  await fill(page, "software engineer, i", { company: "ACME" });
  await expect(page.getByText("This job is already in the list: Software Engineer I at Acme")).toBeVisible();
  await expect(list(page)).toHaveCount(count);
  await fill(page, "Software Engineer II");
  await expect(list(page)).toHaveCount(count + 1);
});
