import { defineConfig, devices } from "@playwright/test";

import fs from "node:fs";

// Use a system Chrome when present (or CHROME_PATH); otherwise Playwright's bundled Chromium.
const chromePath = process.env.CHROME_PATH || (fs.existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined);
const launchOptions = chromePath ? { executablePath: chromePath } : {};

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  // On CI: retry flaky tests and report failures as GitHub annotations.
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : [["list"]],
  use: {
    baseURL: "http://localhost:4173",
    launchOptions,
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npx serve out -l 4173 --no-clipboard",
    url: "http://localhost:4173",
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions } },
    { name: "desktop", use: { viewport: { width: 1366, height: 900 }, launchOptions } },
  ],
});
