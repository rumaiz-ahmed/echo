/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

export interface PublicPost {
  id: string;
  /** The post this one answers, or null for a top-level post. */
  parentId: string | null;
  /** The top-level post of the thread (its own id for a top-level post). */
  rootId: string;
  /** 0 for a top-level post, 1 for a reply, 2 for a reply to a reply, ... */
  depth: number;
  /** Random name like "calm_otter_42", or null for older posts. */
  author: string | null;
  body: string;
  createdAt: number;
  expiresAt: number;
}

export interface FeedPost extends PublicPost {
  /** Live, visible replies anywhere in the thread. */
  replyCount: number;
}

export interface FeedResponse {
  posts: FeedPost[];
  now: number;
}

export interface ThreadResponse {
  post: FeedPost;
  /** Every visible reply in the thread, oldest first. Build the tree with parentId. */
  replies: PublicPost[];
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
