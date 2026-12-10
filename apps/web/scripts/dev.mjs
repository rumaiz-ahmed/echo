// Local dev for the site: Vite (with hot reload) proxies /api to
// `wrangler pages dev`, which runs Pages Functions and the FEED binding.
// Start the feed Worker too (root `pnpm dev` does both).
import { spawn, spawnSync } from "node:child_process";

const run = (cmd, args) => spawn(cmd, args, { stdio: "inherit", shell: true });
spawnSync("pnpm", ["exec", "vite", "build"], { stdio: "inherit", shell: true });
const procs = [
  run("pnpm", ["exec", "wrangler", "pages", "dev", "--port", "8788", "--inspector-port", "9231"]),
  run("pnpm", ["exec", "vite"]),
];
const stop = () => procs.forEach((p) => p.kill());
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
