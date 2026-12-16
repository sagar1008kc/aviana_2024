import { test, expect } from "@playwright/test";

test("Little Learners: next to the logo on phones, just before More on desktop; opens its games", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/");
  const link = page.getByRole("link", { name: "Little Learners" }).filter({ visible: true });
  await expect(link).toHaveCount(1);
  if (info.project.name === "mobile") {
    // In the header, on one line, level with the logo.
    const logo = await page.getByRole("link", { name: "Avianaa home" }).boundingBox();
    const box = await link.boundingBox();
    expect(box!.height).toBeLessThanOrEqual(48);
    expect(Math.abs((box!.y + box!.height / 2) - (logo!.y + logo!.height / 2))).toBeLessThan(4);
  } else {
    // The last link in the top bar; the More button follows it.
    await expect(page.getByRole("navigation", { name: "Main" }).filter({ visible: true }).getByRole("link").last()).toHaveText(/Little Learners/);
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
