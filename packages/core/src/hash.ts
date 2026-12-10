/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** UTC day key, e.g. "2026-12-10". The salt effectively rotates daily. */
export function dayKey(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

/**
 * One-way hash of an IP. Same IP + same UTC day = same hash.
 * A new day gives a new, unlinkable hash. The raw IP is never stored.
 */
export async function hashIp(ip: string, secretSalt: string, now: number): Promise<string> {
  const data = new TextEncoder().encode(`${secretSalt}|${dayKey(now)}|${normalizeIp(ip)}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's hash and yesterday's, so limits and de-duplication don't reset at UTC midnight. */
export async function hashIpPair(ip: string, secretSalt: string, now: number): Promise<{ current: string; previous: string }> {
  const [current, previous] = await Promise.all([hashIp(ip, secretSalt, now), hashIp(ip, secretSalt, now - DAY_MS)]);
  return { current, previous };
}

/**
 * Reduce an address to what one subscriber controls: IPv4 stays whole,
 * IPv6 is cut to its /64 (one home or one server usually gets a whole /64,
 * so every address in it must count as the same person).
 */
export function normalizeIp(raw: string): string {
  let ip = raw.trim().toLowerCase();
  const zone = ip.indexOf("%");
  if (zone >= 0) ip = ip.slice(0, zone);
  if (!ip.includes(":")) return ip;
  const mapped = /^(?:0{0,4}:){0,5}(?:0{0,4}:)?ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip) ?? /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip);
  if (mapped) return mapped[1]!;
  const halves = ip.split("::");
  if (halves.length > 2) return ip;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return ip;
  const groups = [...head, ...Array(missing).fill("0"), ...tail];
  if (!groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return ip;
  return `${groups.slice(0, 4).map((g) => g.padStart(4, "0")).join(":")}::/64`;
}
