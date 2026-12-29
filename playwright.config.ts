import { defineConfig } from "@playwright/test";

const PORT = 3100;

// Run through `pnpm e2e`, which starts the Firestore and Auth emulators.
export default defineConfig({
  testDir: "./e2e",
  timeout: 240_000,
  expect: { timeout: 20_000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: `pnpm seed && pnpm build && pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: { GCP_PROJECT_ID: "demo-bancamos", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
