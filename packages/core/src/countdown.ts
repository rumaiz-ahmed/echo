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
  return r ? `disappears in ${r}` : "gone";
}

/** "8s", "2m" for rate limit messages. */
export function formatWait(ms: number): string {
  const s = Math.max(1, Math.ceil(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.ceil(s / 60)}m`;
}
