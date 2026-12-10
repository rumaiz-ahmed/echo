/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { cn } from "@/lib/utils";

/** Everyone is anonymous, so everyone gets the same quiet mark. */
export function Avatar({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full bg-neutral-900 ring-1 ring-neutral-800",
        size === "md" ? "size-9" : "size-7",
      )}
    >
      <span className={cn("rounded-full border border-white/40", size === "md" ? "size-4" : "size-3")} />
      <span className={cn("absolute rounded-full bg-white", size === "md" ? "size-1.5" : "size-1")} />
    </span>
  );
}
