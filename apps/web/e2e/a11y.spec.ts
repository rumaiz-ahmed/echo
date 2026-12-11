/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { expect, post, postCard, test, uniq } from "./helpers";

test("keyboard only: focus starts in the box, Ctrl/Cmd+Enter posts, Tab reaches reply", async ({ page, ip: _ }) => {
  await page.goto("/");
  const box = page.getByRole("textbox", { name: "Write a post" });
  await expect(box).toBeFocused();
  const text = uniq("Typed with keys only");
  await page.keyboard.type(text);
  await page.keyboard.press(process.platform === "darwin" ? "Meta+Enter" : "Control+Enter");
  const card = postCard(page, text);
  await expect(card).toBeVisible();
  await expect(box).toHaveValue("");
  await expect(box).toBeFocused(); // focus stays in the box after posting
  const replyBtn = card.getByRole("link", { name: "Reply" });
  for (let i = 0; i < 12 && !(await replyBtn.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(replyBtn).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Thread" })).toBeVisible();
});

test("open source button: real link, new tab, keyboard reachable", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: /Echo is open source/ });
  await expect(link).toHaveAttribute("href", /^https:\/\/github\.com\/[^/]+\/[^/]+/);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  const box = await link.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await page.keyboard.press("Shift+Tab"); // from the focused text box, back up the page
  for (let i = 0; i < 4 && !(await link.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Shift+Tab");
  }
  await expect(link).toBeFocused();
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("new posts fade instead of sliding", async ({ page, ip: _ }) => {
    await page.goto("/");
    const text = uniq("Calm please");
    await post(page, text);
    const article = postCard(page, text);
    const name = await article.evaluate((el) => getComputedStyle(el).animationName);
    expect(["fade-only", "none"]).toContain(name);
  });
});

test("no accessibility violations on the main page", async ({ page, axe, ip: _ }) => {
  await page.goto("/");
  await post(page, uniq("Checking accessibility"));
  await page.waitForTimeout(600); // let the enter animation finish
  const results = await axe().analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
});

test("no accessibility violations on a thread page", async ({ page, axe, ip: _ }) => {
  await page.goto("/");
  const text = uniq("Thread a11y");
  await post(page, text);
  await postCard(page, text).getByRole("link", { name: "Reply" }).click();
  await expect(page.getByRole("heading", { name: "Thread" })).toBeVisible();
  await page.waitForTimeout(600);
  const results = await axe().analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
});

test.describe("welcome screen", () => {
  test.use({ named: false });
  test("has no accessibility violations", async ({ page, axe }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Welcome to Echo" })).toBeVisible();
    await page.waitForTimeout(600);
    const results = await axe().analyze();
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });
});

test("no accessibility violations on /privacy", async ({ page, axe }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy and rules" })).toBeVisible();
  const results = await axe().analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
});

test("tap targets are at least 44px on posts", async ({ page, ip: _ }) => {
  await page.goto("/");
  const text = uniq("Big targets");
  await post(page, text);
  const card = postCard(page, text);
  for (const b of [await card.getByRole("link", { name: "Reply" }).boundingBox(), await card.getByRole("button", { name: "Report this post" }).boundingBox()]) {
    expect(b!.height).toBeGreaterThanOrEqual(44);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
