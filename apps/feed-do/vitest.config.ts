/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        // Small limits so tests are quick. Production values live in wrangler.jsonc.
        bindings: {
          ENVIRONMENT: "test",
          MAX_LIVE_POSTS: "10",
          REPORT_HIDE_THRESHOLD: "3",
          RATE_MIN_INTERVAL_MS: "10000",
          RATE_MAX_PER_HOUR: "30",
          REPORT_MAX_PER_HOUR: "5",
        },
      },
    }),
  ],
});
