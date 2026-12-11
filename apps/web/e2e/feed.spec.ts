/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { TEST_NAME, expect, post, postCard, test, uniq } from "./helpers";

test.describe("posting", () => {
  test("post, see your name and countdown, open the thread, reply, reply to the reply, report", async ({ page, ip: _ }) => {
    await page.goto("/");
    const text = uniq("Rough day but I made it");
    await post(page, text);

    const card = postCard(page, text);
    await expect(card.getByText(TEST_NAME)).toBeVisible();
    await expect(card.getByText(/fades in/)).toBeVisible();

    // Replies live on the thread page, not in the feed.
    await card.getByRole("link", { name: "Reply" }).click();
    await expect(page).toHaveURL(/\/p\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { name: "Thread" })).toBeVisible();
    await expect(page.getByText(text)).toBeVisible();
    await expect(page.getByText("No replies yet. Say something kind.")).toBeVisible();

    await page.waitForTimeout(6_100); // test rate limit (6s)
    const reply = uniq("You've got this");
    await page.getByRole("textbox", { name: `Reply to ${TEST_NAME}` }).fill(reply);
    await page.getByRole("button", { name: "Reply", exact: true }).last().click();
    const replyItem = page.getByRole("listitem").filter({ hasText: reply }).first();
    await expect(replyItem).toBeVisible();

    // Reply to the reply: it nests under it.
    await page.waitForTimeout(6_100);
    await replyItem.getByRole("button", { name: "Reply", exact: true }).first().click();
    const nested = uniq("Thanks, that helps");
    await replyItem.getByRole("textbox").fill(nested);
    await replyItem.getByRole("button", { name: "Reply", exact: true }).last().click();
    await expect(replyItem.getByRole("listitem").filter({ hasText: nested })).toBeVisible();

    // Survives a reload (it really came from the server), still nested.
    await page.reload();
    await expect(page.getByRole("listitem").filter({ hasText: reply }).getByText(nested)).toBeVisible();

    // Back to the feed: the reply count updated.
    await page.getByRole("button", { name: "Back to the feed" }).click();
    await expect(postCard(page, text).getByRole("link", { name: /2 replies/ })).toBeVisible();

    // Report: one tap to confirm, then it's hidden.
    await postCard(page, text).getByRole("button", { name: "Report this post" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("Report this post?");
    await dialog.getByRole("button", { name: "Report" }).click();
    await expect(page.getByText("Thanks for letting us know. We hid it for now.")).toBeVisible();
    await expect(postCard(page, text)).toHaveCount(0);
  });

  test("a thread link to a faded or unknown post says so kindly", async ({ page }) => {
    await page.goto(`/p/${crypto.randomUUID()}`);
    await expect(page.getByText("This post has faded")).toBeVisible();
    await page.getByRole("link", { name: "Back to the feed" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("shows a kind rate limit message after rapid posting", async ({ page, ip: _ }) => {
    await page.goto("/");
    await post(page, uniq("First"));
    const box = page.getByRole("textbox", { name: "Write a post" });
    await box.fill(uniq("Second, too soon"));
    await page.getByRole("button", { name: "Post", exact: true }).click();
    await expect(page.getByText(/Slow down a little\. Try again in \d+s\./)).toBeVisible();
  });

  test("posts disappear after they expire (20s test lifetime)", async ({ page, ip: _ }) => {
    await page.goto("/");
    const text = uniq("This will fade");
    await post(page, text);
    const card = postCard(page, text);
    // Dims in the last quarter of its life, then dissolves and leaves.
    await expect(card).toHaveAttribute("data-fading", "true", { timeout: 20_000 });
    await expect(postCard(page, text)).toHaveCount(0, { timeout: 25_000 });
    // And the server no longer returns it.
    const feed = await (await page.request.get("/api/feed")).json();
    expect(JSON.stringify(feed)).not.toContain(text);
  });

  test("rejects posts that fail the server's checks", async ({ page, ip: _ }) => {
    const res = await page.request.post("/api/posts", {
      data: { body: "   ", turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" },
    });
    expect(res.status()).toBe(400);
    expect(await res.json()).toEqual({ error: "empty" });
    const noToken = await page.request.post("/api/posts", { data: { body: "hello" } });
    expect(noToken.status()).toBe(403);
  });
});
