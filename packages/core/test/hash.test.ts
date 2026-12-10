/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { describe, expect, it } from "vitest";
import { dayKey, hashIp, hashIpPair, normalizeIp } from "../src";

const SALT = "test-salt-test-salt-test-salt-123";
const DAY1 = Date.UTC(2026, 11, 10, 9, 0);
const DAY1_LATER = Date.UTC(2026, 11, 10, 23, 59);
const DAY2 = Date.UTC(2026, 11, 11, 0, 1);

describe("hashIp", () => {
  it("gives the same hash for the same IP on the same day", async () => {
    expect(await hashIp("203.0.113.5", SALT, DAY1)).toBe(await hashIp("203.0.113.5", SALT, DAY1_LATER));
  });
  it("gives a different hash on a different day", async () => {
    expect(await hashIp("203.0.113.5", SALT, DAY1)).not.toBe(await hashIp("203.0.113.5", SALT, DAY2));
  });
  it("gives different hashes for different IPs and salts", async () => {
    expect(await hashIp("203.0.113.5", SALT, DAY1)).not.toBe(await hashIp("203.0.113.6", SALT, DAY1));
    expect(await hashIp("203.0.113.5", SALT, DAY1)).not.toBe(await hashIp("203.0.113.5", SALT + "x", DAY1));
  });
  it("never contains the raw IP", async () => {
    const h = await hashIp("203.0.113.5", SALT, DAY1);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain("203.0.113.5");
  });
  it("uses UTC days", () => {
    expect(dayKey(DAY1)).toBe("2026-12-10");
  });
});

describe("normalizeIp", () => {
  it("keeps IPv4 whole", () => {
    expect(normalizeIp("203.0.113.5")).toBe("203.0.113.5");
    expect(normalizeIp("::ffff:203.0.113.5")).toBe("203.0.113.5");
  });
  it("cuts IPv6 to its /64", () => {
    expect(normalizeIp("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe("2001:0db8:0001:0002::/64");
    expect(normalizeIp("2001:DB8:1:2::1")).toBe("2001:0db8:0001:0002::/64");
    expect(normalizeIp("2001:db8::1%eth0")).toBe("2001:0db8:0000:0000::/64");
  });
});

describe("hashing groups one subscriber together", () => {
  it("gives one hash for every address in an IPv6 /64", async () => {
    const a = await hashIp("2001:db8:1:2::1", SALT, DAY1);
    const b = await hashIp("2001:db8:1:2:ffff:ffff:ffff:fffe", SALT, DAY1);
    const c = await hashIp("2001:db8:1:3::1", SALT, DAY1);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
  it("hashIpPair includes yesterday's hash for the midnight overlap", async () => {
    const pair = await hashIpPair("203.0.113.5", SALT, DAY2);
    expect(pair.current).toBe(await hashIp("203.0.113.5", SALT, DAY2));
    expect(pair.previous).toBe(await hashIp("203.0.113.5", SALT, DAY1));
  });
});
