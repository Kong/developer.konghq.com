import { defineConfig } from "@playwright/test";
import { baseURL } from "./support/base-url.js";

export default defineConfig({
  testDir: ".",
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  use: {
    baseURL,
    storageState: { cookies: [], origins: [] },
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
