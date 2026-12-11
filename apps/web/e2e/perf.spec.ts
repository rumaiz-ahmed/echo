/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { expect, test } from "./helpers";

const makePosts = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const id = crypto.randomUUID();
    return {
    id,
    parentId: null,
    rootId: id,
    depth: 0,
    author: "calm_otter_42",
    body: `Burst post ${i + 1}: a normal length sentence about someone's day, to fill the row.`,
    createdAt: Date.now() - i * 1000,
    expiresAt: Date.now() + 4 * 3600_000,
    replyCount: 0,
    };
  });

test("a burst of 30 new posts causes no long tasks over 50ms", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "measured once, on desktop");
  let posts: unknown[] = makePosts(3);
  await page.route("**/api/feed", (route) => route.fulfill({ json: { posts, now: Date.now() } }));
  await page.goto("/");
  await expect(page.getByText("Burst post 1:")).toBeVisible();

  await page.evaluate(() => {
    (window as unknown as { __long: number[] }).__long = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) (window as unknown as { __long: number[] }).__long.push(e.duration);
    }).observe({ type: "longtask", buffered: false });
  });

  posts = [...makePosts(30), ...(posts as object[])];
  // Trigger an immediate refresh (the same path polling uses).
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  // The feed shows 30 posts, then a "Show more" button (keeps long feeds light).
  await expect(page.getByRole("article", { name: /^Post by / })).toHaveCount(30);
  await expect(page.getByRole("button", { name: "Show more posts" })).toBeVisible();
  await page.waitForTimeout(1_000); // let enter animations and the FLIP glide finish

  const long = await page.evaluate(() => (window as unknown as { __long: number[] }).__long);
  expect(long.filter((d) => d > 50), `long tasks: ${JSON.stringify(long)}`).toEqual([]);
});
