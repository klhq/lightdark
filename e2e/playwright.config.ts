import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  testMatch: "*.e2e.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // No retries: a flaky result here should be looked at, not hidden.
  retries: 0,
  timeout: 20_000,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: { baseURL: "http://127.0.0.1:4173" },
  webServer: { command: "node serve.mjs", url: "http://127.0.0.1:4173/vanilla.html" },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "webkit", use: devices["Desktop Safari"] },
    { name: "android", use: devices["Pixel 7"] },
    { name: "iphone", use: devices["iPhone 15"] },
    // The installed browsers rather than Playwright's builds. Run with --project.
    { name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "edge", use: { ...devices["Desktop Edge"], channel: "msedge" } },
  ].filter(({ name }) => {
    const branded = name === "chrome" || name === "edge";
    return !branded || process.env.BRANDED === "1";
  }),
});
