/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import type { ApiError, FeedResponse, PublicPost, ThreadResponse } from "@echo/core";

export type Result<T> = { ok: true; data: T } | { ok: false; error: ApiError | { error: "offline" } };

async function call<T>(path: string, init?: RequestInit): Promise<Result<T>> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { ok: false, error: { error: "offline" } };
  }
  try {
    const res = await fetch(path, {
      ...init,
      headers: init?.body ? { "content-type": "application/json" } : undefined,
      // The first feed load reuses the <link rel=preload> request from index.html.
      cache: init?.cache ?? "no-store",
    });
    const data = (await res.json().catch(() => null)) as unknown;
    if (res.ok && data) return { ok: true, data: data as T };
    const err = data && typeof data === "object" && "error" in data ? (data as ApiError) : null;
    return { ok: false, error: err ?? { error: "server_error" } };
  } catch {
    return { ok: false, error: { error: navigator.onLine === false ? "offline" : "server_error" } };
  }
}

export const api = {
  feed: (first = false) => call<FeedResponse>("/api/feed", first ? { cache: "default" } : undefined),
  thread: (id: string) => call<ThreadResponse>(`/api/thread/${encodeURIComponent(id)}`),
  post: (body: string, turnstileToken: string, parentId?: string, author?: string) =>
    call<{ post: PublicPost }>("/api/posts", {
      method: "POST",
      body: JSON.stringify({ body, turnstileToken, parentId, author }),
    }),
  report: (id: string, turnstileToken: string) =>
    call<{ hidden: boolean }>("/api/report", { method: "POST", body: JSON.stringify({ id, turnstileToken }) }),
};
