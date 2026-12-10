/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import type { parseClientEnv } from "../env";

/**
 * Public settings. Vite bakes these into the bundle at build time, and
 * vite.config.ts validates them with T3 Env (src/env.ts) before building,
 * so a missing or bad value fails the build. That means the browser does
 * not need to ship a validator; it only converts the numbers.
 */
type ClientEnv = ReturnType<typeof parseClientEnv>;

export const env: ClientEnv = {
  VITE_TURNSTILE_SITE_KEY: import.meta.env.VITE_TURNSTILE_SITE_KEY,
  VITE_REPO_URL: import.meta.env.VITE_REPO_URL,
  VITE_MAX_POST_LENGTH: Number(import.meta.env.VITE_MAX_POST_LENGTH),
  VITE_POLL_MS: Number(import.meta.env.VITE_POLL_MS),
};
