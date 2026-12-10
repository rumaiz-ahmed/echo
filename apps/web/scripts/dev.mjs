/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
// Local dev for the site: Vite (with hot reload) proxies /api to
// `wrangler pages dev`, which runs Pages Functions and the FEED binding.
// Root `pnpm dev` starts the feed Worker too; we wait for it so the
// Durable Object binding connects cleanly.
import { spawn, spawnSync } from "node:child_process";
import net from "node:net";

const run = (cmd, args) => spawn(cmd, args, { stdio: "inherit", shell: true });

function waitForPort(port, host = "127.0.0.1", timeoutMs = 60_000) {
  const start = Date.now();
  return new Promise((resolve) => {
    const tryOnce = () => {
      const s = net.connect(port, host, () => {
        s.destroy();
        resolve(true);
      });
      s.on("error", () => {
        s.destroy();
        if (Date.now() - start > timeoutMs) resolve(false);
        else setTimeout(tryOnce, 300);
      });
    };
    tryOnce();
  });
}

spawnSync("pnpm", ["exec", "vite", "build"], { stdio: "inherit", shell: true });
if (!(await waitForPort(8787))) {
  console.warn("Feed Worker not found on :8787. Start it with `pnpm --filter @echo/feed-do dev`.");
}
const procs = [
  run("pnpm", ["exec", "wrangler", "pages", "dev", "--port", "8788", "--inspector-port", "9231"]),
  run("pnpm", ["exec", "vite"]),
];
const stop = () => procs.forEach((p) => p.kill());
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
