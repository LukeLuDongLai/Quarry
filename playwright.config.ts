import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

// The config is loaded again in every worker; the environment keeps one folder for the whole run.
process.env.QUARRY_DATA_DIR ??= mkdtempSync(join(tmpdir(), "quarry-e2e-"));

const port = 3100;

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  // One server and one database: the test files run one at a time.
  workers: 1,
  forbidOnly: true,
  use: { ...devices["Desktop Chrome"], baseURL: `http://127.0.0.1:${port}`, trace: "retain-on-failure" },
  webServer: {
    command: `npm run db:migrate && npm run build && npm start -- -p ${port}`,
    url: `http://127.0.0.1:${port}/profile`,
    reuseExistingServer: false,
    env: { QUARRY_AI_ENGINE: "fake", QUARRY_DATA_DIR: process.env.QUARRY_DATA_DIR, PATH: `${join(import.meta.dirname, "e2e/bin")}:${process.env.PATH}` },
  },
});
