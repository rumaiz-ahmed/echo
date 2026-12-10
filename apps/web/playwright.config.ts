/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { defineConfig, devices } from "@playwright/test";

// E2E runs against the production build served by `wrangler pages dev`
// (real _headers, real Pages Functions) and a feed Worker with a 20s test TTL.
// The test Worker runs under its own name (echo-feed-e2e), so it never mixes
// with a `pnpm dev` stack that may be running at the same time.
const WEB = "http://127.0.0.1:8798";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: WEB, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: [
    {
      command:
        "pnpm --filter @echo/feed-do exec wrangler dev --name echo-feed-e2e --port 8797 --inspector-port 9240 --env-file ../web/e2e/feed.e2e.env --persist-to ../web/.wrangler/e2e-feed",
      port: 8797,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "ignore",
    },
    {
      command:
        "vite build && wrangler pages dev dist --do FEED=Feed@echo-feed-e2e --port 8798 --inspector-port 9241 --env-file e2e/web.e2e.env --persist-to .wrangler/e2e-web",
      url: WEB,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: "pipe",
    },
  ],
});
