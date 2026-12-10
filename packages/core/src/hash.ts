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
  const data = new TextEncoder().encode(`${secretSalt}|${dayKey(now)}|${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
