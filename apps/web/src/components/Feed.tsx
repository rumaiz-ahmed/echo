/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { startTransition, useEffect, useRef, useState } from "react";
import type { FeedPost, PublicPost } from "@echo/core";
import { Skeleton } from "@/components/ui/skeleton";
import { useFlip } from "@/lib/useFlip";
import { PostCard } from "./PostCard";

const SEEDS = [
  "How was your day?",
  "What's one small win from today?",
  "What's weighing on you tonight?",
  "Need advice? Ask here.",
];

type Props = {
  posts: FeedPost[];
  status: "loading" | "ready" | "error";
  onPosted: (p: PublicPost) => void;
  onGone: (id: string) => void;
  onSeed: (prompt: string) => void;
};

const FIRST = 10; // rendered right away
const PAGE = 30; // then filled in when the browser is idle, and per "Show more"

export function Feed({ posts, status, onPosted, onGone, onSeed }: Props) {
  // Render a few posts first so the page is ready fast, then the rest in the
  // background. Long feeds get a "Show more" button to keep the page light.
  const [limit, setLimit] = useState(FIRST);
  useEffect(() => {
    if (status !== "ready" || limit >= PAGE) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
    const cancel = window.cancelIdleCallback ?? clearTimeout;
    const id = idle(() => startTransition(() => setLimit(PAGE)));
    return () => cancel(id as number);
  }, [status, limit]);
  const visible = posts.length > limit ? posts.slice(0, limit) : posts;
  const list = useRef<HTMLOListElement>(null);
  const seen = useRef<Set<string> | null>(null);
  const [announce, setAnnounce] = useState("");

  // Only posts that arrive after the first load get the slide-in.
  const firstLoad = seen.current === null;
  const fresh = new Map<string, number>();
  if (!firstLoad) for (const p of posts) if (!seen.current!.has(p.id)) fresh.set(p.id, fresh.size);

  useEffect(() => {
    if (status !== "ready") return;
    if (seen.current && fresh.size > 0) {
      setAnnounce(`${fresh.size} new ${fresh.size === 1 ? "post" : "posts"}`);
    }
    seen.current = new Set(posts.map((p) => p.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts, status]);

  useFlip(list, [posts]);

  if (status === "loading") {
    return (
      <div className="flex flex-col divide-y divide-border" aria-busy="true" aria-label="Loading posts">
        {[0, 1, 2].map((i) => (
          <div key={i} className="shimmer flex gap-3 py-4">
            <Skeleton className="size-9 shrink-0 rounded-full! bg-neutral-900!" />
            <div className="flex-1">
              <Skeleton className="h-3.5 w-24 bg-neutral-900!" />
              <Skeleton className="mt-3 h-3.5 w-11/12 bg-neutral-900!" />
              <Skeleton className="mt-2 h-3.5 w-7/12 bg-neutral-900!" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <section aria-labelledby="feed-title">
      <h2 id="feed-title" className="sr-only">
        Recent posts
      </h2>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
      {posts.length === 0 ? (
        <div className="px-2 py-10 text-center">
          <p className="display">Nothing here yet</p>
          <p className="mt-1.5 text-[15px] text-muted-foreground">Be the first to say something. Or try one of these:</p>
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {SEEDS.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => onSeed(s)}
                  className="press min-h-11 rounded-full border border-neutral-800 px-4 text-[14px] text-neutral-200 hover:border-neutral-500 hover:text-white"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ol ref={list} className="flex flex-col divide-y divide-border">
          {visible.map((p) => (
            <li key={p.id} data-flip-id={p.id}>
              <PostCard post={p} enterIndex={fresh.get(p.id) ?? null} onPosted={onPosted} onGone={onGone} />
            </li>
          ))}
        </ol>
      )}
      {posts.length > limit && limit >= PAGE && (
        <div className="flex justify-center py-4">
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE)}
            className="press min-h-11 rounded-full border border-neutral-800 px-5 text-[14px] text-neutral-200 hover:border-neutral-500 hover:text-white"
          >
            Show more posts
          </button>
        </div>
      )}
    </section>
  );
}
