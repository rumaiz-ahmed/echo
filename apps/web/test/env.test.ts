/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { describe, expect, it } from "vitest";
import { parseServerEnv } from "../server/env";
import { parseClientEnv } from "../src/env";

const server = {
  ENVIRONMENT: "production",
  TURNSTILE_SECRET_KEY: "secret",
  IP_HASH_SALT: "x".repeat(32),
  MAX_POST_LENGTH: "280",
};
const client = {
  VITE_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
  VITE_REPO_URL: "https://github.com/example/echo",
  VITE_MAX_POST_LENGTH: "280",
  VITE_POLL_MS: "15000",
};

describe("server env", () => {
  it("parses valid bindings", () => {
    expect(parseServerEnv(server).MAX_POST_LENGTH).toBe(280);
  });
  it("fails clearly on a missing secret", () => {
    const { TURNSTILE_SECRET_KEY: _, ...missing } = server;
    expect(() => parseServerEnv(missing)).toThrow(/invalid server environment.*TURNSTILE_SECRET_KEY/);
  });
  it("refuses the Turnstile test bypass in production", () => {
    expect(() => parseServerEnv({ ...server, TURNSTILE_TEST_BYPASS: "true" })).toThrow(/never be set in production/);
    expect(parseServerEnv({ ...server, ENVIRONMENT: "test", TURNSTILE_TEST_BYPASS: "true" }).TURNSTILE_TEST_BYPASS).toBe("true");
  });
  it("rejects a short salt", () => {
    expect(() => parseServerEnv({ ...server, IP_HASH_SALT: "short" })).toThrow(/IP_HASH_SALT/);
  });
});

describe("client env", () => {
  it("parses valid public values", () => {
    expect(parseClientEnv(client).VITE_POLL_MS).toBe(15000);
  });
  it("fails clearly on a bad repo URL or missing key", () => {
    expect(() => parseClientEnv({ ...client, VITE_REPO_URL: "not a url" })).toThrow(/VITE_REPO_URL/);
    const { VITE_TURNSTILE_SITE_KEY: _, ...missing } = client;
    expect(() => parseClientEnv(missing)).toThrow(/VITE_TURNSTILE_SITE_KEY/);
  });
  it("never exposes server secrets through the client schema", () => {
    const env = parseClientEnv({ ...client, IP_HASH_SALT: "x".repeat(32) } as Record<string, string>);
    expect("IP_HASH_SALT" in env).toBe(false);
  });
});
