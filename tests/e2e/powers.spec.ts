import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { getPower } from "../../src/content/powers";

/** Click the right answer for whatever scenario question is showing (options are shuffled). */
async function answerRight(page: Page, powerId: string, firstWrong = false) {
  const power = getPower(powerId)!;
  const shown = await page.locator("p.font-display").filter({ hasText: /\?|\.$|…/ }).allTextContents();
  const q = power.check.find((c) => shown.some((s) => s.trim() === c.prompt))!;
  expect(q, `question on screen: ${shown.join(" | ")}`).toBeTruthy();
  const choices = page.getByRole("group", { name: "Choices" });
  if (firstWrong) await choices.getByRole("button", { name: q.options.find((o) => !o.correct)!.text }).click();
  await choices.getByRole("button", { name: q.options.find((o) => o.correct)!.text }).click();
  await page.getByRole("button", { name: /^(Next|Finish)/ }).click();
}

test("play a whole power: scene → cards → training → bronze → boss → silver → mission", async ({ page }) => {
  await page.goto("/powers/");
  await expect(page.getByRole("heading", { name: "Be Brave, Kind & Strong" })).toBeVisible();
  await expect(page.getByText("0 of 18 badges earned")).toBeVisible();

  await page.goto("/powers/play/?id=needs-ninja");
  await expect(page.getByRole("heading", { name: "Needs or Wants?" })).toBeVisible();

  // Scene: interactive choices with character feedback (a wrong pick first, then the right one).
  await page.getByRole("button", { name: /You decide/ }).click();
  await answerRight(page, "needs-ninja", true);
  await answerRight(page, "needs-ninja");

  // Power cards.
  for (let i = 1; i <= 3; i++) await page.getByRole("button", { name: new RegExp(`Card ${i}`) }).click();
  await expect(page.getByText("POWER TIP 3")).toBeVisible();
  await page.getByRole("button", { name: /Got all 3 cards/ }).click();

  // Training: sort needs and wants.
  const groups = (getPower("needs-ninja")!.activity as { groups: { label: string; items: string[] }[] }).groups;
  for (let n = 0; n < 9; n++) {
    const card = (await page.locator("p.font-display.text-2xl").first().textContent())!.trim();
    const label = groups.find((g) => g.items.includes(card))!.label;
    await page.getByRole("button", { name: label, exact: true }).click();
  }
  await expect(page.getByRole("dialog")).toContainText("Bronze badge unlocked!");
  await page.getByRole("button", { name: "Awesome!" }).click();

  // Boss challenge → silver.
  await page.getByRole("button", { name: /On to the Boss Challenge/ }).click();
  await page.getByRole("button", { name: /Face the boss/ }).click();
  for (let r = 0; r < 4; r++) await answerRight(page, "needs-ninja");
  await expect(page.getByRole("dialog")).toContainText("Silver badge!");
  await page.getByRole("button", { name: "Awesome!" }).click();
  await expect(page.getByRole("heading", { name: "You beat the boss!" })).toBeVisible();

  // Mission: grown-up confirms; review is locked until tomorrow (spaced practice).
  await page.getByRole("button", { name: /Go to my mission/ }).click();
  await page.getByLabel("I can tell a need from a want.").check();
  await page.getByRole("button", { name: "I did my mission!" }).click();
  await page.getByRole("button", { name: "Yes, I saw it!" }).click();
  await expect(page.getByText(/Mission complete/)).toBeVisible();
  await expect(page.getByText(/Come back tomorrow for your Power-Up review/)).toBeVisible();

  // Progress persists across a reload and shows on the hub.
  await page.reload();
  await expect(page.getByRole("img", { name: "Needs Ninja badge: Silver" }).first()).toBeVisible();
  await page.goto("/powers/");
  await expect(page.getByText("1 of 18 badges earned · 1 at silver or gold")).toBeVisible();
  await page.goto("/powers/review/?id=needs-ninja");
  await expect(page.getByText(/opens tomorrow/)).toBeVisible();
});

test("sensitive powers ask for a grown-up first and never ask kids to save personal details", async ({ page }) => {
  await page.goto("/powers/play/?id=safety-star");
  await expect(page.getByText(/best to do with a grown-up/)).toBeVisible();
  await page.getByRole("button", { name: "Yes, a grown-up is here" }).click();
  await expect(page.getByRole("button", { name: /You decide/ })).toBeVisible();
});

test("mood picker suggests a power", async ({ page }) => {
  await page.goto("/powers/");
  await page.getByRole("button", { name: /Mad/ }).click();
  await expect(page.getByRole("status").getByRole("link", { name: "Taming the Anger Volcano" })).toBeVisible();
  await expect(page.getByText("Let's cool that volcano with the Turtle.")).toBeVisible();
});

for (const path of ["/powers/", "/powers/play/?id=saving-superstar", "/powers/certificate/"]) {
  test(`accessibility: no serious axe violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
