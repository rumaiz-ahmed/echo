/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";

/**
 * Toasts stay out of the startup path: Sonner loads in the background once
 * the page is idle (so it's ready even if you go offline), or on first use.
 * If it can't load at all, a tiny built-in fallback shows the message, so a
 * toast can never crash the page.
 */
type Opts = { id?: string; duration?: number };
type ToastFn = (message: string, opts?: Opts) => void;

const loadToaster = () => import("@/components/ui/sonner");
const loadSonner = () => import("sonner");
const LazyToaster = lazy(async () => ({ default: (await loadToaster()).Toaster }));

let ready: Promise<ToastFn> | null = null;
let mountToaster: (() => void) | null = null;
let onMounted: (() => void) | null = null;
let fallback: ((m: string) => void) | null = null;
let useFallback = false;
let sonnerReady = false;
/** A message sent while offline, before the fallback line was ready to show it. */
let queued: string | null = null;

function load(): Promise<ToastFn> {
  if (!ready) {
    ready = new Promise<ToastFn>((resolve) => {
      onMounted = async () => {
        try {
          const { toast } = await loadSonner();
          sonnerReady = true;
          resolve((m, o) => toast(m, o));
        } catch {
          useFallback = true;
          resolve((m) => fallback?.(m));
        }
      };
      mountToaster?.();
    });
  }
  return ready;
}

/** Show a kind message. Safe to call any time. */
export function notify(message: string, opts?: Opts) {
  if (useFallback) return fallback?.(message);
  // Offline before the toast code arrived: it can't download now, so show the
  // built-in message right away instead of waiting on a request that can't finish.
  if (!sonnerReady && typeof navigator !== "undefined" && navigator.onLine === false) {
    if (fallback) return fallback(message);
    queued = message; // shown as soon as the fallback line mounts
    return;
  }
  void load().then((t) => t(message, opts));
}

class ToastBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    useFallback = true;
    onMounted?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Plain, always-available message line, used only if Sonner can't load. */
function FallbackToast() {
  const [msg, setMsg] = useState("");
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    fallback = (m) => {
      setMsg(m);
      clearTimeout(t);
      t = setTimeout(() => setMsg(""), 4000);
    };
    if (queued) {
      fallback(queued);
      queued = null;
    }
    return () => {
      fallback = null;
      clearTimeout(t);
    };
  }, []);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto max-w-sm text-center"
    >
      {msg && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 px-4 py-3 text-[14px] text-white">{msg}</div>
      )}
    </div>
  );
}

/** Mount once in the root layout. */
export function ToastHost() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    mountToaster = () => setOn(true);
    if (ready) setOn(true);
    // Fetch the toast code in the background once the page is idle.
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 2000));
    const cancel = window.cancelIdleCallback ?? clearTimeout;
    const id = idle(() => {
      void loadToaster().catch(() => {});
      void loadSonner().catch(() => {});
    });
    return () => {
      mountToaster = null;
      cancel(id as number);
    };
  }, []);
  return (
    <>
      <FallbackToast />
      {on && (
        <ToastBoundary>
          <Suspense fallback={null}>
            <LazyToaster
              position="bottom-center"
              offset={16}
              mobileOffset={16}
              toastOptions={{ classNames: { toast: "!rounded-2xl !border-neutral-800 !bg-neutral-900 !text-[14px] !text-white" } }}
            />
            <Mounted />
          </Suspense>
        </ToastBoundary>
      )}
    </>
  );
}

function Mounted() {
  useEffect(() => {
    // Give the toaster a frame to subscribe before the first toast fires.
    requestAnimationFrame(() => onMounted?.());
  }, []);
  return null;
}
