/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** "3h 12m", "12m", "under a minute", or "" when expired. */
export function formatRemaining(ms: number): string {
  if (ms <= 0) return "";
  if (ms < 60_000) return "under a minute";
  const totalMin = Math.ceil(ms / 60_000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function countdownLabel(ms: number): string {
  const r = formatRemaining(ms);
  return r ? `fades in ${r}` : "gone";
}

/** Long form for screen readers and tooltips. */
export function countdownLongLabel(ms: number): string {
  const r = formatRemaining(ms);
  return r ? `disappears in ${r}` : "gone";
}

/** Short age like a feed timestamp: "now", "12m", "3h". */
export function formatAge(ms: number): string {
  if (ms < 60_000) return "now";
  const min = Math.floor(ms / 60_000);
  if (min < 60) return `${min}m`;
  return `${Math.floor(min / 60)}h`;
}

/** "8s", "2m" for rate limit messages. */
export function formatWait(ms: number): string {
  const s = Math.max(1, Math.ceil(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.ceil(s / 60)}m`;
}
