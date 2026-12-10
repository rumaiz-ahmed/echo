/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { expect, post, postCard, test, uniq } from "./helpers";

test.describe("posting", () => {
  test("post, see countdown, reply inline, report and confirm it hides", async ({ page, ip: _ }) => {
    await page.goto("/");
    const text = uniq("Rough day but I made it");
    await post(page, text);

    const card = page.getByRole("article", { name: "Post" }).filter({ hasText: text });
    await expect(card.getByText(/fades in/)).toBeVisible();
    await expect(page.getByText("Posted")).toBeVisible();

    // Reply inline (wait out the 2s test rate limit first).
    await page.waitForTimeout(2_100);
    await card.getByRole("button", { name: "Reply" }).click();
    const replyBox = card.getByRole("textbox", { name: "Write a reply" });
    await expect(replyBox).toBeFocused();
    const reply = uniq("You've got this");
    await replyBox.fill(reply);
    await card.getByRole("button", { name: "Reply", exact: true }).last().click();
    await expect(card.getByText(reply)).toBeVisible();
    await expect(page).toHaveURL(/\/$/); // still the same page

    // Report: one tap to confirm, then it's hidden.
    await card.getByRole("button", { name: "Report this post" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("Report this post?");
    await dialog.getByRole("button", { name: "Report" }).click();
    await expect(page.getByText("Thanks for letting us know. We hid it for now.")).toBeVisible();
    await expect(postCard(page, text)).toHaveCount(0);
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
    const card = page.getByRole("article", { name: "Post" }).filter({ hasText: text });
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
