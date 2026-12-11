/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { describe, expect, it } from "vitest";
import { MAX_DEPTH, TTL_MS } from "@echo/core";
import { HOUR, MIN, freshFeed, ip } from "./helpers";

async function post(f: ReturnType<typeof freshFeed>, body: string, n: number, parentId?: string) {
  const r = await f.run((feed) => feed.createPost({ body, ipHash: ip(n), parentId }));
  if (!r.ok) throw new Error(`post failed: ${r.error.error}`);
  return r.post;
}

describe("posting and reading", () => {
  it("creates a post that lives exactly 4 hours", async () => {
    const f = freshFeed();
    const p = await post(f, "  hello there  ", 1);
    expect(p.body).toBe("hello there");
    expect(p.expiresAt - p.createdAt).toBe(TTL_MS);
    const feed = await f.run((x) => x.feed());
    expect(feed.posts.map((x) => x.id)).toEqual([p.id]);
  });

  it("shows newest first", async () => {
    const f = freshFeed();
    const a = await post(f, "first", 1);
    f.advance(MIN);
    const b = await post(f, "second", 2);
    const feed = await f.run((x) => x.feed());
    expect(feed.posts.map((x) => x.id)).toEqual([b.id, a.id]);
  });

  it("rejects bad input on the server", async () => {
    const f = freshFeed();
    const r1 = await f.run((x) => x.createPost({ body: "", ipHash: ip(1) }));
    const r2 = await f.run((x) => x.createPost({ body: "a".repeat(281), ipHash: ip(1) }));
    const r3 = await f.run((x) => x.createPost({ body: "ok", ipHash: "raw-ip-1.2.3.4" }));
    const r4 = await f.run((x) => x.createPost({ body: "ok", ipHash: ip(1), parentId: "'; DROP TABLE posts;--" }));
    expect([r1, r2, r3, r4].map((r) => (r.ok ? "ok" : r.error.error))).toEqual([
      "empty",
      "too_long",
      "bad_request",
      "bad_request",
    ]);
  });
});

describe("expiry", () => {
  it("hides expired posts instantly, even before the alarm runs", async () => {
    const f = freshFeed();
    await post(f, "short lived", 1);
    f.advance(TTL_MS - 1);
    expect((await f.run((x) => x.feed())).posts).toHaveLength(1);
    f.advance(1); // expires_at > now is now false
    expect((await f.run((x) => x.feed())).posts).toHaveLength(0);
    // Still on disk until cleanup:
    const rows = await f.run((x, s) => s.storage.sql.exec<{ n: number }>("SELECT COUNT(*) n FROM posts").one().n);
    expect(rows).toBe(1);
  });

  it("alarm hard-deletes expired rows and re-arms for the next one", async () => {
    const f = freshFeed();
    await post(f, "old", 1);
    f.advance(HOUR);
    const newer = await post(f, "newer", 2);
    // Alarm is armed for the earliest cleanup: the first rate event leaving its 1h window.
    const armed = await f.run((x, s) => s.storage.getAlarm());
    expect(armed).toBe(f.now);

    f.advance(TTL_MS - HOUR); // first post expires now
    await f.run(async (x) => x.alarm());
    const left = await f.run((x, s) =>
      s.storage.sql.exec<{ id: string }>("SELECT id FROM posts").toArray().map((r) => r.id),
    );
    expect(left).toEqual([newer.id]);
    expect(await f.run((x, s) => s.storage.getAlarm())).toBe(newer.expiresAt);
  });

  it("sets a long idle check when nothing is left", async () => {
    const f = freshFeed();
    await post(f, "bye", 1);
    f.advance(TTL_MS);
    await f.run(async (x) => x.alarm());
    const rows = await f.run((x, s) => s.storage.sql.exec<{ n: number }>("SELECT COUNT(*) n FROM posts").one().n);
    expect(rows).toBe(0);
    expect(await f.run((x, s) => s.storage.getAlarm())).toBe(f.now + 6 * HOUR);
  });
});

