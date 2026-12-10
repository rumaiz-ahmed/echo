/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { describe, expect, it } from "vitest";
import { countdownLabel, countdownLongLabel, formatAge, formatRemaining, formatWait } from "../src";

const MIN = 60_000;
const H = 60 * MIN;

describe("formatRemaining", () => {
  it("formats hours and minutes", () => {
    expect(formatRemaining(3 * H + 12 * MIN)).toBe("3h 12m");
    expect(formatRemaining(4 * H)).toBe("4h");
  });
  it("rounds partial minutes up so it never shows 0m", () => {
    expect(formatRemaining(3 * H + 11 * MIN + 1)).toBe("3h 12m");
    expect(formatRemaining(61_000)).toBe("2m");
  });
  it("formats minutes only under an hour", () => {
    expect(formatRemaining(12 * MIN)).toBe("12m");
  });
  it("says under a minute near the end", () => {
    expect(formatRemaining(30_000)).toBe("under a minute");
  });
  it("returns empty when expired", () => {
    expect(formatRemaining(0)).toBe("");
    expect(formatRemaining(-5)).toBe("");
  });
  it("builds a calm label", () => {
    expect(countdownLabel(3 * H + 12 * MIN)).toBe("fades in 3h 12m");
    expect(countdownLongLabel(3 * H + 12 * MIN)).toBe("disappears in 3h 12m");
    expect(countdownLabel(0)).toBe("gone");
  });
});

describe("formatWait", () => {
  it("uses seconds, then minutes", () => {
    expect(formatWait(7_200)).toBe("8s");
    expect(formatWait(0)).toBe("1s");
    expect(formatWait(90_000)).toBe("2m");
  });
});

describe("formatAge", () => {
  it("reads like a feed timestamp", () => {
    expect(formatAge(20_000)).toBe("now");
    expect(formatAge(12 * MIN + 30_000)).toBe("12m");
    expect(formatAge(3 * H + 5 * MIN)).toBe("3h");
  });
});
