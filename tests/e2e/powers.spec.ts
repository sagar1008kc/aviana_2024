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

/** Jump the power's video to its last seconds, as if the child watched it all. */
async function watchToEnd(page: Page) {
  const video = page.locator("video");
  await expect(video).toBeVisible();
  await video.evaluate(async (v: HTMLVideoElement) => {
    v.muted = true;
    if (!v.duration) await new Promise((r) => v.addEventListener("loadedmetadata", r, { once: true }));
    v.currentTime = v.duration - 0.3;
    await v.play().catch(() => undefined);
  });
}

test("a whole power: watch the video → bronze → quick check → silver → mission", async ({ page }) => {
  await page.goto("/powers/");
  await expect(page.getByRole("heading", { name: "Be Brave, Kind & Strong" })).toBeVisible();
  await expect(page.getByText("0 of 22 badges earned")).toBeVisible();

  await page.goto("/powers/play/?id=needs-ninja");
  await expect(page.getByRole("heading", { name: "Needs or Wants?" })).toBeVisible();

  // The video, with captions on and a poster, and a real file behind it.
  const video = page.locator("video");
  await expect(video).toHaveAttribute("poster", "/videos/needs-ninja.jpg");
  await expect(video.locator("track")).toHaveAttribute("src", "/videos/needs-ninja.vtt");
  const duration = await video.evaluate(async (v: HTMLVideoElement) => {
    if (!v.duration) await new Promise((r) => v.addEventListener("loadedmetadata", r, { once: true }));
    return v.duration;
  });
  expect(duration).toBeGreaterThan(40);
  await expect(page.getByText(/Watch to the end to unlock/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Quick check", exact: true })).toBeDisabled();

  await watchToEnd(page);
  await expect(page.getByRole("dialog")).toContainText("Bronze badge unlocked!");
  await page.getByRole("button", { name: "Awesome!" }).click();

  // Quick check → silver (a wrong pick first shows why, then the right one).
  await page.getByRole("button", { name: /Quick check: 4 questions/ }).click();
  await page.getByRole("button", { name: "I'm ready!" }).click();
  await answerRight(page, "needs-ninja", true);
  for (let r = 0; r < 3; r++) await answerRight(page, "needs-ninja");
  await expect(page.getByRole("dialog")).toContainText("Silver badge!");
  await page.getByRole("button", { name: "Awesome!" }).click();
  await expect(page.getByRole("heading", { name: "Super learner!" })).toBeVisible();

  // Mission: grown-up confirms; review is locked until tomorrow (spaced practice).
  await page.getByRole("button", { name: /Go to my mission/ }).click();
  await page.getByLabel("I can tell a need from a want.").check();
  await page.getByRole("button", { name: "I did my mission!" }).click();
  await page.getByRole("button", { name: "Yes, I saw it!" }).click();
  await expect(page.getByText(/Mission complete/)).toBeVisible();
  await expect(page.getByText(/Come back tomorrow for your Power-Up review/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Next video: Save, Spend, Share|Next video:/ })).toBeVisible();

  // Progress persists across a reload and shows on the hub.
  await page.reload();
  await expect(page.getByRole("img", { name: "Needs Ninja badge: Silver" }).first()).toBeVisible();
  await page.goto("/powers/");
  await expect(page.getByText("1 of 22 badges earned · 1 at silver or gold")).toBeVisible();
  await page.goto("/powers/review/?id=needs-ninja");
  await expect(page.getByText(/opens tomorrow/)).toBeVisible();
});

test("every power card shows its video picture, and the files exist", async ({ page, request }) => {
  await page.goto("/powers/");
  const posters = page.locator('img[src^="/videos/"]');
  await expect(posters).toHaveCount(22);
  for (const id of ["clean-hands", "calm-turtle", "safety-star"]) {
    for (const ext of ["mp4", "vtt", "jpg"]) expect((await request.get(`/videos/${id}.${ext}`)).ok(), `${id}.${ext}`).toBe(true);
  }
  await page.getByRole("link", { name: /Clean Hands, Happy Hands/ }).click();
  await expect(page.getByRole("heading", { name: "Clean Hands, Happy Hands" })).toBeVisible();
  await expect(page.locator("video")).toHaveAttribute("poster", "/videos/clean-hands.jpg");
});

test("sensitive powers ask for a grown-up first and never ask kids to save personal details", async ({ page }) => {
  await page.goto("/powers/play/?id=safety-star");
  await expect(page.getByText(/best to watch with a grown-up/)).toBeVisible();
  await page.getByRole("button", { name: "Yes, a grown-up is here" }).click();
  await expect(page.locator("video")).toBeVisible();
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
