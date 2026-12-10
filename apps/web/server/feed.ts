/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** The single global feed object. */
export function feedStub(env: Env): DurableObjectStub {
  return env.FEED.get(env.FEED.idFromName("global"));
}

/** Pass a Durable Object response through, with no-store caching. */
export async function relay(res: Response): Promise<Response> {
  return new Response(res.body, {
    status: res.status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
