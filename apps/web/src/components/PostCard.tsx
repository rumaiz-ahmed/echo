/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { memo, useEffect, useId, useState } from "react";
import { FADING_MS, type FeedPost, type PublicPost } from "@echo/core";
import { Button } from "@/components/ui/button";
import { useNow } from "@/lib/clock";
import { cn } from "@/lib/utils";
import { Composer } from "./Composer";
import { Countdown } from "./Countdown";
import { ReportButton } from "./ReportButton";

type Props = {
  post: FeedPost;
  animateIn: boolean;
  onPosted: (p: PublicPost) => void;
  onGone: (id: string) => void;
};

/** Fades in its last 10 minutes, dissolves at zero, then tells the list to close the gap. */
function useLifecycle(expiresAt: number, onGone: () => void) {
  const now = useNow();
  const left = expiresAt - now;
  const expired = left <= 0;
  useEffect(() => {
    if (!expired) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(onGone, reduce ? 200 : 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expired]);
  return { now, fading: left > 0 && left <= FADING_MS, expired };
}

function Reply({ reply, onGone }: { reply: PublicPost; onGone: (id: string) => void }) {
  const { now, fading, expired } = useLifecycle(reply.expiresAt, () => onGone(reply.id));
  return (
    <li className="post border-l border-neutral-800 pl-3" data-fading={fading} data-expired={expired}>
      <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{reply.body}</p>
      <div className="mt-1 flex items-center justify-between">
        <Countdown expiresAt={reply.expiresAt} now={now} />
        <ReportButton id={reply.id} kind="reply" onHidden={onGone} />
      </div>
    </li>
  );
}

export const PostCard = memo(function PostCard({ post, animateIn, onPosted, onGone }: Props) {
  const { now, fading, expired } = useLifecycle(post.expiresAt, () => onGone(post.id));
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const n = post.replies.length;

  return (
    <article
      className={cn("post rounded-xl border border-neutral-800 bg-neutral-950 p-4", animateIn && "post-enter")}
      data-fading={fading}
      data-expired={expired}
      aria-label="Post"
    >
      <p className="whitespace-pre-wrap break-words text-base leading-relaxed">{post.body}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Countdown expiresAt={post.expiresAt} now={now} />
        <div className="-mr-2 flex items-center">
          <Button
            variant="ghost"
            size="sm"
            className="press rounded-full px-3 text-neutral-300 hover:text-white"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? "Hide replies" : n === 0 ? "Reply" : `${n} ${n === 1 ? "reply" : "replies"}`}
          </Button>
          <ReportButton id={post.id} kind="post" onHidden={onGone} />
        </div>
      </div>
      <div id={panelId} className="reveal" data-open={open} inert={!open}>
        <div className="reveal-inner">
          <div className="pt-3">
            {n > 0 && (
              <ul className="mb-3 flex flex-col gap-3" aria-label="Replies">
                {post.replies.map((r) => (
                  <Reply key={r.id} reply={r} onGone={onGone} />
                ))}
              </ul>
            )}
            {open && (
              <Composer
                compact
                parentId={post.id}
                label="Write a kind reply"
                placeholder="Say something kind…"
                autoFocus
                onPosted={onPosted}
              />
            )}
          </div>
        </div>
      </div>
    </article>
  );
});
