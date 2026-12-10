/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { countdownLabel } from "@echo/core";

export function Countdown({ expiresAt, now }: { expiresAt: number; now: number }) {
  const label = countdownLabel(expiresAt - now);
  return (
    <time dateTime={new Date(expiresAt).toISOString()} className="text-xs tabular-nums text-neutral-400">
      {label}
    </time>
  );
}
