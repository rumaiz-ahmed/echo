/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Link } from "@tanstack/react-router";
import { OpenSourceButton } from "./OpenSourceButton";

export function TopBar() {
  return (
    <header className="sticky top-0 z-20 border-b border-neutral-900 bg-black/85 backdrop-blur supports-[backdrop-filter]:bg-black/70">
      <div className="mx-auto flex h-16 w-full max-w-xl items-center justify-between gap-3 px-4">
        <Link to="/" className="flex min-h-11 items-center gap-2 rounded-md" aria-label="Echo home">
          <span aria-hidden="true" className="relative inline-flex size-6 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-white/50" />
            <span className="size-2.5 rounded-full bg-white" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Echo</span>
          <span className="hidden text-sm text-muted-foreground sm:inline">Say it. It fades.</span>
        </Link>
        <OpenSourceButton />
      </div>
    </header>
  );
}
