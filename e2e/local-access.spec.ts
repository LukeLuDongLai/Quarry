import { connect } from "node:net";
import { networkInterfaces } from "node:os";
import { expect, test } from "@playwright/test";
import { startFromEmptyDatabase } from "./empty-database.ts";

startFromEmptyDatabase();

for (const [path, heading] of [["/profile", "Profile"], ["/jobs", "Jobs"], ["/settings", "Settings"]]) {
  test(`${path} opens on this Mac without a login`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  });
}

test("the network address of this Mac does not accept connections", async ({ baseURL }) => {
  const address = Object.values(networkInterfaces()).flat().find((a) => a && !a.internal && a.family === "IPv4")?.address;
  test.skip(!address, "This Mac is not on a network.");
  const result = await new Promise((resolve) => {
    const socket = connect({ host: address, port: Number(new URL(baseURL!).port), timeout: 3000 });
    socket.once("connect", () => { socket.destroy(); resolve("connected"); });
    socket.once("error", () => resolve("failed"));
    socket.once("timeout", () => { socket.destroy(); resolve("failed"); });
  });
  expect(result).toBe("failed");
});