describe("threads and replies", () => {
  it("shows replies on the thread, oldest first, and a count in the feed", async () => {
    const f = freshFeed();
    const p = await post(f, "rough day", 1);
    f.advance(MIN);
    const r1 = await post(f, "hang in there", 2, p.id);
    f.advance(MIN);
    const r2 = await post(f, "same here", 3, p.id);
    const feed = await f.run((x) => x.feed());
    expect(feed.posts).toHaveLength(1);
    expect(feed.posts[0]!.replyCount).toBe(2);
    const t = await f.run((x) => x.thread(p.id));
    expect(t!.replies.map((r) => r.id)).toEqual([r1.id, r2.id]);
    expect(t!.replies.every((r) => r.rootId === p.id && r.depth === 1)).toBe(true);
  });

  it("allows replies to replies, up to the depth limit", async () => {
    const f = freshFeed();
    let parent = await post(f, "post", 1);
    const root = parent.id;
    for (let d = 1; d <= MAX_DEPTH; d++) {
      f.advance(11_000);
      parent = await post(f, `level ${d}`, 1 + d, parent.id);
      expect(parent.depth).toBe(d);
      expect(parent.rootId).toBe(root);
    }
    f.advance(11_000);
    const tooDeep = await f.run((x) => x.createPost({ body: "deeper", ipHash: ip(99), parentId: parent.id }));
    expect(tooDeep.ok ? "ok" : tooDeep.error.error).toBe("bad_request");
    const t = await f.run((x) => x.thread(root));
    expect(t!.replies).toHaveLength(MAX_DEPTH);
    expect((await f.run((x) => x.feed())).posts[0]!.replyCount).toBe(MAX_DEPTH);
  });

  it("never lets a reply outlive the thread", async () => {
    const f = freshFeed();
    const p = await post(f, "post", 1);
    f.advance(HOUR);
    const r = await post(f, "reply", 2, p.id);
    f.advance(HOUR);
    const rr = await post(f, "reply to reply", 3, r.id);
    expect(r.expiresAt).toBe(p.expiresAt);
    expect(rr.expiresAt).toBe(p.expiresAt);
  });

  it("hides a reported reply together with the replies under it", async () => {
    const f = freshFeed();
    const p = await post(f, "post", 1);
    const bad = await post(f, "bad reply", 2, p.id);
    f.advance(11_000);
    await post(f, "answer to bad reply", 3, bad.id);
    const good = await post(f, "good reply", 4, p.id);
    for (const n of [10, 11, 12]) await f.run((x) => x.report({ id: bad.id, ipHash: ip(n) }));
    const t = await f.run((x) => x.thread(p.id));
    expect(t!.replies.map((r) => r.id)).toEqual([good.id]);
    expect((await f.run((x) => x.feed())).posts[0]!.replyCount).toBe(1);
  });

  it("returns no thread for a missing, expired, hidden or non-top-level post", async () => {
    const f = freshFeed();
    const p = await post(f, "post", 1);
    const r = await post(f, "reply", 2, p.id);
    expect(await f.run((x) => x.thread(r.id))).toBeNull();
    expect(await f.run((x) => x.thread("not-an-id"))).toBeNull();
    expect(await f.run((x) => x.thread(crypto.randomUUID()))).toBeNull();
    f.advance(TTL_MS);
    expect(await f.run((x) => x.thread(p.id))).toBeNull();
  });

  it("deletes a whole thread, at every depth, when it expires", async () => {
    const f = freshFeed();
    const p = await post(f, "post", 1);
    const r = await post(f, "reply", 2, p.id);
    f.advance(11_000);
    await post(f, "reply to reply", 3, r.id);
    f.advance(TTL_MS);
    await f.run((x) => x.cleanup());
    const n = await f.run((x, s) => s.storage.sql.exec<{ n: number }>("SELECT COUNT(*) n FROM posts").one().n);
    expect(n).toBe(0);
  });

  it("removes orphaned replies at any depth in cleanup", async () => {
    const f = freshFeed();
    const p = await post(f, "post", 1);
    const r = await post(f, "reply", 2, p.id);
    f.advance(11_000);
    await post(f, "reply to reply", 3, r.id);
    await f.run((x, s) => s.storage.sql.exec("DELETE FROM posts WHERE id = ?", r.id));
    await f.run((x) => x.cleanup());
    const left = await f.run((x, s) => s.storage.sql.exec<{ id: string }>("SELECT id FROM posts").toArray().map((x) => x.id));
    expect(left).toEqual([p.id]);
  });

  it("refuses replies to expired posts", async () => {
    const f = freshFeed();
    const p = await post(f, "post", 1);
    f.advance(TTL_MS);
    const res = await f.run((x) => x.createPost({ body: "late", ipHash: ip(2), parentId: p.id }));
    expect(res.ok ? "ok" : res.error.error).toBe("parent_gone");
  });
});

