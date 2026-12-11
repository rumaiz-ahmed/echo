/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { randomName } from "@echo/core";
import { Button } from "@/components/ui/button";
import { useName } from "@/lib/identity";
import { Avatar } from "./Avatar";
import { ShuffleIcon } from "./icons";

/** First visit: pick a random name, read the two rules, start. No sign-up. */
export function Welcome() {
  const { setName } = useName();
  const [draft, setDraft] = useState(randomName);

  return (
    <section aria-labelledby="welcome-title" className="post-enter border-b border-border pb-6 pt-2">
      <h2 id="welcome-title" className="text-[22px] font-semibold tracking-tight">
        Welcome to Echo
      </h2>
      <p className="mt-1 text-[15px] text-muted-foreground">Talk about your day. Everything fades after 4 hours.</p>

      <p className="mt-6 text-[13px] font-medium text-muted-foreground" id="your-name">
        Your name
      </p>
      <div className="mt-2 flex items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-950 p-3">
        <Avatar />
        <output aria-labelledby="your-name" aria-live="polite" className="min-w-0 flex-1 truncate text-[17px] font-semibold">
          {draft}
        </output>
        <button
          type="button"
          onClick={() => setDraft((d) => {
            let n = randomName();
            while (n === d) n = randomName();
            return n;
          })}
          className="press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-neutral-700 px-4 text-[14px] font-medium hover:border-neutral-400"
        >
          <ShuffleIcon className="size-4" />
          Shuffle
        </button>
      </div>
      <p className="mt-2 text-[13px] text-muted-foreground">Random and anonymous. You can change it anytime.</p>

      <ul className="mt-5 space-y-1.5 text-[14px] text-neutral-300">
        <li>No sign-up. No email. No tracking.</li>
        <li>Be kind. Echo is for adults 18+.</li>
      </ul>

      <Button
        size="sm"
        onClick={() => setName(draft)}
        className="press mt-6 w-full rounded-full! text-[15px]! font-semibold!"
        autoFocus
      >
        Start
      </Button>
      <p className="mt-3 text-center text-[13px] text-muted-foreground">
        By starting you agree to the{" "}
        <Link to="/privacy" className="underline underline-offset-4 hover:text-white">
          privacy promise and rules
        </Link>
        .
      </p>
    </section>
  );
}
