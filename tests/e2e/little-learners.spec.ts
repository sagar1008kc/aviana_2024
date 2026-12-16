import { test, expect } from "@playwright/test";

test("Little Learners button in the header (phone) or first in the top nav (desktop) opens its games", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/");
  const link = page.getByRole("banner").getByRole("link", { name: "Little Learners" }).filter({ visible: true });
  await expect(link).toHaveCount(1);
  if (info.project.name === "desktop") {
    // It leads the top navigation.
    await expect(page.getByRole("navigation", { name: "Main" }).filter({ visible: true }).getByRole("link").first()).toHaveText(/Little Learners/);
  }
  await link.click();

  await expect(page).toHaveURL(/\/little-learners\/$/);
  await expect(page).toHaveTitle(/Little Learners/);
  await expect(page.locator("#game canvas")).toBeVisible();
  await page.waitForFunction(() => {
    const g = (window as unknown as { __game?: { scene: { isActive(k: string): boolean } } }).__game;
    return !!g && g.scene.isActive("Hub");
  }, undefined, { timeout: 30_000 });
  expect(errors).toEqual([]);
});