describe("random names", () => {
  it("stores a valid name with the post", async () => {
    const f = freshFeed();
    const r = await f.run((x) => x.createPost({ body: "hi", author: "calm_otter_42", ipHash: ip(1) }));
    expect(r.ok && r.post.author).toBe("calm_otter_42");
    expect((await f.run((x) => x.feed())).posts[0]!.author).toBe("calm_otter_42");
  });
  it("accepts posts with no name (older clients)", async () => {
    const f = freshFeed();
    const r = await f.run((x) => x.createPost({ body: "hi", ipHash: ip(1) }));
    expect(r.ok && r.post.author).toBeNull();
  });
  it("refuses names that are not from the word lists", async () => {
    const f = freshFeed();
    for (const author of ["admin", "evil_otter_42", "<script>", 42]) {
      const r = await f.run((x) => x.createPost({ body: "hi", author, ipHash: ip(1) }));
      expect(r.ok ? "ok" : r.error.error).toBe("bad_request");
    }
  });
});

describe("schema migration", () => {
  it("upgrades an older database (no threads or names) in place", async () => {
    const f = freshFeed();
    await f.run((x, s) => {
      const sql = s.storage.sql;
      sql.exec("DROP TABLE posts");
      sql.exec(`CREATE TABLE posts (id TEXT PRIMARY KEY, parent_id TEXT NULL, body TEXT NOT NULL,
        created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, report_count INTEGER NOT NULL DEFAULT 0)`);
      const p = "11111111-1111-4111-8111-111111111111";
      sql.exec("INSERT INTO posts (id, parent_id, body, created_at, expires_at) VALUES (?, NULL, 'old post', ?, ?)", p, f.now, f.now + HOUR);
      sql.exec("INSERT INTO posts (id, parent_id, body, created_at, expires_at) VALUES ('22222222-2222-4222-8222-222222222222', ?, 'old reply', ?, ?)", p, f.now, f.now + HOUR);
      // Run the constructor's migration again on the old table.
      (x as unknown as { migrate(): void }).migrate();
    });
    const feed = await f.run((x) => x.feed());
    expect(feed.posts[0]!.replyCount).toBe(1);
    expect(feed.posts[0]!.author).toBeNull();
    const t = await f.run((x) => x.thread("11111111-1111-4111-8111-111111111111"));
    expect(t!.replies[0]!.depth).toBe(1);
  });
});

describe("rate limiting (per hashed IP)", () => {
  it("allows 1 post per 10 seconds", async () => {
    const f = freshFeed();
    await post(f, "one", 1);
    f.advance(2_000);
    const r = await f.run((x) => x.createPost({ body: "two", ipHash: ip(1) }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.error).toBe("rate_limited");
      expect(r.error.retryAfterMs).toBe(8_000);
    }
    // Someone else is not affected.
    expect((await f.run((x) => x.createPost({ body: "other", ipHash: ip(2) }))).ok).toBe(true);
    f.advance(8_000);
    expect((await f.run((x) => x.createPost({ body: "two", ipHash: ip(1) }))).ok).toBe(true);
  });

  it("allows at most 30 per hour", async () => {
    const f = freshFeed();
    // Use a feed-size-independent check: call the limiter directly.
    await f.run((x, s) => {
      for (let i = 0; i < 30; i++) {
        s.storage.sql.exec("INSERT INTO rate_events (ip_hash, ts) VALUES (?, ?)", ip(1), f.now - 50 * MIN + i * 60_000);
      }
    });
    const wait = await f.run((x) => x.rateLimitWait(ip(1), f.now));
    expect(wait).toBe(10 * MIN); // oldest event leaves the window in 10 minutes
    f.advance(10 * MIN);
    expect(await f.run((x) => x.rateLimitWait(ip(1), f.now))).toBe(0);
  });

  it("cleans up old rate events in the alarm", async () => {
    const f = freshFeed();
    await post(f, "hi", 1);
    f.advance(HOUR);
    await f.run((x) => x.cleanup());
    const n = await f.run((x, s) => s.storage.sql.exec<{ n: number }>("SELECT COUNT(*) n FROM rate_events").one().n);
    expect(n).toBe(0);
  });
});

