/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { describe, expect, it } from "vitest";
import { ADJECTIVES, ANIMALS, isValidName, randomName } from "../src";

describe("random names", () => {
  it("makes valid names like calm_otter_42", () => {
    for (let i = 0; i < 200; i++) {
      const n = randomName();
      expect(n).toMatch(/^[a-z]+_[a-z]+_[1-9][0-9]$/);
      expect(isValidName(n)).toBe(true);
    }
  });
  it("has enough variety", () => {
    expect(ADJECTIVES.length * ANIMALS.length * 90).toBeGreaterThan(300_000);
    expect(new Set(Array.from({ length: 500 }, randomName)).size).toBeGreaterThan(480);
  });
  it("rejects anything not built from the lists", () => {
    for (const bad of ["admin", "calm_otter", "calm_otter_7", "calm_otter_100", "evil_otter_42", "calm_admin_42",
      "Calm_Otter_42", "calm_otter_42 ", "<b>x</b>", "", null, 42]) {
      expect(isValidName(bad)).toBe(false);
    }
  });
});
