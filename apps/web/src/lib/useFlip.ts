/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { useLayoutEffect, useRef, type RefObject } from "react";

const MAX_ANIMATED = 30;

/**
 * FLIP layout animation: when items move (a new post arrives on top, or one
 * leaves), they glide to their new spot using transform only.
 * Children must have a data-flip-id attribute.
 */
export function useFlip(container: RefObject<HTMLElement | null>, deps: unknown[]) {
  const last = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const el = container.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = Array.from(el.querySelectorAll<HTMLElement>(":scope > [data-flip-id]"));
    const next = new Map<string, number>();
    items.forEach((item, i) => {
      const id = item.dataset.flipId!;
      const top = item.offsetTop;
      next.set(id, top);
      const prev = last.current.get(id);
      if (reduce || i >= MAX_ANIMATED || prev === undefined || prev === top) return;
      item.animate([{ transform: `translateY(${prev - top}px)` }, { transform: "translateY(0)" }], {
        duration: 300,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      });
    });
    last.current = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
