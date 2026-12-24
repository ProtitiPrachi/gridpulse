import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  use: { baseURL: "http://localhost:3000", channel: "chrome", viewport: { width: 1440, height: 900 } },
  webServer: { command: "npm run dev", url: "http://localhost:3000", reuseExistingServer: true },
});
