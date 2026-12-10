/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { DurableObject } from "cloudflare:workers";
import {
  TTL_MS,
  checkBody,
  isPostId,
  type ApiError,
  type FeedPost,
  type FeedResponse,
  type PublicPost,
} from "@echo/core";
import { parseFeedEnv, type FeedEnv } from "./env";

const HOUR = 60 * 60 * 1000;
const IDLE_CHECK_MS = 6 * HOUR;
const FEED_LIMIT = 100;

type Row = {
  id: string;
  parent_id: string | null;
  body: string;
  created_at: number;
  expires_at: number;
};

export type PostResult =
  | { ok: true; post: PublicPost }
  | { ok: false; status: number; error: ApiError };

export type ReportResult =
  | { ok: true; hidden: boolean }
  | { ok: false; status: number; error: ApiError };

const toPublic = (r: Row): PublicPost => ({
  id: r.id,
  parentId: r.parent_id,
  body: r.body,
  createdAt: r.created_at,
  expiresAt: r.expires_at,
});

/**
 * One global feed. All state lives in this object's SQLite database.
 * Every query filters on expires_at, so expired posts vanish instantly
 * even if the cleanup alarm runs late.
 */
export class Feed extends DurableObject<Env> {
  /** Overridable clock so tests never wait four real hours. */
  now: () => number = () => Date.now();
  readonly cfg: FeedEnv;
  private sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.cfg = parseFeedEnv(env as unknown as Record<string, unknown>);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS posts (
        id TEXT PRIMARY KEY,
        parent_id TEXT NULL,
        body TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        report_count INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS posts_expires_at ON posts (expires_at);
      CREATE INDEX IF NOT EXISTS posts_parent_id ON posts (parent_id);
      CREATE TABLE IF NOT EXISTS reports (
        post_id TEXT NOT NULL,
        ip_hash TEXT NOT NULL,
        PRIMARY KEY (post_id, ip_hash)
      );
      CREATE TABLE IF NOT EXISTS rate_events (
        ip_hash TEXT NOT NULL,
        ts INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS rate_events_ip_ts ON rate_events (ip_hash, ts);
      CREATE INDEX IF NOT EXISTS rate_events_ts ON rate_events (ts);
      CREATE TABLE IF NOT EXISTS report_events (
        ip_hash TEXT NOT NULL,
        ts INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS report_events_ip_ts ON report_events (ip_hash, ts);
      CREATE INDEX IF NOT EXISTS report_events_ts ON report_events (ts);
    `);
  }

  private get ttl(): number {
    return this.cfg.TEST_TTL_MS ?? TTL_MS;
  }

  // ---------- reads ----------

  feed(): FeedResponse {
    const now = this.now();
    const hide = this.cfg.REPORT_HIDE_THRESHOLD;
    const tops = this.sql
      .exec<Row>(
        `SELECT id, parent_id, body, created_at, expires_at FROM posts
         WHERE parent_id IS NULL AND expires_at > ? AND report_count < ?
         ORDER BY created_at DESC LIMIT ?`,
        now,
        hide,
        FEED_LIMIT,
      )
      .toArray();
    const byId = new Map<string, FeedPost>();
    const posts = tops.map((r) => {
      const p: FeedPost = { ...toPublic(r), replies: [] };
      byId.set(p.id, p);
      return p;
    });
    if (posts.length > 0) {
      const oldest = tops[tops.length - 1]!.created_at;
      const replies = this.sql
        .exec<Row>(
          `SELECT r.id, r.parent_id, r.body, r.created_at, r.expires_at
           FROM posts r JOIN posts p ON r.parent_id = p.id
           WHERE p.parent_id IS NULL AND p.created_at >= ?
             AND p.expires_at > ? AND p.report_count < ?
             AND r.expires_at > ? AND r.report_count < ?
           ORDER BY r.created_at ASC`,
          oldest,
          now,
          hide,
          now,
          hide,
        )
        .toArray();
      for (const r of replies) byId.get(r.parent_id!)?.replies.push(toPublic(r));
    }
    return { posts, now };
  }

  // ---------- writes ----------

  async createPost(input: {
    body: unknown;
    parentId?: unknown;
    ipHash: unknown;
    prevIpHash?: unknown;
  }): Promise<PostResult> {
    const now = this.now();
    const hashes = identity(input.ipHash, input.prevIpHash);
    if (!hashes) return { ok: false, status: 400, error: { error: "bad_request" } };
    const check = checkBody(input.body, this.cfg.MAX_POST_LENGTH);
    if (!check.ok) return { ok: false, status: 400, error: { error: check.reason } };

    let parentId: string | null = null;
    let expiresAt = now + this.ttl;
    if (input.parentId !== undefined && input.parentId !== null) {
      if (!isPostId(input.parentId)) return { ok: false, status: 400, error: { error: "bad_request" } };
      const parent = this.sql
        .exec<{ expires_at: number }>(
          `SELECT expires_at FROM posts
           WHERE id = ? AND parent_id IS NULL AND expires_at > ? AND report_count < ?`,
          input.parentId,
          now,
          this.cfg.REPORT_HIDE_THRESHOLD,
        )
        .toArray()[0];
      if (!parent) return { ok: false, status: 404, error: { error: "parent_gone" } };
      parentId = input.parentId;
      // A reply can never outlive its post.
      expiresAt = Math.min(expiresAt, parent.expires_at);
    }

    const wait = this.rateLimitWait(hashes, now);
    if (wait > 0) return { ok: false, status: 429, error: { error: "rate_limited", retryAfterMs: wait } };

    const live = this.sql
      .exec<{ n: number }>("SELECT COUNT(*) AS n FROM posts WHERE expires_at > ?", now)
      .one().n;
    if (live >= this.cfg.MAX_LIVE_POSTS) return { ok: false, status: 503, error: { error: "feed_full" } };

    const id = crypto.randomUUID();
    this.sql.exec(
      "INSERT INTO posts (id, parent_id, body, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
      id,
      parentId,
      check.body,
      now,
      expiresAt,
    );
    this.sql.exec("INSERT INTO rate_events (ip_hash, ts) VALUES (?, ?)", hashes[0], now);
    await this.armAlarm();
    return {
      ok: true,
      post: { id, parentId, body: check.body, createdAt: now, expiresAt },
    };
  }

  async report(input: { id: unknown; ipHash: unknown; prevIpHash?: unknown }): Promise<ReportResult> {
    const now = this.now();
    const hashes = identity(input.ipHash, input.prevIpHash);
    if (!isPostId(input.id) || !hashes) {
      return { ok: false, status: 400, error: { error: "bad_request" } };
    }
    const post = this.sql
      .exec<{ report_count: number }>("SELECT report_count FROM posts WHERE id = ? AND expires_at > ?", input.id, now)
      .toArray()[0];
    if (!post) return { ok: false, status: 404, error: { error: "not_found" } };

    // One person counts once, also across UTC midnight (today's or yesterday's hash).
    const already =
      this.sql
        .exec<{ n: number }>(
          `SELECT COUNT(*) AS n FROM reports WHERE post_id = ? AND ip_hash IN (${marks(hashes)})`,
          input.id,
          ...hashes,
        )
        .one().n > 0;
    if (already) return { ok: true, hidden: post.report_count >= this.cfg.REPORT_HIDE_THRESHOLD };

    // A limit on reports per person, like the one on posts.
    const recent = this.sql
      .exec<{ n: number; first: number | null }>(
        `SELECT COUNT(*) AS n, MIN(ts) AS first FROM report_events WHERE ip_hash IN (${marks(hashes)}) AND ts > ?`,
        ...hashes,
        now - HOUR,
      )
      .one();
    if (recent.n >= this.cfg.REPORT_MAX_PER_HOUR && recent.first !== null) {
      return {
        ok: false,
        status: 429,
        error: { error: "rate_limited", retryAfterMs: Math.max(1, recent.first + HOUR - now) },
      };
    }

    this.sql.exec("INSERT INTO reports (post_id, ip_hash) VALUES (?, ?)", input.id, hashes[0]);
    this.sql.exec("INSERT INTO report_events (ip_hash, ts) VALUES (?, ?)", hashes[0], now);
    await this.armAlarm();
    const count = this.sql
      .exec<{ report_count: number }>(
        "UPDATE posts SET report_count = report_count + 1 WHERE id = ? RETURNING report_count",
        input.id,
      )
      .one().report_count;
    return { ok: true, hidden: count >= this.cfg.REPORT_HIDE_THRESHOLD };
  }

  /** Milliseconds this person (today's or yesterday's hash) must wait, or 0. */
  rateLimitWait(ipHashes: string | string[], now: number): number {
    const hashes = Array.isArray(ipHashes) ? ipHashes : [ipHashes];
    const row = this.sql
      .exec<{ last: number | null; n: number; first: number | null }>(
        `SELECT MAX(ts) AS last, COUNT(*) AS n, MIN(ts) AS first
         FROM rate_events WHERE ip_hash IN (${marks(hashes)}) AND ts > ?`,
        ...hashes,
        now - HOUR,
      )
      .one();
    if (row.last !== null && now - row.last < this.cfg.RATE_MIN_INTERVAL_MS) {
      return this.cfg.RATE_MIN_INTERVAL_MS - (now - row.last);
    }
    if (row.n >= this.cfg.RATE_MAX_PER_HOUR && row.first !== null) {
      return Math.max(1, row.first + HOUR - now);
    }
    return 0;
  }

  // ---------- cleanup ----------

  /** The only code path that sets the alarm: earliest thing that needs deleting. */
  async armAlarm(force = false): Promise<number> {
    const now = this.now();
    const { next } = this.sql
      .exec<{ next: number | null }>(
        `SELECT MIN(t) AS next FROM (
           SELECT MIN(expires_at) AS t FROM posts
           UNION ALL SELECT MIN(ts) + ${HOUR} AS t FROM rate_events
           UNION ALL SELECT MIN(ts) + ${HOUR} AS t FROM report_events
         )`,
      )
      .one();
    const target = next === null ? now + IDLE_CHECK_MS : Math.max(next, now);
    const current = await this.ctx.storage.getAlarm();
    if (force || current === null || target < current) await this.ctx.storage.setAlarm(target);
    return target;
  }

  /** Hard-delete everything expired, then re-arm. */
  async alarm(): Promise<void> {
    this.cleanup();
    await this.armAlarm(true);
  }

  cleanup(): void {
    const now = this.now();
    this.sql.exec("DELETE FROM posts WHERE expires_at <= ?", now);
    this.sql.exec(
      "DELETE FROM posts WHERE parent_id IS NOT NULL AND parent_id NOT IN (SELECT id FROM posts)",
    );
    this.sql.exec("DELETE FROM reports WHERE post_id NOT IN (SELECT id FROM posts)");
    this.sql.exec("DELETE FROM rate_events WHERE ts <= ?", now - HOUR);
    this.sql.exec("DELETE FROM report_events WHERE ts <= ?", now - HOUR);
  }

  // ---------- internal HTTP (reachable only through the binding) ----------

  async fetch(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    try {
      if (request.method === "GET" && pathname === "/feed") return json(this.feed());
      if (request.method === "POST" && pathname === "/post") {
        const r = await this.createPost(await request.json());
        return r.ok ? json({ post: r.post }, 201) : json(r.error, r.status);
      }
      if (request.method === "POST" && pathname === "/report") {
        const r = await this.report(await request.json());
        return r.ok ? json({ hidden: r.hidden }) : json(r.error, r.status);
      }
      return json({ error: "not_found" } satisfies ApiError, 404);
    } catch {
      // Never log request bodies or hashes.
      return json({ error: "server_error" } satisfies ApiError, 500);
    }
  }
}

const HASH_RE = /^[0-9a-f]{64}$/;

/** Today's hash, plus yesterday's when given. Null if malformed. */
function identity(ipHash: unknown, prevIpHash: unknown): string[] | null {
  if (typeof ipHash !== "string" || !HASH_RE.test(ipHash)) return null;
  if (prevIpHash === undefined || prevIpHash === null) return [ipHash];
  if (typeof prevIpHash !== "string" || !HASH_RE.test(prevIpHash)) return null;
  return prevIpHash === ipHash ? [ipHash] : [ipHash, prevIpHash];
}

/** "?, ?" placeholders for a fixed, code-controlled list (values stay parameterized). */
const marks = (list: unknown[]) => list.map(() => "?").join(", ");

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
