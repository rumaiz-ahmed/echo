/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
// Local load test. Run ONLY against the local stack (node scripts/serve-test-stack.mjs),
// never against production. Two phases:
//   1. Realistic: 200 readers polling every 15s (~13 req/s) + 20 posters (1 post / 10s each).
//   2. Stress: 200 readers + 20 posters as fast as they can, to find headroom.
// Each poster uses its own fake IP so rate limits behave as they would for real people.
import autocannon from "autocannon";

const BASE = process.env.LOAD_URL ?? "http://127.0.0.1:8798";
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(BASE)) {
  console.error("Refusing to load-test anything but a local address.");
  process.exit(1);
}
const DURATION = Number(process.env.LOAD_SECONDS ?? 30);

const run = (opts) =>
  new Promise((resolve, reject) => autocannon(opts, (err, res) => (err ? reject(err) : resolve(res))));

function posters(overallRate) {
  let n = 0;
  return run({
    url: `${BASE}/api/posts`,
    title: "posters",
    connections: 20,
    duration: DURATION,
    ...(overallRate ? { overallRate } : {}),
    requests: [
      {
        method: "POST",
        setupRequest: (req) => ({
          ...req,
          headers: { "content-type": "application/json", "cf-connecting-ip": `load-${process.pid}-${n++}` },
          body: JSON.stringify({ body: `Load test post ${n}: how was your day?`, turnstileToken: "x" }),
        }),
      },
    ],
  });
}

function readers(overallRate) {
  return run({
    url: `${BASE}/api/feed`,
    title: "readers",
    connections: 200,
    duration: DURATION,
    ...(overallRate ? { overallRate } : {}),
  });
}

function summarize(name, r) {
  const total = r.requests.sent || r.latency.totalCount;
  const bad = r.errors + r.timeouts + (r["5xx"] ?? 0);
  return {
    phase: name,
    who: r.title,
    "req/s": Math.round(r.requests.average),
    total,
    "p50 ms": r.latency.p50,
    "p97.5 ms": r.latency.p97_5, // autocannon reports p90 and p97.5, not p95
    "p99 ms": r.latency.p99,
    "error rate": `${((bad / Math.max(1, total)) * 100).toFixed(2)}%`,
    "429s": r.statusCodeStats?.["429"]?.count ?? 0,
  };
}

const rows = [];
console.log(`Phase 1: realistic (${DURATION}s)…`);
const [r1, p1] = await Promise.all([readers(Math.round(200 / 15)), posters(2)]);
rows.push(summarize("realistic", r1), summarize("realistic", p1));
console.log(`Phase 2: stress (${DURATION}s)…`);
const [r2, p2] = await Promise.all([readers(0), posters(0)]);
rows.push(summarize("stress", r2), summarize("stress", p2));
console.table(rows);

const rps = r1.requests.average + p1.requests.average;
console.log(
  `Realistic load is ~${rps.toFixed(0)} req/s on one Durable Object: ${((rps / 1000) * 100).toFixed(1)}% of Cloudflare's\n` +
    "documented soft limit of 1,000 req/s per object, so a single global feed has lots of headroom.",
);
const realisticPerDay = (r1.requests.average + p1.requests.average) * 86400;
console.log(
  `At the realistic rate, Echo would make ~${Math.round(realisticPerDay).toLocaleString()} requests/day.\n` +
    "Workers Free plan: 100,000 requests/day (Pages Functions count toward this), and Durable Objects\n" +
    "Free: 100,000 requests/day. So ~200 readers polling all day would exceed the free plan; the app\n" +
    "only polls while the tab is visible, which keeps real usage far lower.",
);
const failed = rows.some((r) => r.phase === "realistic" && parseFloat(r["error rate"]) > 1);
process.exit(failed ? 1 : 0);
