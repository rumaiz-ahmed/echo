/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { describe, expect, it, vi } from "vitest";
import { createPost, getThread, report, safely } from "../server/handlers";
import { verifyTurnstile } from "../server/turnstile";

function fakeEnv() {
  const calls: { path: string; body: unknown }[] = [];
  const stub = {
    fetch: vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ path: new URL(url).pathname, body: init?.body ? JSON.parse(String(init.body)) : null });
      return new Response(JSON.stringify({ ok: true }), { status: 201 });
    }),
  };
  const env = {
    ENVIRONMENT: "test",
    TURNSTILE_SECRET_KEY: "secret",
    IP_HASH_SALT: "s".repeat(32),
    MAX_POST_LENGTH: "280",
    FEED: { idFromName: () => "id", get: () => stub },
  } as unknown as Env;
  return { env, calls };
}

const passTurnstile = (async () => new Response(JSON.stringify({ success: true }))) as unknown as typeof fetch;
const failTurnstile = (async () => new Response(JSON.stringify({ success: false }))) as unknown as typeof fetch;

function req(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://echo.test/api/posts", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.9", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/posts", () => {
  it("validates, checks Turnstile, hashes the IP and forwards clean text", async () => {
    const { env, calls } = fakeEnv();
    const res = await createPost({ request: req({ body: "  hi\u0000 there ", turnstileToken: "t" }), env }, passTurnstile);
    expect(res.status).toBe(201);
    expect(calls).toHaveLength(1);
    const sent = calls[0]!.body as { body: string; ipHash: string };
    expect(sent.body).toBe("hi there");
    expect(sent.ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(sent)).not.toContain("203.0.113.9");
  });

  it("rejects empty and too-long posts before calling Turnstile", async () => {
    const { env, calls } = fakeEnv();
    const ts = vi.fn(passTurnstile);
    const a = await createPost({ request: req({ body: "   ", turnstileToken: "t" }), env }, ts);
    const b = await createPost({ request: req({ body: "a".repeat(281), turnstileToken: "t" }), env }, ts);
    expect([a.status, b.status]).toEqual([400, 400]);
    expect(await a.json()).toEqual({ error: "empty" });
    expect(ts).not.toHaveBeenCalled();
    expect(calls).toHaveLength(0);
  });

  it("rejects a failed human check", async () => {
    const { env, calls } = fakeEnv();
    const res = await createPost({ request: req({ body: "hello", turnstileToken: "bad" }), env }, failTurnstile);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "human_check_failed" });
    expect(calls).toHaveLength(0);
  });

  it("rejects non-JSON, oversized and malformed bodies", async () => {
    const { env } = fakeEnv();
    const notJson = new Request("https://echo.test/api/posts", { method: "POST", body: "body=hi" });
    expect((await createPost({ request: notJson, env }, passTurnstile)).status).toBe(400);
    expect((await createPost({ request: req("{oops"), env }, passTurnstile)).status).toBe(400);
    expect((await createPost({ request: req({ body: "x".repeat(9000) }), env }, passTurnstile)).status).toBe(400);
    expect((await createPost({ request: req({ body: "hi", parentId: "nope", turnstileToken: "t" }), env }, passTurnstile)).status).toBe(400);
  });
});

describe("names and threads", () => {
  it("passes a valid random name through and refuses made-up ones", async () => {
    const { env, calls } = fakeEnv();
    const ok = await createPost({ request: req({ body: "hi", author: "calm_otter_42", turnstileToken: "t" }), env }, passTurnstile);
    expect(ok.status).toBe(201);
    expect((calls[0]!.body as { author: string }).author).toBe("calm_otter_42");
    const bad = await createPost({ request: req({ body: "hi", author: "admin", turnstileToken: "t" }), env }, passTurnstile);
    expect(bad.status).toBe(400);
    expect(calls).toHaveLength(1);
  });
  it("asks the feed for a thread by a valid id only", async () => {
    const { env, calls } = fakeEnv();
    const id = crypto.randomUUID();
    await getThread({ request: new Request("https://echo.test/"), env }, id);
    expect(calls[0]!.path).toBe("/thread");
    const res = await getThread({ request: new Request("https://echo.test/"), env }, "../../feed");
    expect(res.status).toBe(404);
    expect(calls).toHaveLength(1);
  });
});

