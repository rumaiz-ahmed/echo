/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { useEffect, useState } from "react";
import { FADING_MS, countdownLabel, countdownLongLabel, formatAge } from "@echo/core";
import { useClock } from "@/lib/clock";

const EXIT_MS = 480;

/**
 * Dims in the last 10 minutes. On expiry or report, it stays mounted while it
 * dissolves, then tells the list to close the gap.
 */
export function useLifecycle(createdAt: number, expiresAt: number, onGone: () => void) {
  // Last 10 minutes of a 4h post (or the last quarter of a shorter test lifetime).
  const fadeWindow = Math.min(FADING_MS, (expiresAt - createdAt) / 4);
  // 0 = live, 1 = fading, 2 = expired. Re-renders only when this changes.
  const phase = useClock((now) => {
    const left = expiresAt - now;
    return left <= 0 ? 2 : left <= fadeWindow ? 1 : 0;
  });
  const [reported, setReported] = useState(false);
  const leaving = reported || phase === 2;
  useEffect(() => {
    if (!leaving) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(onGone, reduce ? 200 : EXIT_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);
  return { fading: phase === 1, leaving, report: () => setReported(true) };
}

/** Calm countdown. Text changes once a minute; screen readers get the long form. */
export function Countdown({ expiresAt }: { expiresAt: number }) {
  const short = useClock((now) => countdownLabel(expiresAt - now));
  const long = useClock((now) => countdownLongLabel(expiresAt - now));
  return (
    <time
      dateTime={new Date(expiresAt).toISOString()}
      aria-label={long}
      title={long}
      className="text-[13px] tabular-nums text-muted-foreground"
    >
      {short}
    </time>
  );
}

/** Name and age, like "calm_otter_42 · 12m". Older posts without a name show "anonymous". */
export function Meta({ author, createdAt }: { author: string | null; createdAt: number }) {
  const age = useClock((now) => formatAge(now - createdAt));
  return (
    <div className="flex min-w-0 items-baseline gap-1.5">
      <span className="truncate text-[15px] font-semibold leading-tight">{author ?? "anonymous"}</span>
      <time dateTime={new Date(createdAt).toISOString()} className="shrink-0 text-[14px] text-muted-foreground">
        {age}
      </time>
    </div>
  );
}

export const replyLabel = (n: number) => (n === 0 ? "Reply" : `${n} ${n === 1 ? "reply" : "replies"}`);
