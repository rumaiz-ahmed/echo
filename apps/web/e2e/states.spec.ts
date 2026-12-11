/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { expect, fakeFeed, test } from "./helpers";

test("empty feed shows seed prompts that fill the prompt", async ({ page }) => {
  await fakeFeed(page, []);
  await page.goto("/");
  await expect(page.getByText("Nothing here yet")).toBeVisible();
  await page.getByRole("button", { name: "What's one small win from today?" }).click();
  const box = page.getByRole("textbox", { name: "Write a post" });
  await expect(box).toBeFocused();
  await expect(box).toHaveAttribute("placeholder", "What's one small win from today?");
});

test("offline shows a friendly toast, not raw errors", async ({ page, context }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle"); // page fully loaded, as a real visitor would be
  await context.setOffline(true);
  await expect(page.getByText("No internet connection").first()).toBeVisible();
  await expect(page.getByText("Something went wrong!")).toHaveCount(0);
  await context.setOffline(false);
});

test("going offline right after load never crashes the page", async ({ page, context }, info) => {
  // Diagnostics: record what the browser reports, attached to the test result.
  await page.addInitScript(() => {
    const w = window as unknown as { __net: string[] };
    w.__net = [];
    window.addEventListener("offline", () => w.__net.push(`offline-event onLine=${navigator.onLine}`));
    window.addEventListener("online", () => w.__net.push("online-event"));
  });
  const logs: string[] = [];
  page.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`));
  await page.goto("/");
  await context.setOffline(true); // before the toast code has been fetched
  try {
    await expect(page.getByText("No internet connection").first()).toBeVisible();
  } finally {
    const net = await page.evaluate(() => ({
      onLine: navigator.onLine,
      events: (window as unknown as { __net: string[] }).__net,
      status: Array.from(document.querySelectorAll('[role="status"]')).map((e) => e.textContent),
    }));
    await info.attach("network-diagnostics", { body: JSON.stringify({ net, logs }, null, 2), contentType: "application/json" });
    console.log("NETDIAG", JSON.stringify({ net, logs }));
  }
  await expect(page.getByRole("textbox", { name: "Write a post" })).toBeEditable();
  await context.setOffline(false);
});

test("server errors show a friendly toast and keep the page usable", async ({ page }) => {
  await page.route("**/api/feed", (route) => route.fulfill({ status: 500, json: { error: "server_error" } }));
  await page.goto("/");
  await expect(page.getByText("Couldn't refresh feed. Trying again…")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Write a post" })).toBeEditable();
  await expect(page.locator("body")).not.toContainText("server_error");
});

test("footer has the crisis line and privacy link", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Posts vanish after 4 hours. No accounts, no tracking.")).toBeVisible();
  await expect(page.getByRole("link", { name: "988" })).toHaveAttribute("href", "tel:988");
  await page.getByRole("link", { name: "privacy promise" }).click();
  await expect(page.getByRole("heading", { name: "Privacy and rules" })).toBeVisible();
});

test.describe("first visit", () => {
  test.use({ named: false });
  test("welcome screen gives a random name, shuffle changes it, start keeps it", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Welcome to Echo" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Write a post" })).toHaveCount(0);
    const nameBox = page.locator("output");
    const first = await nameBox.textContent();
    expect(first).toMatch(/^[a-z]+_[a-z]+_[1-9][0-9]$/);
    await page.getByRole("button", { name: "Shuffle" }).click();
    await expect(nameBox).not.toHaveText(first!);
    const chosen = (await nameBox.textContent())!;
    await page.getByRole("button", { name: "Start" }).click();
    const box = page.getByRole("textbox", { name: "Write a post" });
    await expect(box).toBeVisible();
    await expect(page.getByText(chosen, { exact: true })).toBeVisible();
    // Remembered next time.
    await page.reload();
    await expect(page.getByRole("heading", { name: "Welcome to Echo" })).toHaveCount(0);
    await expect(page.getByText(chosen, { exact: true })).toBeVisible();
    // Change gives a new name.
    await page.getByRole("button", { name: "Change to a new random name" }).click();
    await expect(page.getByText(chosen, { exact: true })).toHaveCount(0);
  });
});
