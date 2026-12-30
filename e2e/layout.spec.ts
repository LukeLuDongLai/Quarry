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
  for (const width of [720, 1023]) for (const path of ["/profile", "/jobs", "/settings"]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(path);
    const links = (await pageLinks(page).boundingBox())!;
    const main = (await page.getByRole("main").boundingBox())!;
    expect(links.y + links.height).toBeLessThanOrEqual(main.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test.describe("with 40 stored jobs", () => {
  test.beforeAll(() => {
    const dataDir = process.env.QUARRY_DATA_DIR!;
    const db = openDb(dataDir);
    for (let i = 1; i <= 40; i++)
      addJob({ db, dataDir }, { company: "Formiga Logistics", title: `Job ${i}`, location: "Barcelona", workMode: "not-stated", url: "", jdText: "Build things.\n".repeat(80) });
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

  test("no window cuts off the jobs or needs sideways scrolling, with and without an open job", async ({ page }) => {
    for (const width of [500, 720, 820, 1023, 1024, 1200, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/jobs");
      const hidden = () => page.evaluate(() => [document.documentElement, document.querySelector("main .scroll")!].map((area) => area.scrollWidth - area.clientWidth));
      expect(await hidden(), `${width}, closed`).toEqual([0, 0]);
      await page.getByRole("button", { name: "Job 40", exact: true }).click();
      await expect.poll(() => moving(page)).toEqual([]);
      expect(await hidden(), `${width}, open`).toEqual([0, 0]);
    }
  });

  test("in a narrow window, opening a job goes to its details, and closing them goes back to the job", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await page.goto("/jobs");
    const job = page.getByRole("button", { name: "Job 20", exact: true });
    for (let i = 0; i < 2; i++) {
      await job.click();
      await expect(pane(page).getByRole("heading")).toBeInViewport();
      await expect(pane(page).getByRole("group")).toBeFocused();
      await job.scrollIntoViewIfNeeded(); // the second time, the same job is chosen again
    }
    await pane(page).getByRole("button", { name: "Close" }).click();
    await expect(job).toBeFocused();
    await expect(job).toBeInViewport({ ratio: 1 });
  });

  test("another job starts at its top, and closing the pane goes back to the job that was open", async ({ page }) => {
    await page.goto("/jobs");
    await page.getByRole("button", { name: "Job 40", exact: true }).click();
    await pane(page).getByRole("group").evaluate((area) => { area.scrollTop = 300; });
    const last = page.getByRole("button", { name: "Job 3", exact: true });
    await last.click();
    await expect(pane(page).getByRole("heading")).toHaveText("Job 3");
    expect(await pane(page).getByRole("group").evaluate((area) => area.scrollTop)).toBe(0);
    await pane(page).getByRole("button", { name: "Close" }).click();
    await expect(last).toBeFocused();
    await expect(last).toBeInViewport({ ratio: 1 });
    await page.getByRole("button", { name: "Add a job" }).click();
    await pane(page).getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("button", { name: "Add a job" })).toBeFocused();
  });

  test("the table header never covers the job that has the focus", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await page.goto("/jobs");
    await page.getByRole("button", { name: "Job 1", exact: true }).focus();
    for (let i = 2; i <= 40; i++) {
      await page.keyboard.press("Shift+Tab");
      const gap = await page.evaluate(() => document.activeElement!.getBoundingClientRect().top - document.querySelector("th")!.getBoundingClientRect().bottom);
      expect(gap, `Job ${i}`).toBeGreaterThanOrEqual(0);
    }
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
