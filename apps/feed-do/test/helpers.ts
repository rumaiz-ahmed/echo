/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { env } from "cloudflare:workers";
import { runInDurableObject } from "cloudflare:test";
import type { Feed } from "../src/feed";

export const MIN = 60_000;
export const HOUR = 60 * MIN;
// Far in the future so real alarms never fire on their own during tests.
export const T0 = Date.UTC(2030, 0, 1, 12, 0);

export function ip(n: number): string {
  return n.toString(16).padStart(64, "0");
}

/** A fresh feed with a fake clock we control. */
export function freshFeed() {
  const stub = env.FEED.get(env.FEED.newUniqueId());
  let t = T0;
  const run = <R>(fn: (feed: Feed, state: DurableObjectState) => R | Promise<R>) =>
    runInDurableObject(stub, async (feed: Feed, state) => {
      feed.now = () => t;
      return fn(feed, state);
    });
  return {
    stub,
    run,
    advance(ms: number) {
      t += ms;
    },
    get now() {
      return t;
    },
  };
}
