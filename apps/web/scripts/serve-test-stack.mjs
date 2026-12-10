/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
// Starts a production-like local stack: the built site on `wrangler pages dev`
// (real _headers + Functions) and a separately named feed Worker.
// Used by Lighthouse CI and the load test. Never touches Cloudflare.
//
//   node scripts/serve-test-stack.mjs [--seed N]
//
// Prints "STACK READY" when both are up and seeded.
import { spawn, spawnSync } from "node:child_process";
import net from "node:net";

const seedArg = process.argv.indexOf("--seed");
const SEED = seedArg > 0 ? Number(process.argv[seedArg + 1]) : 30;
const WEB = "http://127.0.0.1:8798";
const procs = [];
const run = (cmd, cwd) => {
  const p = spawn(cmd, { cwd, shell: true, stdio: ["ignore", "ignore", "inherit"] });
  procs.push(p);
  return p;
};
const stop = () => {
  for (const p of procs) {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(p.pid), "/T", "/F"], { stdio: "ignore" });
    else p.kill("SIGTERM");
  }
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

const waitPort = (port) =>
  new Promise((resolve) => {
    const t = () => {
      const s = net.connect(port, "127.0.0.1", () => (s.destroy(), resolve()));
      s.on("error", () => (s.destroy(), setTimeout(t, 300)));
    };
    t();
  });

if (!process.argv.includes("--no-build")) spawnSync("pnpm", ["exec", "vite", "build"], { stdio: "inherit", shell: true });
run(
  "pnpm exec wrangler dev --name echo-feed-perf --port 8797 --inspector-port 9250 --env-file ../web/e2e/perf.feed.env --persist-to ../web/.wrangler/perf-feed",
  "../feed-do",
);
await waitPort(8797);
run(
  "pnpm exec wrangler pages dev dist --do FEED=Feed@echo-feed-perf --port 8798 --inspector-port 9251 --env-file e2e/web.perf.env --persist-to .wrangler/perf-web",
  ".",
);
await waitPort(8798);

// Wait for the API to answer, then seed a few realistic posts.
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(`${WEB}/api/feed`)).ok) break;
  } catch {
    /* not up yet */
  }
  await new Promise((r) => setTimeout(r, 500));
}
const lines = [
  "Long day, but I finally finished the thing I'd been avoiding for weeks.",
  "Anyone have tips for falling asleep when your brain won't stop?",
  "Small win: I cooked a real dinner instead of ordering in.",
  "Feeling a bit lonely tonight. Just wanted to say it somewhere.",
  "Started a new job today. Everyone was kind. Still nervous.",
  "What do you do when a friend stops texting back?",
  "Went for a walk at sunset. Helped more than I expected.",
  "Exams next week. How do you stay calm?",
];
for (let i = 0; i < SEED; i++) {
  await fetch(`${WEB}/api/posts`, {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": `seed-${Date.now()}-${i}` },
    // Cloudflare's test secret accepts any token.
    body: JSON.stringify({ body: lines[i % lines.length], turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" }),
  }).catch(() => {});
}
console.log("STACK READY");
