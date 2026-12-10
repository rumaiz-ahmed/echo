/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Suspense, lazy, useEffect, useState } from "react";

/**
 * Toasts load on first use. Sonner (and its CSS) stay out of the startup
 * path, which keeps the page responsive while it boots on slow phones.
 */
type Opts = { id?: string; duration?: number };
type ToastFn = (message: string, opts?: Opts) => void;

let ready: Promise<ToastFn> | null = null;
let mountToaster: (() => void) | null = null;
let onMounted: (() => void) | null = null;

const LazyToaster = lazy(async () => {
  const mod = await import("@/components/ui/sonner");
  return { default: mod.Toaster };
});

function load(): Promise<ToastFn> {
  if (!ready) {
    ready = new Promise<ToastFn>((resolve) => {
      onMounted = async () => {
        const { toast } = await import("sonner");
        resolve((m, o) => toast(m, o));
      };
      mountToaster?.();
    });
  }
  return ready;
}

/** Show a kind message. Safe to call any time; it waits for the toaster. */
export function notify(message: string, opts?: Opts) {
  void load().then((t) => t(message, opts));
}

/** Mount once in the root layout. Renders nothing until the first toast. */
export function ToastHost() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    mountToaster = () => setOn(true);
    if (ready) setOn(true);
    return () => {
      mountToaster = null;
    };
  }, []);
  if (!on) return null;
  return (
    <Suspense fallback={null}>
      <LazyToaster
        position="bottom-center"
        offset={16}
        mobileOffset={16}
        toastOptions={{ classNames: { toast: "!rounded-2xl !border-neutral-800 !bg-neutral-900 !text-[14px] !text-white" } }}
      />
      <Mounted />
    </Suspense>
  );
}

function Mounted() {
  useEffect(() => {
    // Give the toaster a frame to subscribe before the first toast fires.
    requestAnimationFrame(() => onMounted?.());
  }, []);
  return null;
}
