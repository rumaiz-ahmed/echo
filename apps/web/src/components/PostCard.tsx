/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { memo, useEffect, useId, useState, type CSSProperties } from "react";
import { FADING_MS, formatAge, type FeedPost, type PublicPost } from "@echo/core";
import { useNow } from "@/lib/clock";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { ReplyIcon } from "./icons";
import { Composer } from "./Composer";
import { Countdown } from "./Countdown";
import { ReportButton } from "./ReportButton";

const EXIT_MS = 480;

/**
 * Dims in the last 10 minutes. On expiry or report, it stays mounted while it
 * dissolves, then tells the list to close the gap.
 */
function useLifecycle(createdAt: number, expiresAt: number, onGone: () => void) {
  const now = useNow();
  const [reported, setReported] = useState(false);
  const left = expiresAt - now;
  const leaving = reported || left <= 0;
  useEffect(() => {
    if (!leaving) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(onGone, reduce ? 200 : EXIT_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);
  // Last 10 minutes of a 4h post (or the last quarter of a shorter test lifetime).
  const fadeWindow = Math.min(FADING_MS, (expiresAt - createdAt) / 4);
  return { now, fading: left > 0 && left <= fadeWindow, leaving, report: () => setReported(true) };
}

function Meta({ createdAt, now }: { createdAt: number; now: number }) {
  return (
    <div className="flex min-w-0 items-baseline gap-1.5">
      <span className="text-[15px] font-semibold leading-tight">Anonymous</span>
      <time dateTime={new Date(createdAt).toISOString()} className="text-[14px] text-muted-foreground">
        {formatAge(now - createdAt)}
      </time>
    </div>
  );
}

function Reply({ reply, onGone }: { reply: PublicPost; onGone: (id: string) => void }) {
  const { now, fading, leaving, report } = useLifecycle(reply.createdAt, reply.expiresAt, () => onGone(reply.id));
  return (
    <li className="post flex gap-3 py-2" data-fading={fading} data-leaving={leaving}>
      <Avatar size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <Meta createdAt={reply.createdAt} now={now} />
          <ReportButton id={reply.id} kind="reply" onReported={report} />
        </div>
        <p className="post-body whitespace-pre-wrap break-words">{reply.body}</p>
        <div className="mt-1">
          <Countdown expiresAt={reply.expiresAt} now={now} />
        </div>
      </div>
    </li>
  );
}

type Props = {
  post: FeedPost;
  enterIndex: number | null;
  onPosted: (p: PublicPost) => void;
  onGone: (id: string) => void;
};

export const PostCard = memo(function PostCard({ post, enterIndex, onPosted, onGone }: Props) {
  const { now, fading, leaving, report } = useLifecycle(post.createdAt, post.expiresAt, () => onGone(post.id));
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const n = post.replies.length;

  return (
    <article
      className={cn("post flex gap-3 py-4", enterIndex !== null && "post-enter")}
      style={enterIndex !== null ? ({ "--stagger": Math.min(enterIndex, 8) } as CSSProperties) : undefined}
      data-fading={fading}
      data-leaving={leaving}
      data-open={open}
      aria-label="Post"
    >
      <div className="flex flex-col items-center">
        <Avatar />
        <div aria-hidden="true" className="thread-line mt-2 w-0.5 flex-1 rounded-full bg-neutral-800" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <Meta createdAt={post.createdAt} now={now} />
          <ReportButton id={post.id} kind="post" onReported={report} />
        </div>
        <p className="post-body whitespace-pre-wrap break-words">{post.body}</p>
        <div className="-ml-2.5 mt-1 flex items-center justify-between gap-2">
          <button
            type="button"
            className="press inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-[14px] text-neutral-300 hover:bg-neutral-900 hover:text-white"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? "Hide replies" : n === 0 ? "Reply" : `Show ${n} ${n === 1 ? "reply" : "replies"}`}
            onClick={() => setOpen((o) => !o)}
          >
            <ReplyIcon className="size-[18px]" aria-hidden="true" />
            <span className="tabular-nums">{n > 0 ? n : open ? "" : "Reply"}</span>
          </button>
          <Countdown expiresAt={post.expiresAt} now={now} />
        </div>
        <div id={panelId} className="reveal" data-open={open} inert={!open}>
          <div className="reveal-inner">
            <div className="pt-1">
              {n > 0 && (
                <ul className="flex flex-col" aria-label="Replies">
                  {post.replies.map((r) => (
                    <Reply key={r.id} reply={r} onGone={onGone} />
                  ))}
                </ul>
              )}
              {open && (
                <Composer
                  compact
                  parentId={post.id}
                  label="Write a reply"
                  placeholder="Reply anonymously…"
                  autoFocus
                  onPosted={onPosted}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
});
