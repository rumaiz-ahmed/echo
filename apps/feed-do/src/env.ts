/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

/** Validate the Worker's bindings. Throws a clear error if anything is missing or wrong. */
export function parseFeedEnv(runtimeEnv: Record<string, unknown>) {
  const env = createEnv({
    server: {
      ENVIRONMENT: z.enum(["production", "development", "test"]),
      MAX_LIVE_POSTS: int(1, 100_000),
      MAX_POST_LENGTH: int(1, 2_000),
      REPORT_HIDE_THRESHOLD: int(1, 100),
      RATE_MIN_INTERVAL_MS: int(0, 3_600_000),
      RATE_MAX_PER_HOUR: int(1, 10_000),
      REPORT_MAX_PER_HOUR: int(1, 10_000),
      // Test-only short lifetime. Refused in production (see below).
      TEST_TTL_MS: int(1_000, 86_400_000).optional(),
    },
    runtimeEnv: runtimeEnv as Record<string, string | undefined>,
    isServer: true,
    emptyStringAsUndefined: true,
    onValidationError: (issues) => {
      const list = issues.map((i) => `${i.path?.map(String).join(".") ?? "?"}: ${i.message}`).join("; ");
      throw new Error(`Echo feed Worker: invalid environment. ${list}`);
    },
  });
  if (env.ENVIRONMENT === "production" && env.TEST_TTL_MS !== undefined) {
    throw new Error("Echo feed Worker: TEST_TTL_MS must never be set in production.");
  }
  return env;
}

export type FeedEnv = ReturnType<typeof parseFeedEnv>;
