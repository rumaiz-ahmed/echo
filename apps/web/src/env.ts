/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { createEnv } from "@t3-oss/env-core";
import * as z from "zod/mini";

/**
 * Public (client) settings. Only VITE_ variables can be here, and they end up
 * in the browser bundle, so never put secrets in this file.
 * Server secrets live in server/env.ts.
 */
export const clientSchema = {
  VITE_TURNSTILE_SITE_KEY: z.string().check(z.minLength(1)),
  VITE_REPO_URL: z.url(),
  VITE_MAX_POST_LENGTH: z.coerce.number().check(z.int(), z.minimum(1), z.maximum(2000)),
  VITE_POLL_MS: z.coerce.number().check(z.int(), z.minimum(2000), z.maximum(600_000)),
};

export function parseClientEnv(runtimeEnv: Record<string, string | boolean | undefined>) {
  return createEnv({
    clientPrefix: "VITE_",
    client: clientSchema,
    runtimeEnv,
    isServer: false,
    emptyStringAsUndefined: true,
    onValidationError: (issues) => {
      const list = issues.map((i) => `${i.path?.map(String).join(".") ?? "?"}: ${i.message}`).join("; ");
      throw new Error(`Echo: invalid public environment. ${list}`);
    },
  });
}
