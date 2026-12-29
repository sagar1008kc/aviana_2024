import { expect, test } from "@playwright/test";

test("Watch & Learn: pick a cartoon, play it with captions, answer the quick check", async ({ page }) => {
  await page.goto("/watch/");
  await expect(page.getByRole("heading", { level: 1, name: "Life skill cartoons" })).toBeVisible();
  const cards = page.getByRole("list").filter({ has: page.getByText("Balloon Breathing") }).getByRole("button");
  await expect(cards).toHaveCount(6);
  await page.getByRole("button", { name: /Balloon Breathing/ }).click();
  await expect(page).toHaveURL(/\/watch\/\?v=calm$/);

  const video = page.locator("video");
  await expect(video).toHaveAttribute("poster", "/watch/calm.jpg");
  await expect(video.locator("source")).toHaveAttribute("src", "/watch/calm.mp4");
  await expect(video.locator("track")).toHaveAttribute("src", "/watch/calm.vtt");
  // The video and its captions are really there and the video can be decoded.
  for (const f of ["/watch/calm.mp4", "/watch/calm.vtt", "/watch/calm.jpg"]) expect((await page.request.get(f)).ok(), f).toBe(true);
  const duration = await video.evaluate((v: HTMLVideoElement) => new Promise<number>((r) => (v.readyState >= 1 ? r(v.duration) : v.addEventListener("loadedmetadata", () => r(v.duration), { once: true }))));
  expect(duration).toBeGreaterThan(40);

  // Quick check: one wrong, then the rest right.
  await page.getByRole("button", { name: "No, never" }).click();
  await expect(page.getByText(/Good try\. All feelings are okay/)).toBeVisible();
  await page.getByRole("button", { name: "Deep into your tummy" }).click();
  await page.getByRole("button", { name: "Built a stronger tower with a friend" }).click();
  await expect(page.getByText("⭐ You got 2 of 3.")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "No, never" })).toBeEnabled();
  await expect(page.getByText("Try it today", { exact: false }).first()).toBeVisible();
});

test("Watch & Learn: a shared link opens that cartoon; the home page links to it", async ({ page }) => {
  await page.goto("/watch/?v=road");
  await expect(page.getByRole("heading", { level: 2, name: "Stop, Look, Listen" })).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: /Clean Hands, Happy Hands/ }).click();
  await expect(page).toHaveURL(/\/watch\/\?v=hands$/);
  await expect(page.getByRole("heading", { level: 2, name: "Clean Hands, Happy Hands" })).toBeVisible();
});
