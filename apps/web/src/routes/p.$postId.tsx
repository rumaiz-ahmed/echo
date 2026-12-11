/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { MAX_DEPTH, isPostId, type PublicPost } from "@echo/core";
import { Avatar } from "@/components/Avatar";
import { Composer } from "@/components/Composer";
import { BackIcon, ReplyIcon } from "@/components/icons";
import { Countdown, Meta, replyLabel, useLifecycle } from "@/components/PostParts";
import { ReportButton } from "@/components/ReportButton";
import { Skeleton } from "@/components/ui/skeleton";
import { ClockProvider } from "@/lib/clock";
import { useName } from "@/lib/identity";
import { useThread } from "@/lib/useThread";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/$postId")({ component: ThreadPage });

/** Visual indent stops growing after this depth, so deep threads stay readable on phones. */
const MAX_INDENT = 4;

function ThreadPage() {
  const { postId } = Route.useParams();
  const valid = isPostId(postId);
  return valid ? <Thread id={postId} /> : <Gone />;
}

function Thread({ id }: { id: string }) {
  const { post, replies, status, offset, addLocal, removeLocal } = useThread(id);
  const { name } = useName();
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const children = useMemo(() => {
    const map = new Map<string, PublicPost[]>();
    for (const r of replies) {
      const list = map.get(r.parentId!) ?? [];
      list.push(r);
      map.set(r.parentId!, list);
    }
    return map;
  }, [replies]);

  useEffect(() => {
    document.title = post ? `${post.author ?? "anonymous"} on Echo` : "Thread · Echo";
    return () => {
      document.title = "Echo: say it, it fades";
    };
  }, [post]);

  if (status === "gone") return <Gone />;

  return (
    <ClockProvider offset={offset}>
      <BackBar count={post ? countVisible(children, id) : null} />
      {status === "loading" || !post ? (
        <ThreadSkeleton />
      ) : (
        <>
          <MainPost post={post} onGone={removeLocal} />
          {name ? (
            <Composer
              parentId={post.id}
              label={`Reply to ${post.author ?? "anonymous"}`}
              placeholder={`Reply to ${post.author ?? "anonymous"}…`}
              onPosted={addLocal}
            />
          ) : (
            <p className="border-b border-border pb-4 text-[14px] text-muted-foreground">
              <Link to="/" className="underline underline-offset-4 hover:text-white">
                Pick a name
              </Link>{" "}
              to reply.
            </p>
          )}
          <section aria-label="Replies" className="pb-4">
            {(children.get(post.id) ?? []).length === 0 ? (
              <p className="py-10 text-center text-[15px] text-muted-foreground">No replies yet. Say something kind.</p>
            ) : (
              <ReplyList
                items={children.get(post.id) ?? []}
                childrenOf={children}
                replyingTo={replyingTo}
                setReplyingTo={setReplyingTo}
                canReply={!!name}
                onPosted={(p) => {
                  addLocal(p);
                  setReplyingTo(null);
                }}
                onGone={removeLocal}
              />
            )}
          </section>
        </>
      )}
    </ClockProvider>
  );
}

function countVisible(children: Map<string, PublicPost[]>, root: string): number {
  let n = 0;
  const stack = [root];
  while (stack.length) {
    for (const c of children.get(stack.pop()!) ?? []) {
      n++;
      stack.push(c.id);
    }
  }
  return n;
}

function BackBar({ count }: { count: number | null }) {
  const router = useRouter();
  return (
    <div className="-mx-1 mb-1 flex items-center gap-2">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? router.history.back() : router.navigate({ to: "/" }))}
        className="press inline-flex size-11 items-center justify-center rounded-full hover:bg-neutral-900"
        aria-label="Back to the feed"
      >
        <BackIcon className="size-5" />
      </button>
      <h1 className="display">Thread</h1>
      {count !== null && <span className="text-[14px] text-muted-foreground">{replyLabel(count).replace("Reply", "no replies")}</span>}
    </div>
  );
}

function MainPost({ post, onGone }: { post: PublicPost; onGone: (id: string) => void }) {
  const { fading, leaving, report } = useLifecycle(post.createdAt, post.expiresAt, () => onGone(post.id));
  return (
    <article
      className="post border-b border-border pb-4 pt-2"
      data-fading={fading}
      data-leaving={leaving}
      aria-label={`Post by ${post.author ?? "anonymous"}`}
    >
      <div className="flex items-center gap-3">
        <Avatar />
        <div className="min-w-0 flex-1">
          <Meta author={post.author} createdAt={post.createdAt} />
        </div>
        <ReportButton id={post.id} kind="post" onReported={report} />
      </div>
      <p className="post-body mt-3 whitespace-pre-wrap break-words text-[17px]! leading-relaxed!">{post.body}</p>
      <div className="mt-3">
        <Countdown expiresAt={post.expiresAt} />
      </div>
    </article>
  );
}

