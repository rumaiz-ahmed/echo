/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

/**
 * Server settings for Pages Functions. On Cloudflare these arrive as
 * bindings on context.env (secrets too), not process.env. Locally they
 * come from .dev.vars. Validated once per isolate, per env object.
 */
export function parseServerEnv(runtimeEnv: Record<string, unknown>) {
  const env = createEnv({
    server: {
      ENVIRONMENT: z.enum(["production", "development", "test"]),
      TURNSTILE_SECRET_KEY: z.string().min(1),
      IP_HASH_SALT: z.string().min(32, "use at least 32 random characters"),
      MAX_POST_LENGTH: int(1, 2_000),
      // Local load tests only: skip the Turnstile network call. Refused in production.
      TURNSTILE_TEST_BYPASS: z.enum(["true", "false"]).default("false"),
    },
    runtimeEnv: runtimeEnv as Record<string, string | undefined>,
    isServer: true,
    emptyStringAsUndefined: true,
    onValidationError: (issues) => {
      const list = issues.map((i) => `${i.path?.map(String).join(".") ?? "?"}: ${i.message}`).join("; ");
      throw new Error(`Echo: invalid server environment. ${list}`);
    },
  });
  if (env.ENVIRONMENT === "production" && env.TURNSTILE_TEST_BYPASS === "true") {
    throw new Error("Echo: TURNSTILE_TEST_BYPASS must never be set in production.");
  }
  return env;
}

export type ServerEnv = ReturnType<typeof parseServerEnv>;

const cache = new WeakMap<object, ServerEnv>();
export function serverEnv(bindings: object): ServerEnv {
  let parsed = cache.get(bindings);
  if (!parsed) {
    parsed = parseServerEnv(bindings as Record<string, unknown>);
    cache.set(bindings, parsed);
  }
  return parsed;
}
