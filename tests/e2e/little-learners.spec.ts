import { test, expect } from "@playwright/test";

test("Little Learners sits just before More in the navigation and opens its games", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" }).filter({ visible: true });
  // The last link in the bar is Little Learners; the More button follows it.
  await expect(nav.getByRole("link").last()).toHaveText(/Little Learners/);
  await expect(page.getByRole("link", { name: "Little Learners" }).filter({ visible: true })).toHaveCount(1);
  await nav.getByRole("link", { name: "Little Learners" }).click();

  await expect(page).toHaveURL(/\/little-learners\/$/);
  await expect(page).toHaveTitle(/Little Learners/);
  await expect(page.locator("#game canvas")).toBeVisible();
  await page.waitForFunction(() => {
    const g = (window as unknown as { __game?: { scene: { isActive(k: string): boolean } } }).__game;
    return !!g && g.scene.isActive("Hub");
  }, undefined, { timeout: 30_000 });
  expect(errors).toEqual([]);
});
