/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import type { FeedPost, PublicPost } from "@echo/core";
import { api } from "./api";
import { env } from "./env";
import { messageFor } from "./messages";
import { notify } from "./toast";

type Status = "loading" | "ready" | "gone" | "error";

/** Loads one thread and keeps it fresh while the tab is visible, like the feed. */
export function useThread(id: string) {
  const [post, setPost] = useState<FeedPost | null>(null);
  const [replies, setReplies] = useState<PublicPost[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [offset, setOffset] = useState(0);
  const hidden = useRef(new Set<string>());
  const failing = useRef(false);
  const shown = useRef(false);

  const load = useCallback(async () => {
    const r = await api.thread(id);
    if (r.ok) {
      const apply = () => {
        setOffset(r.data.now - Date.now());
        setPost(r.data.post);
        setReplies(r.data.replies.filter((x) => !hidden.current.has(x.id)));
        setStatus("ready");
      };
      if (shown.current) startTransition(apply);
      else apply();
      shown.current = true;
      failing.current = false;
    } else if (r.error.error === "not_found") {
      setStatus("gone");
    } else {
      setStatus((s) => (s === "loading" ? "error" : s));
      if (!failing.current) notify(r.error.error === "offline" ? messageFor(r.error) : "Couldn't refresh this thread. Trying again…", { id: "thread-status" });
      failing.current = true;
    }
  }, [id]);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    shown.current = false;
    setStatus("loading");
    const tick = async () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") await load();
      if (!stopped && document.visibilityState === "visible") timer = setTimeout(tick, env.VITE_POLL_MS);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
      else clearTimeout(timer);
    };
    void tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  /** Show your own reply right away. */
  const addLocal = useCallback((p: PublicPost) => {
    setReplies((list) => (list.some((x) => x.id === p.id) ? list : [...list, p]));
  }, []);

  /** Hide a reply (and, by the tree, its branch) for you. Hiding the main post means it is gone. */
  const removeLocal = useCallback(
    (rid: string) => {
      hidden.current.add(rid);
      if (rid === id) setStatus("gone");
      else setReplies((list) => list.filter((x) => x.id !== rid));
    },
    [id],
  );

  return { post, replies, status, offset, addLocal, removeLocal };
}
