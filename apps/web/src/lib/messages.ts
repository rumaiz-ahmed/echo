/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { formatWait, type ApiError, type ErrorCode } from "@echo/core";

/** Kind, plain-English messages. Raw error text is never shown. */
export function messageFor(err: ApiError | { error: "offline" }): string {
  switch (err.error as ErrorCode | "offline") {
    case "rate_limited":
      return `Slow down a little, try again in ${formatWait((err as ApiError).retryAfterMs ?? 10_000)}.`;
    case "empty":
      return "Write something first.";
    case "too_long":
      return "That's a bit long. Try trimming it down.";
    case "feed_full":
      return "Echo is full right now. Try again in a little while.";
    case "parent_gone":
      return "That post just faded away, so you can't reply anymore.";
    case "not_found":
      return "That post is already gone.";
    case "human_check_failed":
      return "We couldn't check that you're human. Please try again.";
    case "offline":
      return "You're offline. We'll catch up when you're back.";
    default:
      return "Something went wrong on our side. Please try again.";
  }
}
