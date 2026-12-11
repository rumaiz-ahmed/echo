/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { useCallback, useId, useRef, useState, type KeyboardEvent } from "react";
import { notify } from "@/lib/toast";
import { checkBody, countChars, type PublicPost } from "@echo/core";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useName } from "@/lib/identity";
import { env } from "@/lib/env";
import { messageFor } from "@/lib/messages";
import { getTurnstileToken, preloadTurnstile } from "@/lib/turnstile";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";

type Props = {
  parentId?: string;
  placeholder: string;
  label: string;
  autoFocus?: boolean;
  compact?: boolean;
  onPosted: (p: PublicPost) => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
};

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export function Composer({ parentId, placeholder, label, autoFocus, compact, onPosted, textareaRef }: Props) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const turnstileBox = useRef<HTMLDivElement>(null);
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const boxRef = textareaRef ?? ownRef;
  const id = useId();
  const max = env.VITE_MAX_POST_LENGTH;
  const left = max - countChars(text);
  const canSend = !sending && text.trim().length > 0 && left >= 0;
  const verb = parentId ? "Reply" : "Post";
  const { name, shuffle } = useName();

  const send = useCallback(async () => {
    const check = checkBody(text, max);
    if (!check.ok) {
      notify(messageFor({ error: check.reason }));
      return;
    }
    setSending(true);
    let token: string;
    try {
      token = await getTurnstileToken(env.VITE_TURNSTILE_SITE_KEY, turnstileBox.current!);
    } catch {
      setSending(false);
      notify(messageFor({ error: navigator.onLine ? "human_check_failed" : "offline" }));
      return;
    }
    const r = await api.post(check.body, token, parentId, name ?? undefined);
    setSending(false);
    if (r.ok) {
      // Clear only what was sent; keep anything typed while it was sending.
      setText((t) => (t === text ? "" : t));
      // Short fade as the text clears. Same element, so focus stays put.
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        boxRef.current?.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      }
      onPosted(r.data.post);
      notify(parentId ? "Reply posted" : "Posted", { duration: 2000 });
    } else {
      notify(messageFor(r.error), { id: "post-error" });
    }
  }, [text, max, parentId, onPosted, boxRef, name]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (canSend) void send();
    }
  };

  return (
    <form
      className={cn("flex gap-3", compact ? "pt-1" : "border-b border-border pb-4")}
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) void send();
      }}
      aria-busy={sending}
    >
      <div className="pt-0.5">
        <Avatar size={compact ? "sm" : "md"} />
      </div>
      <div className="min-w-0 flex-1">
        {!compact && (
          <div className="flex items-center gap-2">
            <span className="truncate text-[15px] font-semibold leading-tight">{name ?? "anonymous"}</span>
            <button
              type="button"
              onClick={() => {
                const next = shuffle();
                notify(`You're now ${next}`, { id: "name" });
              }}
              className="press -my-2 inline-flex min-h-11 items-center rounded-full px-2 text-[13px] text-muted-foreground hover:text-white"
              aria-label="Change to a new random name"
            >
              Change
            </button>
          </div>
        )}
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <Textarea
          id={id}
          ref={boxRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          // Load Turnstile on the first keystroke, not on focus (the box is focused on load).
          onInput={() => void preloadTurnstile().catch(() => {})}
          placeholder={placeholder}
          autoFocus={autoFocus}
          rows={compact ? 1 : 2}
          maxLength={max * 4}
          aria-describedby={`${id}-count ${id}-hint`}
          aria-invalid={left < 0 || undefined}
          className={cn(
            "post-body field-sizing-content resize-none rounded-none! border-0! bg-transparent! px-0! py-1! shadow-none! placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0! text-[15.5px]! dark:bg-transparent",
            compact ? "min-h-9!" : "min-h-14!",
          )}
        />
        <div ref={turnstileBox} className="empty:hidden" />
        <div className="mt-1 flex items-center justify-between gap-3">
          <span id={`${id}-hint`} className="truncate text-[13px] text-muted-foreground">
            {compact ? "" : (
              <>
                <span className="hidden min-[400px]:inline">Anyone can reply · </span>Fades in 4h
              </>
            )}
            <span className="hidden sm:inline">
              {" "}
              · {isMac ? "⌘" : "Ctrl"}+Enter
            </span>
          </span>
          <div className="flex shrink-0 items-center gap-3">
            <span
              id={`${id}-count`}
              className={cn(
                "whitespace-nowrap text-[13px] tabular-nums transition-colors",
                left < 0 ? "font-semibold text-white" : left <= 20 ? "text-neutral-300" : "text-muted-foreground",
              )}
              aria-live={left <= 20 ? "polite" : "off"}
            >
              {left >= 0 ? `${left} left` : `${-left} over`}
            </span>
            <Button
              type="submit"
              disabled={!canSend}
              size="sm"
              className="press min-w-20 rounded-full! px-5! text-[15px]! font-semibold! disabled:bg-neutral-800! disabled:text-neutral-400! disabled:opacity-100!"
            >
              {sending ? `${verb}ing…` : verb}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
