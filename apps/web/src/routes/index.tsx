/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { Composer } from "@/components/Composer";
import { Feed } from "@/components/Feed";
import { ClockProvider } from "@/lib/clock";
import { useFeed } from "@/lib/useFeed";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const { posts, status, offset, addLocal, removeLocal } = useFeed();
  const [placeholder, setPlaceholder] = useState("How was your day?");
  const box = useRef<HTMLTextAreaElement>(null);

  const onSeed = useCallback((prompt: string) => {
    setPlaceholder(prompt);
    box.current?.focus();
  }, []);

  return (
    <ClockProvider offset={offset}>
      <h1 className="sr-only">Echo: say it, it fades</h1>
      <Composer
        label="Share how your day went"
        placeholder={placeholder}
        autoFocus
        onPosted={addLocal}
        textareaRef={box}
      />
      <p className="mb-6 mt-2 px-1 text-xs text-neutral-500">Anonymous. Disappears in 4 hours. Be kind.</p>
      <Feed posts={posts} status={status} onPosted={addLocal} onGone={removeLocal} onSeed={onSeed} />
    </ClockProvider>
  );
}
