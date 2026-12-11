/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { notify } from "./toast";
import type { FeedPost, PublicPost } from "@echo/core";
import { api } from "./api";
import { env } from "./env";
import { messageFor } from "./messages";

type Status = "loading" | "ready" | "error";

/**
 * Polls the feed while the tab is visible. Stops when hidden, refreshes on
 * return. Keeps the old list on errors, so nothing flashes or jumps.
 */
export function useFeed() {
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [offset, setOffset] = useState(0);
  const failing = useRef(false);
  // Posts you reported stay hidden for you, even before they hit the report limit.
  const hidden = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const loaded = useRef(false);
  const firstShown = useRef(false);
  const load = useCallback(async () => {
    const r = await api.feed(!loaded.current);
    loaded.current = true;
    if (r.ok) {
      const fresh = withoutHidden(r.data.posts, hidden.current);
      const apply = () => {
        setOffset(r.data.now - Date.now());
        setPosts(fresh);
        setStatus("ready");
      };
      // The first load is what people wait for: render it right away.
      // Later refreshes are not urgent, so typing and taps win.
      if (firstShown.current) startTransition(apply);
      else apply();
      firstShown.current = true;
      if (failing.current) notify("Back online", { id: "feed-status" });
      failing.current = false;
    } else {
      setStatus((s) => (s === "loading" ? "error" : s));
      if (!failing.current) {
        notify(r.error.error === "offline" ? messageFor(r.error) : "Couldn't refresh feed. Trying again…", {
          id: "feed-status",
        });
      }
      failing.current = true;
    }
  }, []);

  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      clearTimeout(timer.current);
      if (document.visibilityState === "visible") await load();
      if (!stopped && document.visibilityState === "visible") {
        timer.current = setTimeout(tick, failing.current ? Math.min(env.VITE_POLL_MS * 2, 60_000) : env.VITE_POLL_MS);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
      else clearTimeout(timer.current);
    };
    const onOffline = () => {
      notify(messageFor({ error: "offline" }), { id: "feed-status" });
      failing.current = true;
    };
    void tick();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", tick);
    window.addEventListener("offline", onOffline);
    // The connection may have dropped before we started listening.
    if (navigator.onLine === false) onOffline();
    return () => {
      stopped = true;
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", tick);
      window.removeEventListener("offline", onOffline);
    };
  }, [load]);

  /** Show your own post or reply right away, before the next poll. */
  const addLocal = useCallback((p: PublicPost) => {
    setPosts((list) => {
      if (p.parentId === null) return list.some((x) => x.id === p.id) ? list : [{ ...p, replies: [] }, ...list];
      return list.map((x) =>
        x.id === p.parentId && !x.replies.some((r) => r.id === p.id) ? { ...x, replies: [...x.replies, p] } : x,
      );
    });
  }, []);

  const removeLocal = useCallback((id: string) => {
    hidden.current.add(id);
    setPosts((list) =>
      list
        .filter((x) => x.id !== id)
        .map((x) => (x.replies.some((r) => r.id === id) ? { ...x, replies: x.replies.filter((r) => r.id !== id) } : x)),
    );
  }, []);

  return { posts, status, offset, addLocal, removeLocal, reload: load };
}

function withoutHidden(posts: FeedPost[], hidden: Set<string>): FeedPost[] {
  if (hidden.size === 0) return posts;
  return posts
    .filter((p) => !hidden.has(p.id))
    .map((p) => (p.replies.some((r) => hidden.has(r.id)) ? { ...p, replies: p.replies.filter((r) => !hidden.has(r.id)) } : p));
}
