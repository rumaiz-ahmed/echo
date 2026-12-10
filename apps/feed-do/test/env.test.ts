/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { describe, expect, it } from "vitest";
import { parseFeedEnv } from "../src/env";

const good = {
  ENVIRONMENT: "production",
  MAX_LIVE_POSTS: "5000",
  MAX_POST_LENGTH: "280",
  REPORT_HIDE_THRESHOLD: "3",
  RATE_MIN_INTERVAL_MS: "10000",
  RATE_MAX_PER_HOUR: "30",
  REPORT_MAX_PER_HOUR: "20",
};

describe("feed env", () => {
  it("parses and coerces valid values", () => {
    const env = parseFeedEnv(good);
    expect(env.MAX_LIVE_POSTS).toBe(5000);
    expect(env.TEST_TTL_MS).toBeUndefined();
  });
  it("fails clearly when a value is missing", () => {
    const { MAX_LIVE_POSTS: _, ...missing } = good;
    expect(() => parseFeedEnv(missing)).toThrow(/invalid environment.*MAX_LIVE_POSTS/);
  });
  it("fails clearly when a value is invalid", () => {
    expect(() => parseFeedEnv({ ...good, RATE_MAX_PER_HOUR: "lots" })).toThrow(/RATE_MAX_PER_HOUR/);
    expect(() => parseFeedEnv({ ...good, ENVIRONMENT: "staging" })).toThrow(/ENVIRONMENT/);
  });
  it("refuses the test-only TTL in production", () => {
    expect(() => parseFeedEnv({ ...good, TEST_TTL_MS: "5000" })).toThrow(/never be set in production/);
    expect(parseFeedEnv({ ...good, ENVIRONMENT: "test", TEST_TTL_MS: "5000" }).TEST_TTL_MS).toBe(5000);
  });
});