describe("POST /api/report", () => {
  it("needs a human check, then forwards today's and yesterday's hash", async () => {
    const { env, calls } = fakeEnv();
    const id = crypto.randomUUID();
    const res = await report({ request: req({ id, turnstileToken: "t" }), env }, passTurnstile);
    expect(res.status).toBe(201);
    expect(calls[0]!.path).toBe("/report");
    const sent = calls[0]!.body as { id: string; ipHash: string; prevIpHash: string };
    expect(sent.id).toBe(id);
    expect(sent.ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(sent.prevIpHash).toMatch(/^[0-9a-f]{64}$/);
    expect(sent.prevIpHash).not.toBe(sent.ipHash);
  });
  it("refuses a report without a valid Turnstile token", async () => {
    const { env, calls } = fakeEnv();
    const res = await report({ request: req({ id: crypto.randomUUID() }), env }, failTurnstile);
    expect(res.status).toBe(403);
    expect(calls).toHaveLength(0);
  });
  it("rejects a bad id", async () => {
    const { env } = fakeEnv();
    expect((await report({ request: req({ id: "1 OR 1=1" }), env }, passTurnstile)).status).toBe(400);
  });
  it("treats addresses in one IPv6 /64 as the same reporter", async () => {
    const { env, calls } = fakeEnv();
    const id = crypto.randomUUID();
    await report({ request: req({ id, turnstileToken: "t" }, { "cf-connecting-ip": "2001:db8:1:2::1" }), env }, passTurnstile);
    await report({ request: req({ id, turnstileToken: "t" }, { "cf-connecting-ip": "2001:db8:1:2::abcd" }), env }, passTurnstile);
    expect((calls[0]!.body as { ipHash: string }).ipHash).toBe((calls[1]!.body as { ipHash: string }).ipHash);
  });
});

describe("body size limit", () => {
  it("stops reading a chunked body past 8 KB without buffering it all", async () => {
    const { env, calls } = fakeEnv();
    let pulled = 0;
    const big = new ReadableStream<Uint8Array>({
      pull(c) {
        pulled++;
        if (pulled > 1000) return c.close();
        c.enqueue(new TextEncoder().encode("x".repeat(1024)));
      },
    });
    const request = new Request("https://echo.test/api/posts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: big,
      // @ts-expect-error Node needs this for a streamed request body
      duplex: "half",
    });
    const res = await createPost({ request, env }, passTurnstile);
    expect(res.status).toBe(400);
    expect(pulled).toBeLessThan(20); // stopped early, did not read ~1 MB
    expect(calls).toHaveLength(0);
  });
});

describe("errors", () => {
  it("never leaks details", async () => {
    const res = await safely(async () => {
      throw new Error("secret stack");
    });
    expect(res.status).toBe(500);
    expect(await res.text()).toBe(JSON.stringify({ error: "server_error" }));
  });
  it("treats a Turnstile network failure as a failed check", async () => {
    const boom = (async () => {
      throw new Error("down");
    }) as unknown as typeof fetch;
    expect(await verifyTurnstile("t", "s", boom)).toBe(false);
    expect(await verifyTurnstile("", "s", passTurnstile)).toBe(false);
  });
});

describe("security headers", () => {
  it("adds strict headers to API responses", async () => {
    const { withSecurityHeaders } = await import("../server/headers");
    const res = withSecurityHeaders(new Response("{}", { headers: { "content-type": "application/json" } }));
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(res.headers.get("content-type")).toBe("application/json");
  });
});
