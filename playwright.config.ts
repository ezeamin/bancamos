import { defineConfig } from "@playwright/test";

const PORT = 3100;

const server = (port: number, command: string, env: Record<string, string> = {}) => ({
  command,
  url: `http://localhost:${port}/api/health`,
  reuseExistingServer: !process.env.CI,
  timeout: 300_000,
  env: { GCP_PROJECT_ID: "demo-bancamos", NEXT_TELEMETRY_DISABLED: "1", ...env },
});

// Run through `pnpm e2e`, which starts the Firestore and Auth emulators.
export default defineConfig({
  testDir: "./e2e",
  timeout: 240_000,
  expect: { timeout: 20_000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  // Safari's engine needs `pnpm exec playwright install webkit`, so it only runs locally
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    ...(process.env.CI ? [] : [{ name: "webkit", use: { browserName: "webkit" as const } }]),
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // CI has no GPU: three phones drawing glass in software miss the 10 second clock.
    // There it covers the version without WebGL; local runs cover the glass.
    launchOptions: process.env.CI ? { args: ["--disable-gpu", "--disable-webgl"] } : {},
  },
  // started in order: the second one reuses the build of the first
  webServer: [
    server(PORT, `pnpm seed && pnpm build && pnpm start -p ${PORT}`),
    server(PORT + 1, `pnpm start -p ${PORT + 1}`, { DEBUG_GAME: "true" }),
  ],
});
