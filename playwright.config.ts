import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
// Set PLAYWRIGHT_CHROMIUM_PATH to use a browser that is already installed.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;

export default defineConfig({
  testDir: "tests/e2e",
  // The specs share one database and build on each other, so they run in order.
  workers: 1,
  fullyParallel: false,
  reporter: [["list"]],
  timeout: 60_000,
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", launchOptions: executablePath ? { executablePath } : {} },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 900 } } }],
  webServer: { command: `npx tsx tests/helpers/e2e-server.ts ${PORT}`, url: `http://localhost:${PORT}/robots.txt`, reuseExistingServer: false, timeout: 60_000 },
});
