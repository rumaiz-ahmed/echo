/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
// Lighthouse CI: mobile emulation (Lighthouse default), median of 5 runs.
// Budgets fail the build. Run `node scripts/serve-test-stack.mjs` first
// (CI does this in a background step).
module.exports = {
  ci: {
    collect: {
      url: ["http://127.0.0.1:8798/", "http://127.0.0.1:8798/privacy"],
      numberOfRuns: 5,
      chromePath: process.env.CHROME_PATH || undefined,
      settings: { chromeFlags: "--headless=new --no-sandbox" },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.95 }],
        "categories:accessibility": ["error", { minScore: 1 }],
        "categories:best-practices": ["error", { minScore: 1 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2000 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.05 }],
        "total-blocking-time": ["error", { maxNumericValue: 150 }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci/reports" },
  },
};
