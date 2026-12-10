/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { describe, expect, it } from "vitest";
import { checkBody, cleanBody, countChars, isPostId } from "../src";

describe("checkBody", () => {
  it("rejects empty and whitespace-only input", () => {
    expect(checkBody("", 280)).toEqual({ ok: false, reason: "empty" });
    expect(checkBody("   \n\t  ", 280)).toEqual({ ok: false, reason: "empty" });
  });
  it("rejects non-strings", () => {
    expect(checkBody(42, 280)).toEqual({ ok: false, reason: "not_text" });
    expect(checkBody(null, 280)).toEqual({ ok: false, reason: "not_text" });
  });
  it("trims and accepts normal text", () => {
    expect(checkBody("  long day, good coffee  ", 280)).toEqual({ ok: true, body: "long day, good coffee" });
  });
  it("accepts exactly the max and rejects one over", () => {
    expect(checkBody("a".repeat(280), 280).ok).toBe(true);
    expect(checkBody("a".repeat(281), 280)).toEqual({ ok: false, reason: "too_long" });
  });
  it("rejects huge payloads early", () => {
    expect(checkBody("a".repeat(100_000), 280)).toEqual({ ok: false, reason: "too_long" });
  });
  it("strips control characters and bidi overrides", () => {
    expect(cleanBody("hi\u0000\u0007 there‮")).toBe("hi there");
    expect(checkBody("\u0001\u0002", 280)).toEqual({ ok: false, reason: "empty" });
  });
  it("keeps newlines but collapses big gaps", () => {
    expect(cleanBody("a\r\n\r\n\r\n\r\nb")).toBe("a\n\nb");
  });
  it("counts emoji and combined characters as one", () => {
    expect(countChars("👍🏽")).toBe(1);
    expect(countChars("👨‍👩‍👧")).toBe(1);
    expect(countChars("é")).toBe(1);
    expect(checkBody("🙂".repeat(280), 280).ok).toBe(true);
  });
  it("handles unicode text", () => {
    expect(checkBody("今日はいい日でした", 280)).toEqual({ ok: true, body: "今日はいい日でした" });
  });
});

describe("isPostId", () => {
  it("accepts UUIDs only", () => {
    expect(isPostId(crypto.randomUUID())).toBe(true);
    expect(isPostId("1; DROP TABLE posts")).toBe(false);
    expect(isPostId(undefined)).toBe(false);
  });
});
