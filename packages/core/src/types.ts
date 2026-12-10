/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

export interface PublicPost {
  id: string;
  parentId: string | null;
  body: string;
  createdAt: number;
  expiresAt: number;
}

export interface FeedPost extends PublicPost {
  replies: PublicPost[];
}

export interface FeedResponse {
  posts: FeedPost[];
  now: number;
}

/** Stable error codes the UI turns into kind messages. */
export type ErrorCode =
  | "empty"
  | "too_long"
  | "not_text"
  | "bad_request"
  | "rate_limited"
  | "feed_full"
  | "parent_gone"
  | "not_found"
  | "human_check_failed"
  | "server_error";

export interface ApiError {
  error: ErrorCode;
  retryAfterMs?: number;
}
