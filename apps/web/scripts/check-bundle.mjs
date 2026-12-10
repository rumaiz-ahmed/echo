/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
// Fails if the JavaScript needed to show the home page grows past the budget.
// "Initial" = the entry chunk + its static imports + the home route chunk.
// Lazy chunks (privacy page, report dialog) are reported but not counted.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const BUDGET_KB = 150;
const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
const kb = (file) => gzipSync(readFileSync(`dist/${file}`)).length / 1024;

const initial = new Set();
const visit = (key) => {
  const c = manifest[key];
  if (!c || initial.has(c.file)) return;
  initial.add(c.file);
  (c.imports ?? []).forEach(visit);
};
const entryKey = Object.keys(manifest).find((k) => manifest[k].isEntry);
visit(entryKey);
const homeKey = Object.keys(manifest).find((k) => k.startsWith("src/routes/index.tsx"));
if (homeKey) visit(homeKey);

let total = 0;
for (const f of initial) {
  const s = kb(f);
  total += s;
  console.log(`  initial  ${s.toFixed(1).padStart(6)} KB  ${f}`);
}
for (const c of Object.values(manifest)) {
  if (c.file.endsWith(".js") && !initial.has(c.file)) console.log(`  lazy     ${kb(c.file).toFixed(1).padStart(6)} KB  ${c.file}`);
}
console.log(`Initial JS: ${total.toFixed(1)} KB gzipped (budget ${BUDGET_KB} KB)`);
if (total > BUDGET_KB) {
  console.error(`Over budget by ${(total - BUDGET_KB).toFixed(1)} KB.`);
  process.exit(1);
}
