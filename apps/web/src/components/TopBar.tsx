/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Link } from "@tanstack/react-router";
import { OpenSourceButton } from "./OpenSourceButton";

export function TopBar() {
  return (
    <header className="material sticky top-0 z-20">
      <div className="mx-auto flex h-14 w-full max-w-xl items-center justify-between gap-3 px-4">
        <Link to="/" className="press flex min-h-11 items-center gap-2 rounded-md" aria-label="Echo, home">
          <span aria-hidden="true" className="relative inline-flex size-6 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-white/45" />
            <span className="size-2.5 rounded-full bg-white" />
          </span>
          <span className="display">Echo</span>
          <span className="hidden text-sm text-muted-foreground sm:inline">Say it. It fades.</span>
        </Link>
        <OpenSourceButton />
      </div>
    </header>
  );
}
