/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { checkBody, hashIpPair, isPostId, isValidName } from "@echo/core";
import { serverEnv, type ServerEnv } from "./env";
import { feedStub, relay } from "./feed";
import { clientIp, fail, readJson } from "./http";
import { verifyTurnstile } from "./turnstile";

type Ctx = { request: Request; env: Env };

export async function getThread({ env }: Ctx, id: unknown): Promise<Response> {
  if (!isPostId(id)) return fail("not_found", 404);
  const url = `https://feed/thread?id=${encodeURIComponent(id)}`;
  // Reads are safe to repeat, so retry once on a transient Durable Object error.
  try {
    return relay(await feedStub(env).fetch(url));
  } catch {
    return relay(await feedStub(env).fetch(url));
  }
}

export async function getFeed({ env }: Ctx): Promise<Response> {
  // Reads are safe to repeat, so retry once on a transient Durable Object error.
  try {
    return relay(await feedStub(env).fetch("https://feed/feed"));
  } catch {
    return relay(await feedStub(env).fetch("https://feed/feed"));
  }
}

export async function createPost({ request, env }: Ctx, fetcher: typeof fetch = fetch): Promise<Response> {
  const cfg = serverEnv(env);
  const data = await readJson(request);
  if (!data) return fail("bad_request", 400);

  const check = checkBody(data.body, cfg.MAX_POST_LENGTH);
  if (!check.ok) return fail(check.reason, 400);
  if (data.parentId !== undefined && data.parentId !== null && !isPostId(data.parentId)) {
    return fail("bad_request", 400);
  }
  if (data.author !== undefined && data.author !== null && !isValidName(data.author)) {
    return fail("bad_request", 400);
  }
  if (!(await isHuman(data.turnstileToken, cfg, fetcher))) return fail("human_check_failed", 403);

  const { current: ipHash, previous: prevIpHash } = await hashIpPair(clientIp(request), cfg.IP_HASH_SALT, Date.now());
  const res = await feedStub(env).fetch("https://feed/post", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ body: check.body, parentId: data.parentId ?? null, author: data.author ?? null, ipHash, prevIpHash }),
  });
  return relay(res);
}

export async function report({ request, env }: Ctx, fetcher: typeof fetch = fetch): Promise<Response> {
  const cfg = serverEnv(env);
  const data = await readJson(request);
  if (!data || !isPostId(data.id)) return fail("bad_request", 400);
  // Reports hide posts for everyone, so they need the same human check as posting.
  if (!(await isHuman(data.turnstileToken, cfg, fetcher))) return fail("human_check_failed", 403);
  const { current: ipHash, previous: prevIpHash } = await hashIpPair(clientIp(request), cfg.IP_HASH_SALT, Date.now());
  const res = await feedStub(env).fetch("https://feed/report", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: data.id, ipHash, prevIpHash }),
  });
  return relay(res);
}

/** Turnstile check, skipped only by the local test bypass (refused in production by the env schema). */
async function isHuman(token: unknown, cfg: ServerEnv, fetcher: typeof fetch): Promise<boolean> {
  if (cfg.ENVIRONMENT !== "production" && cfg.TURNSTILE_TEST_BYPASS === "true") return true;
  return verifyTurnstile(token, cfg.TURNSTILE_SECRET_KEY, fetcher);
}

/**
 * Never leak details to the client. Outside production, log only the error
 * message (never the request, the post text, or any IP) to help debugging.
 */
export async function safely(fn: () => Promise<Response>, bindings?: { ENVIRONMENT?: string }): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (bindings?.ENVIRONMENT && bindings.ENVIRONMENT !== "production") {
      console.error("echo api error:", e instanceof Error ? e.message : "unknown");
    }
    return fail("server_error", 500);
  }
}
