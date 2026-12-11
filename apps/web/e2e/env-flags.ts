/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { readFileSync } from "node:fs";

/**
 * Turn a test-only KEY=VALUE file into explicit wrangler flags. `--env-file`
 * is not applied to Worker bindings in every environment (CI had no
 * .dev.vars to fall back on), so tests pass every value on the command line.
 */
export function envFlags(file: string, kind: "pages" | "worker"): string {
  return readFileSync(new URL(file, import.meta.url), "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      const k = l.slice(0, i);
      const v = l.slice(i + 1);
      return kind === "pages" ? `--binding ${k}=${v}` : `--var ${k}:${v}`;
    })
    .join(" ");
}
