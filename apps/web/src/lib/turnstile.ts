/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Cloudflare Turnstile, loaded lazily the first time someone starts typing,
 * so people who only read never load a third-party script.
 */
type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<TurnstileApi> | null = null;
let widgetId: string | null = null;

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

/**
 * Get a fresh single-use token. A new widget is rendered for every send
 * (in the composer being used), which is the most reliable way to get a
 * new token. It only shows a challenge if Cloudflare needs one.
 */
export async function getTurnstileToken(siteKey: string, container: HTMLElement): Promise<string> {
  const ts = await preloadTurnstile();
  if (widgetId) {
    try {
      ts.remove(widgetId);
    } catch {
      /* already gone */
    }
    widgetId = null;
  }
  return new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("turnstile timeout")), 30_000);
    widgetId = ts.render(container, {
      sitekey: siteKey,
      appearance: "interaction-only",
      theme: "dark",
      callback: (token: string) => {
        clearTimeout(timer);
        resolve(token);
      },
      "error-callback": () => {
        clearTimeout(timer);
        reject(new Error("turnstile"));
      },
    });
  });
}
