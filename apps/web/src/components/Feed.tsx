/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { useEffect, useRef, useState } from "react";
import type { FeedPost, PublicPost } from "@echo/core";
import { Skeleton } from "@/components/ui/skeleton";
import { useFlip } from "@/lib/useFlip";
import { PostCard } from "./PostCard";

const SEEDS = [
  "How was your day?",
  "What's one small win from today?",
  "What's weighing on you tonight?",
  "Need advice on something? Ask here.",
];

type Props = {
  posts: FeedPost[];
  status: "loading" | "ready" | "error";
  onPosted: (p: PublicPost) => void;
  onGone: (id: string) => void;
  onSeed: (prompt: string) => void;
};

export function Feed({ posts, status, onPosted, onGone, onSeed }: Props) {
  const list = useRef<HTMLOListElement>(null);
  const seen = useRef<Set<string> | null>(null);
  const [announce, setAnnounce] = useState("");

  // Only posts that arrive after the first load get the slide-in.
  const firstLoad = seen.current === null;
  const fresh = new Set<string>();
  if (!firstLoad) for (const p of posts) if (!seen.current!.has(p.id)) fresh.add(p.id);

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
      <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading posts">
        {[0, 1, 2].map((i) => (
          <div key={i} className="shimmer rounded-xl border border-neutral-900 bg-neutral-950 p-4">
            <Skeleton className="h-4 w-11/12 bg-neutral-900" />
            <Skeleton className="mt-2 h-4 w-7/12 bg-neutral-900" />
            <Skeleton className="mt-4 h-3 w-28 bg-neutral-900" />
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
        <div className="rounded-xl border border-dashed border-neutral-800 p-5 text-center">
          <p className="text-base">It's quiet right now. Be the first to say something.</p>
          <p className="mt-1 text-sm text-muted-foreground">Need a nudge? Tap one:</p>
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {SEEDS.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => onSeed(s)}
                  className="press lift min-h-11 rounded-full border border-neutral-800 px-4 text-sm text-neutral-200"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ol ref={list} className="flex flex-col gap-3">
          {posts.map((p) => (
            <li key={p.id} data-flip-id={p.id}>
              <PostCard post={p} animateIn={fresh.has(p.id)} onPosted={onPosted} onGone={onGone} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
