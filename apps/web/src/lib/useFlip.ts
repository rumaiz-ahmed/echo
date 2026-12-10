/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { useLayoutEffect, useRef, type RefObject } from "react";

const MAX_ANIMATED = 30;
// Same critically damped spring as --spring in index.css.
const SPRING =
  "linear(0, 0.06, 0.186, 0.329, 0.466, 0.584, 0.682, 0.76, 0.821, 0.868, 0.903, 0.929, 0.949, 0.963, 0.973, 0.981, 0.986, 0.99, 0.993, 0.995, 1)";

/** Current translateY of an element mid-animation (0 if none). */
function liveOffset(el: HTMLElement): number {
  const t = getComputedStyle(el).transform;
  if (!t || t === "none") return 0;
  return new DOMMatrixReadOnly(t).m42;
}

/**
 * FLIP layout animation: when items move (a new post lands on top, or one
 * leaves), the rest glide to their new spot with transform only.
 * If a glide is interrupted, the next one starts from where the item is
 * on screen right now, never from its target, so nothing snaps.
 * Children must have a data-flip-id attribute.
 */
export function useFlip(container: RefObject<HTMLElement | null>, deps: unknown[]) {
  const last = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const el = container.current;
    if (!el) return;
    if (last.current.size === 0) {
      // First render: nothing to animate. Record positions after paint so we
      // don't force an extra layout while the page is booting.
      const id = requestAnimationFrame(() => {
        const m = new Map<string, number>();
        el.querySelectorAll<HTMLElement>(":scope > [data-flip-id]").forEach((i) => m.set(i.dataset.flipId!, i.offsetTop));
        last.current = m;
      });
      return () => cancelAnimationFrame(id);
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = Array.from(el.querySelectorAll<HTMLElement>(":scope > [data-flip-id]"));
    const next = new Map<string, number>();
    items.forEach((item, i) => {
      const id = item.dataset.flipId!;
      const top = item.offsetTop;
      next.set(id, top);
      const prev = last.current.get(id);
      if (reduce || i >= MAX_ANIMATED || prev === undefined || prev === top) return;
      const from = prev - top + liveOffset(item);
      item.getAnimations().forEach((a) => a.cancel());
      item.animate([{ transform: `translateY(${from}px)` }, { transform: "translateY(0)" }], {
        duration: 500,
        easing: SPRING,
      });
    });
    last.current = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
