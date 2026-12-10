/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { useEffect, useSyncExternalStore, type ReactNode } from "react";

/**
 * One shared clock (server-corrected) that ticks every second.
 * Components read it through a selector and only re-render when the value
 * they show changes (e.g. "fades in 3h 12m" changes once a minute), so a
 * full feed is not re-rendered every second.
 */
let offset = 0;
let now = Date.now();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function tick() {
  now = Date.now() + offset;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  if (!timer) timer = setInterval(tick, 1000);
  return () => {
    listeners.delete(l);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

export function useClock<T>(select: (now: number) => T): T {
  return useSyncExternalStore(subscribe, () => select(now));
}

export function ClockProvider({ offset: o, children }: { offset: number; children: ReactNode }) {
  useEffect(() => {
    offset = o;
    tick();
  }, [o]);
  return <>{children}</>;
}
