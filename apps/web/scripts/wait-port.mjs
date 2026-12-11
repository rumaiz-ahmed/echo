/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
// Wait until a local port accepts connections, then a short grace period so
// wrangler's local registry entry is written. Usage: node wait-port.mjs 8797
import net from "node:net";

const port = Number(process.argv[2]);
const deadline = Date.now() + 120_000;
for (;;) {
  const up = await new Promise((resolve) => {
    const s = net.connect(port, "127.0.0.1", () => (s.destroy(), resolve(true)));
    s.on("error", () => (s.destroy(), resolve(false)));
  });
  if (up) break;
  if (Date.now() > deadline) {
    console.error(`Port ${port} never opened.`);
    process.exit(1);
  }
  await new Promise((r) => setTimeout(r, 300));
}
await new Promise((r) => setTimeout(r, 2000));