type ListProps = {
  items: PublicPost[];
  childrenOf: Map<string, PublicPost[]>;
  replyingTo: string | null;
  setReplyingTo: (id: string | null) => void;
  canReply: boolean;
  onPosted: (p: PublicPost) => void;
  onGone: (id: string) => void;
};

function ReplyList({ items, ...rest }: ListProps) {
  return (
    <ul className="flex flex-col">
      {items.map((r) => (
        <ReplyNode key={r.id} reply={r} {...rest} />
      ))}
    </ul>
  );
}

function ReplyNode({ reply, childrenOf, replyingTo, setReplyingTo, canReply, onPosted, onGone }: { reply: PublicPost } & Omit<ListProps, "items">) {
  const { fading, leaving, report } = useLifecycle(reply.createdAt, reply.expiresAt, () => onGone(reply.id));
  const kids = childrenOf.get(reply.id) ?? [];
  const open = replyingTo === reply.id;
  const canGoDeeper = reply.depth < MAX_DEPTH;
  const indent = reply.depth < MAX_INDENT;

  return (
    <li className="post post-enter" data-fading={fading} data-leaving={leaving}>
      <div className="flex gap-3 pt-3" id={`r-${reply.id}`}>
        <div className="flex flex-col items-center">
          <Avatar size="sm" />
          {(kids.length > 0 || open) && (
            <div aria-hidden="true" className="thread-line mt-1.5 w-0.5 flex-1 rounded-full bg-neutral-800" data-on="true" />
          )}
        </div>
        <div className="min-w-0 flex-1 pb-1">
          <div className="flex items-center justify-between gap-2">
            <Meta author={reply.author} createdAt={reply.createdAt} />
            <ReportButton id={reply.id} kind="reply" onReported={report} />
          </div>
          <p className="post-body whitespace-pre-wrap break-words">{reply.body}</p>
          <div className="-ml-2.5 mt-0.5 flex items-center justify-between gap-2">
            {canReply && canGoDeeper ? (
              <button
                type="button"
                onClick={() => setReplyingTo(open ? null : reply.id)}
                aria-expanded={open}
                className="press inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-[14px] text-neutral-300 hover:bg-neutral-900 hover:text-white"
              >
                <ReplyIcon className="size-[16px]" aria-hidden="true" />
                {open ? "Cancel" : "Reply"}
              </button>
            ) : (
              <span />
            )}
            <Countdown expiresAt={reply.expiresAt} />
          </div>
          {open && (
            <div className="pb-2">
              <Composer
                compact
                parentId={reply.id}
                label={`Reply to ${reply.author ?? "anonymous"}`}
                placeholder={`Reply to ${reply.author ?? "anonymous"}…`}
                autoFocus
                onPosted={onPosted}
              />
            </div>
          )}
        </div>
      </div>
      {kids.length > 0 && (
        <div className={cn(indent ? "ml-[13px] border-l-2 border-neutral-800 pl-4" : "")}>
          <ReplyList
            items={kids}
            childrenOf={childrenOf}
            replyingTo={replyingTo}
            setReplyingTo={setReplyingTo}
            canReply={canReply}
            onPosted={onPosted}
            onGone={onGone}
          />
        </div>
      )}
    </li>
  );
}

function ThreadSkeleton() {
  return (
    <div className="shimmer py-4" aria-busy="true" aria-label="Loading thread">
      <div className="flex items-center gap-3">
        <Skeleton className="size-9 rounded-full! bg-neutral-900!" />
        <Skeleton className="h-3.5 w-32 bg-neutral-900!" />
      </div>
      <Skeleton className="mt-4 h-4 w-11/12 bg-neutral-900!" />
      <Skeleton className="mt-2 h-4 w-8/12 bg-neutral-900!" />
    </div>
  );
}

function Gone() {
  return (
    <div className="py-16 text-center">
      <p className="display">This post has faded</p>
      <p className="mt-1.5 text-[15px] text-muted-foreground">Posts disappear after 4 hours, or sooner if reported.</p>
      <Link to="/" className="press mt-5 inline-flex min-h-11 items-center rounded-full border border-neutral-700 px-5 text-[15px] hover:border-neutral-400">
        Back to the feed
      </Link>
    </div>
  );
}