describe("reports", () => {
  it("auto-hides a post at 3 reports, counting each person once", async () => {
    const f = freshFeed();
    const p = await post(f, "mean post", 1);
    const r1 = await f.run((x) => x.report({ id: p.id, ipHash: ip(2) }));
    const again = await f.run((x) => x.report({ id: p.id, ipHash: ip(2) }));
    const r2 = await f.run((x) => x.report({ id: p.id, ipHash: ip(3) }));
    expect([r1, again, r2].map((r) => r.ok && r.hidden)).toEqual([false, false, false]);
    expect((await f.run((x) => x.feed())).posts).toHaveLength(1);
    const r3 = await f.run((x) => x.report({ id: p.id, ipHash: ip(4) }));
    expect(r3.ok && r3.hidden).toBe(true);
    expect((await f.run((x) => x.feed())).posts).toHaveLength(0);
  });

  it("deletes reports when the post expires", async () => {
    const f = freshFeed();
    const p = await post(f, "post", 1);
    await f.run((x) => x.report({ id: p.id, ipHash: ip(2) }));
    f.advance(TTL_MS);
    await f.run((x) => x.cleanup());
    const n = await f.run((x, s) => s.storage.sql.exec<{ n: number }>("SELECT COUNT(*) n FROM reports").one().n);
    expect(n).toBe(0);
  });

  it("limits reports per person per hour", async () => {
    const f = freshFeed(); // test limit: 5 reports per hour
    const ids: string[] = [];
    for (let i = 1; i <= 5; i++) ids.push((await post(f, `p${i}`, i)).id);
    // One person reports all 5 posts: that uses up their hourly allowance.
    for (const id of ids) expect((await f.run((x) => x.report({ id, ipHash: ip(50) }))).ok).toBe(true);
    // Someone else can still report.
    expect((await f.run((x) => x.report({ id: ids[0]!, ipHash: ip(51) }))).ok).toBe(true);
    // A 6th report from the same person within the hour is refused.
    const p6 = await f.run((x, s) => {
      s.storage.sql.exec("DELETE FROM posts WHERE id = ?", ids[4]!);
      return x.createPost({ body: "p6", ipHash: ip(60) });
    });
    if (!p6.ok) throw new Error("setup");
    const over = await f.run((x) => x.report({ id: p6.post.id, ipHash: ip(50) }));
    expect(over.ok ? "ok" : over.error.error).toBe("rate_limited");
  });

  it("counts a person once across UTC midnight (yesterday's hash)", async () => {
    const f = freshFeed();
    const p = await post(f, "post", 1);
    await f.run((x) => x.report({ id: p.id, ipHash: ip(70) })); // yesterday's hash
    // Next day: new hash ip(71), and yesterday's ip(70) passed along.
    const again = await f.run((x) => x.report({ id: p.id, ipHash: ip(71), prevIpHash: ip(70) }));
    expect(again.ok).toBe(true);
    const n = await f.run((x, s) => s.storage.sql.exec<{ c: number }>("SELECT report_count c FROM posts").one().c);
    expect(n).toBe(1);
  });

  it("applies the posting rate limit across UTC midnight too", async () => {
    const f = freshFeed();
    await post(f, "before midnight", 80);
    f.advance(2_000);
    const r = await f.run((x) => x.createPost({ body: "after", ipHash: ip(81), prevIpHash: ip(80) }));
    expect(r.ok ? "ok" : r.error.error).toBe("rate_limited");
  });

  it("returns not_found for missing posts", async () => {
    const f = freshFeed();
    const r = await f.run((x) => x.report({ id: crypto.randomUUID(), ipHash: ip(2) }));
    expect(r.ok ? "ok" : r.error.error).toBe("not_found");
  });
});

describe("live post cap", () => {
  it("rejects new posts when full, and accepts again after expiry", async () => {
    const f = freshFeed();
    const cap = await f.run((x) => x.cfg.MAX_LIVE_POSTS); // 10 in tests
    for (let i = 1; i <= cap; i++) await post(f, `post ${i}`, i);
    const full = await f.run((x) => x.createPost({ body: "one more", ipHash: ip(99) }));
    expect(full.ok ? "ok" : full.error.error).toBe("feed_full");
    f.advance(TTL_MS);
    expect((await f.run((x) => x.createPost({ body: "room now", ipHash: ip(99) }))).ok).toBe(true);
  });
});

describe("internal HTTP", () => {
  it("serves the feed and posts through fetch", async () => {
    const f = freshFeed();
    const res = await f.stub.fetch("https://feed/post", {
      method: "POST",
      body: JSON.stringify({ body: "via fetch", ipHash: ip(1) }),
    });
    expect(res.status).toBe(201);
    const feed = await (await f.stub.fetch("https://feed/feed")).json<{ posts: unknown[] }>();
    expect(feed.posts).toHaveLength(1);
    expect((await f.stub.fetch("https://feed/nope")).status).toBe(404);
  });

  it("returns a generic error for malformed JSON", async () => {
    const f = freshFeed();
    const res = await f.stub.fetch("https://feed/post", { method: "POST", body: "{not json" });
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "server_error" });
  });
});
