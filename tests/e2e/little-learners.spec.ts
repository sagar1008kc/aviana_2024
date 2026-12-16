import { test, expect } from "@playwright/test";

test("More menu opens Little Learners, and its games load", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/");
  await page.getByRole("button", { name: /More/ }).filter({ visible: true }).click();
  await page.getByRole("link", { name: "Little Learners" }).click();

  await expect(page).toHaveURL(/\/little-learners\/$/);
  await expect(page).toHaveTitle(/Little Learners/);
  await expect(page.locator("#game canvas")).toBeVisible();
  await page.waitForFunction(() => {
    const g = (window as unknown as { __game?: { scene: { isActive(k: string): boolean } } }).__game;
    return !!g && g.scene.isActive("Hub");
  }, undefined, { timeout: 30_000 });
  expect(errors).toEqual([]);
});
