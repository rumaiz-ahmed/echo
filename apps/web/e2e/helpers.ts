/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { test as base, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

let ipCounter = 0;

/**
 * Each test posts from its own fake IP, so rate limits don't leak between
 * tests. Locally, wrangler passes this header through; in production
 * Cloudflare sets it and clients can't fake it.
 */
export const TEST_NAME = "calm_otter_42";

export const test = base.extend<{ ip: string; axe: () => AxeBuilder; named: boolean }>({
  // Most tests start as a returning visitor who already has a name.
  // Use test.use({ named: false }) to see the welcome screen.
  named: [true, { option: true }],
  page: async ({ page, named }, use) => {
    if (named) await page.addInitScript((n) => window.localStorage.setItem("echo:name", n), TEST_NAME);
    await use(page);
  },
  ip: async ({ page }, use) => {
    const ip = `198.51.100.${(++ipCounter % 250) + 1}-${Date.now() % 100000}`;
    await page.route("**/api/**", (route) =>
      route.continue({ headers: { ...route.request().headers(), "cf-connecting-ip": ip } }),
    );
    await use(ip);
  },
  axe: async ({ page }, use) => {
    await use(() => new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]));
  },
});
export { expect };

export const uniq = (label: string) => `${label} ${Math.random().toString(36).slice(2, 8)}`;

export async function post(page: Page, text: string) {
  const box = page.getByRole("textbox", { name: "Write a post" });
  await box.fill(text);
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(postCard(page, text)).toBeVisible();
}

/** The post in the feed (not the text still sitting in the text box). */
export const postCard = (page: Page, text: string) =>
  page.getByRole("article", { name: /^Post by / }).filter({ hasText: text });

/** Serve a fake feed, for states that are hard to create for real. */
export async function fakeFeed(page: Page, posts: unknown[]) {
  await page.route("**/api/feed", (route) =>
    route.fulfill({ json: { posts, now: Date.now() }, headers: { "cache-control": "no-store" } }),
  );
}
