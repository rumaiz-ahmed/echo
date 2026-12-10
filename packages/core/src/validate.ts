/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

// C0/C1 control characters except tab (\t) and newline (\n),
// plus bidi overrides/isolates that can be used to disguise text.
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F‪-‮⁦-⁩]/g;

/** Count characters the way a person sees them (emoji = 1). */
export function countChars(text: string): number {
  let n = 0;
  for (const _ of segmenter.segment(text)) n++;
  return n;
}

/** Normalize text the same way on the client and the server. */
export function cleanBody(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(UNSAFE, "")
    // At most 4 combining marks per character: enough for every real script
    // and emoji (variation selectors, keycaps), not enough to draw over the page.
    .replace(/(\p{M}{4})\p{M}+/gu, "$1")
    .replace(/\t/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type BodyCheck =
  | { ok: true; body: string }
  | { ok: false; reason: "empty" | "too_long" | "not_text" };

export function checkBody(raw: unknown, maxLength: number): BodyCheck {
  if (typeof raw !== "string") return { ok: false, reason: "not_text" };
  // Reject absurd payloads before doing any real work.
  if (raw.length > maxLength * 16) return { ok: false, reason: "too_long" };
  const body = cleanBody(raw);
  if (body.length === 0) return { ok: false, reason: "empty" };
  if (countChars(body) > maxLength) return { ok: false, reason: "too_long" };
  return { ok: true, body };
}

const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function isPostId(v: unknown): v is string {
  return typeof v === "string" && ID_RE.test(v);
}
