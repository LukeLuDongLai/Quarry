import { expect, test, type Page } from "@playwright/test";
import { openDb } from "../src/core/db/client.ts";
import { addJob } from "../src/core/jobs/records.ts";
import { startFromEmptyDatabase } from "./empty-database.ts";

startFromEmptyDatabase();

const pageLinks = (page: Page) => page.getByRole("navigation", { name: "Pages" });

test("every page has the sidebar, which marks the page I am on", async ({ page }) => {
  await page.goto("/profile");
  for (const name of ["Jobs", "Settings", "Profile"]) {
    await pageLinks(page).getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(pageLinks(page).locator("[aria-current=page]")).toHaveText([name]);
  }
});

test("a narrow window stacks the sidebar above the page, without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 800 });
  for (const path of ["/profile", "/jobs", "/settings"]) {
    await page.goto(path);
    const links = (await pageLinks(page).boundingBox())!;
    const main = (await page.getByRole("main").boundingBox())!;
    expect(links.y + links.height).toBeLessThanOrEqual(main.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(720);
  }
});

test.describe("with 40 stored jobs", () => {
  test.beforeAll(() => {
    const dataDir = process.env.QUARRY_DATA_DIR!;
    const db = openDb(dataDir);
    for (let i = 1; i <= 40; i++)
      addJob({ db, dataDir }, { company: "Acme", title: `Job ${i}`, location: "Barcelona", workMode: "hybrid", url: "", jdText: "Build things.\n".repeat(80) });
    db.$client.close();
  });
  const pane = (page: Page) => page.getByRole("complementary");
  const moving = (page: Page) => page.evaluate(() => document.getAnimations().map((animation) => (animation as CSSAnimation).animationName));

  test("the title, the table header and the sidebar stay in view, and the pane keeps its position", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await page.goto("/jobs");
    await page.getByRole("button", { name: "Job 40", exact: true }).click();
    await pane(page).getByText("Build things.").evaluate((text) => { text.closest(".scroll")!.scrollTop = 300; });
    await page.getByRole("button", { name: "Job 1", exact: true }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("button", { name: "Job 1", exact: true })).toBeInViewport();
    await expect(page.getByRole("button", { name: "Job 40", exact: true })).not.toBeInViewport();
    for (const part of [page.getByRole("heading", { level: 1 }), page.getByRole("columnheader", { name: "Title" }), pageLinks(page)])
      await expect(part).toBeInViewport({ ratio: 1 });
    expect(await pane(page).getByText("Build things.").evaluate((text) => text.closest(".scroll")!.scrollTop)).toBe(300);
    expect(await page.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth])).toEqual([700, 1024]);
  });

  test("a job can be opened and closed with the keyboard, with the focus in view", async ({ page }) => {
    await page.goto("/jobs");
    await page.getByRole("button", { name: "Add a job" }).focus();
    await page.keyboard.press("Tab"); // the scroll area
    await page.keyboard.press("Tab");
    const first = page.getByRole("button", { name: "Job 40", exact: true });
    await expect(first).toBeFocused();
    expect(await first.evaluate((button) => getComputedStyle(button).outlineStyle)).toBe("solid");
    await page.keyboard.press("Enter");
    await expect(pane(page).getByRole("heading")).toHaveText("Job 40");
    const close = pane(page).getByRole("button", { name: "Close" });
    for (let i = 0; i < 40 && !(await close.evaluate((button) => button === document.activeElement)); i++) await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(pane(page)).toBeHidden();
    await expect(first).toBeFocused();
  });

  test("only the pane moves, and not when the system asks for reduced motion", async ({ page }) => {
    await page.goto("/jobs");
    expect(await moving(page)).toEqual([]);
    await page.getByRole("button", { name: "Job 40", exact: true }).click();
    expect(await moving(page)).toEqual(["slide-in"]);
    await page.getByRole("button", { name: "Job 39", exact: true }).click();
    await expect.poll(() => moving(page)).toEqual([]);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await page.getByRole("button", { name: "Job 40", exact: true }).click();
    await expect(pane(page)).toBeVisible();
    expect(await moving(page)).toEqual([]);
  });
});
