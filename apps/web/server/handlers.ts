/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { checkBody, hashIp, isPostId } from "@echo/core";
import { serverEnv } from "./env";
import { feedStub, relay } from "./feed";
import { clientIp, fail, readJson } from "./http";
import { verifyTurnstile } from "./turnstile";

type Ctx = { request: Request; env: Env };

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
  const human =
    (cfg.ENVIRONMENT !== "production" && cfg.TURNSTILE_TEST_BYPASS === "true") ||
    (await verifyTurnstile(data.turnstileToken, cfg.TURNSTILE_SECRET_KEY, fetcher));
  if (!human) {
    return fail("human_check_failed", 403);
  }

  const ipHash = await hashIp(clientIp(request), cfg.IP_HASH_SALT, Date.now());
  const res = await feedStub(env).fetch("https://feed/post", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ body: check.body, parentId: data.parentId ?? null, ipHash }),
  });
  return relay(res);
}

export async function report({ request, env }: Ctx): Promise<Response> {
  const cfg = serverEnv(env);
  const data = await readJson(request);
  if (!data || !isPostId(data.id)) return fail("bad_request", 400);
  const ipHash = await hashIp(clientIp(request), cfg.IP_HASH_SALT, Date.now());
  const res = await feedStub(env).fetch("https://feed/report", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: data.id, ipHash }),
  });
  return relay(res);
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
