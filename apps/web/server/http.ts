/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import type { ApiError, ErrorCode } from "@echo/core";

export function json(data: unknown, status = 200, extra?: HeadersInit): Response {
  const headers = new Headers(extra);
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "no-store");
  return new Response(JSON.stringify(data), { status, headers });
}

export function fail(error: ErrorCode, status: number, retryAfterMs?: number): Response {
  const body: ApiError = retryAfterMs ? { error, retryAfterMs } : { error };
  const extra = retryAfterMs ? { "retry-after": String(Math.ceil(retryAfterMs / 1000)) } : undefined;
  return json(body, status, extra);
}

const MAX_JSON_BYTES = 8 * 1024;

/** Read a small JSON body. Returns null if it is not JSON or too big. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) return null;
  const len = Number(request.headers.get("content-length") ?? "0");
  if (len > MAX_JSON_BYTES) return null;
  const text = await request.text();
  if (text.length > MAX_JSON_BYTES) return null;
  try {
    const data: unknown = JSON.parse(text);
    return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Cloudflare sets this header at the edge; locally we fall back to loopback. */
export function clientIp(request: Request): string {
  return request.headers.get("cf-connecting-ip") ?? "127.0.0.1";
}
