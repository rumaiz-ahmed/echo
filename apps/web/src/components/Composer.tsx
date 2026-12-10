/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { useCallback, useId, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { checkBody, countChars, type PublicPost } from "@echo/core";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { env } from "@/lib/env";
import { messageFor } from "@/lib/messages";
import { getTurnstileToken, preloadTurnstile } from "@/lib/turnstile";
import { cn } from "@/lib/utils";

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
  const [cleared, setCleared] = useState(0);
  const turnstileBox = useRef<HTMLDivElement>(null);
  const id = useId();
  const max = env.VITE_MAX_POST_LENGTH;
  const left = max - countChars(text);
  const canSend = !sending && text.trim().length > 0 && left >= 0;

  const send = useCallback(async () => {
    const check = checkBody(text, max);
    if (!check.ok) {
      toast(messageFor({ error: check.reason }));
      return;
    }
    setSending(true);
    let token: string;
    try {
      token = await getTurnstileToken(env.VITE_TURNSTILE_SITE_KEY, turnstileBox.current!);
    } catch {
      setSending(false);
      toast(messageFor({ error: navigator.onLine ? "human_check_failed" : "offline" }));
      return;
    }
    const r = await api.post(check.body, token, parentId);
    setSending(false);
    if (r.ok) {
      setText("");
      setCleared((n) => n + 1);
      onPosted(r.data.post);
      toast.success(parentId ? "Reply sent." : "Posted. It fades in 4 hours.", { duration: 2500 });
    } else {
      toast(messageFor(r.error), { id: "post-error" });
    }
  }, [text, max, parentId, onPosted]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (canSend) void send();
    }
  };

  return (
    <form
      className={cn("flex flex-col gap-2", compact
          ? ""
          : "rounded-xl border border-neutral-700 bg-black p-3 transition-colors focus-within:border-white")}
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) void send();
      }}
      aria-busy={sending}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Textarea
        id={id}
        key={cleared}
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => void preloadTurnstile().catch(() => {})}
        onInput={() => void preloadTurnstile().catch(() => {})}
        placeholder={placeholder}
        autoFocus={autoFocus}
        rows={compact ? 2 : 3}
        maxLength={max * 4}
        aria-describedby={`${id}-count ${id}-hint`}
        aria-invalid={left < 0 || undefined}
        className={cn(
          "clear-fade resize-none focus-visible:outline-none border-0 bg-transparent dark:bg-transparent px-1 text-base leading-relaxed shadow-none placeholder:text-neutral-500 focus-visible:ring-0 md:text-base",
          compact ? "min-h-16 rounded-lg border border-neutral-700 px-3 focus-visible:border-white" : "min-h-24",
        )}
      />
      <div ref={turnstileBox} className="empty:hidden" />
      <div className="flex items-center justify-between gap-3">
        <span id={`${id}-hint`} className="hidden text-xs text-neutral-500 sm:inline">
          {isMac ? "⌘" : "Ctrl"}+Enter to {parentId ? "reply" : "post"}
        </span>
        <span className="sm:hidden" />
        <div className="flex items-center gap-3">
          <span
            id={`${id}-count`}
            className={cn("text-sm tabular-nums", left < 0 ? "font-semibold text-white" : left <= 20 ? "text-neutral-300" : "text-neutral-500")}
            aria-live={left <= 20 ? "polite" : "off"}
          >
            {left >= 0 ? `${left} left` : `${-left} over`}
          </span>
          <Button type="submit" disabled={!canSend} className="press min-w-24 rounded-full font-semibold">
            {sending ? (parentId ? "Sending…" : "Posting…") : parentId ? "Reply" : "Post"}
          </Button>
        </div>
      </div>
    </form>
  );
}
