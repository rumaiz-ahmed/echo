/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { useOnline } from "@/lib/online";

/** Stays visible for as long as you're offline (not a toast that flashes past). */
export function OfflineBanner() {
  const online = useOnline();
  return (
    <div role="status" aria-live="polite" className="sticky top-14 z-10">
      {!online && (
        <div className="post-enter border-b border-neutral-800 bg-neutral-950 px-4 py-2.5 text-center text-[14px] text-white">
          No internet connection. We'll catch up when you're back.
        </div>
      )}
    </div>
  );
}
