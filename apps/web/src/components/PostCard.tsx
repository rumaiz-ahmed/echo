/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Link } from "@tanstack/react-router";
import { memo, type CSSProperties } from "react";
import type { FeedPost } from "@echo/core";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { ReplyIcon } from "./icons";
import { Countdown, Meta, replyLabel, useLifecycle } from "./PostParts";
import { ReportButton } from "./ReportButton";

type Props = {
  post: FeedPost;
  enterIndex: number | null;
  onGone: (id: string) => void;
};

/** A post in the feed. Tapping the text or the reply count opens its thread page. */
export const PostCard = memo(function PostCard({ post, enterIndex, onGone }: Props) {
  const { fading, leaving, report } = useLifecycle(post.createdAt, post.expiresAt, () => onGone(post.id));
  const n = post.replyCount;

  return (
    <article
      className={cn("post flex gap-3 py-4", enterIndex !== null && "post-enter")}
      style={enterIndex !== null ? ({ "--stagger": Math.min(enterIndex, 8) } as CSSProperties) : undefined}
      data-fading={fading}
      data-leaving={leaving}
      aria-label={`Post by ${post.author ?? "anonymous"}`}
    >
      <Avatar />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <Meta author={post.author} createdAt={post.createdAt} />
          <ReportButton id={post.id} kind="post" onReported={report} />
        </div>
        <Link
          to="/p/$postId"
          params={{ postId: post.id }}
          className="block rounded-md focus-visible:outline-offset-4"
          aria-label={`Open thread: ${post.body.slice(0, 80)}`}
        >
          <p className="post-body whitespace-pre-wrap break-words">{post.body}</p>
        </Link>
        <div className="-ml-2.5 mt-1 flex items-center justify-between gap-2">
          <Link
            to="/p/$postId"
            params={{ postId: post.id }}
            className="press inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-[14px] text-neutral-300 hover:bg-neutral-900 hover:text-white"
            aria-label={n === 0 ? "Reply" : `${replyLabel(n)}, open thread`}
          >
            <ReplyIcon className="size-[18px]" aria-hidden="true" />
            <span className="tabular-nums">{n > 0 ? n : "Reply"}</span>
          </Link>
          <Countdown expiresAt={post.expiresAt} />
        </div>
      </div>
    </article>
  );
});
