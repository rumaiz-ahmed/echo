/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { formatWait, type ApiError, type ErrorCode } from "@echo/core";

/** Kind, plain-English messages. Raw error text is never shown. */
export function messageFor(err: ApiError | { error: "offline" }): string {
  switch (err.error as ErrorCode | "offline") {
    case "rate_limited":
      return `Slow down a little. Try again in ${formatWait((err as ApiError).retryAfterMs ?? 10_000)}.`;
    case "empty":
      return "Write something first.";
    case "too_long":
      return "That's a little long. Try trimming it.";
    case "feed_full":
      return "Echo is full right now. Try again soon.";
    case "parent_gone":
      return "This post just faded, so replies are closed.";
    case "not_found":
      return "This post is already gone.";
    case "human_check_failed":
      return "Couldn't verify you're human. Try again.";
    case "offline":
      return "No internet connection";
    default:
      return "Something went wrong. Try again.";
  }
}
