/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Cloudflare Turnstile, loaded lazily the first time someone starts typing,
 * so people who only read never load a third-party script.
 */
type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  execute: (id: string) => void;
  reset: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<TurnstileApi> | null = null;
let widgetId: string | null = null;
let pending: { resolve: (t: string) => void; reject: (e: Error) => void } | null = null;

export function preloadTurnstile(): Promise<TurnstileApi> {
  if (loading) return loading;
  loading = new Promise<TurnstileApi>((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    s.onerror = () => {
      loading = null;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/** Get a fresh single-use token. Shows a challenge only if Cloudflare needs one. */
export async function getTurnstileToken(siteKey: string, container: HTMLElement): Promise<string> {
  const ts = await preloadTurnstile();
  if (!widgetId) {
    widgetId = ts.render(container, {
      sitekey: siteKey,
      execution: "execute",
      appearance: "interaction-only",
      theme: "dark",
      callback: (token: string) => {
        pending?.resolve(token);
        pending = null;
      },
      "error-callback": () => {
        pending?.reject(new Error("turnstile"));
        pending = null;
      },
      "expired-callback": () => ts.reset(widgetId!),
    });
  } else {
    ts.reset(widgetId);
  }
  return new Promise<string>((resolve, reject) => {
    pending = { resolve, reject };
    ts.execute(widgetId!);
    setTimeout(() => {
      if (pending) {
        pending.reject(new Error("turnstile timeout"));
        pending = null;
      }
    }, 30_000);
  });
}
