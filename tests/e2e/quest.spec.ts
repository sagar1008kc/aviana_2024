import { test, expect, type Page } from "@playwright/test";

/** Answer the visible question with *something* (not necessarily right). */
async function answerCurrent(page: Page) {
  const radios = page.locator('input[type="radio"]:not([disabled])');
  const checks = page.locator('input[type="checkbox"]:not([disabled])');
  const text = page.locator('main input[inputmode]:not([disabled])');
  const orderBtn = page.getByRole("button", { name: /This order looks right/ });
  if (await radios.count()) await radios.first().check({ force: true });
  else if (await checks.count()) await checks.first().check({ force: true });
  else if (await text.count()) await text.first().fill("7");
  else if (await orderBtn.count()) await orderBtn.click();
}

test.describe("Quizzy Quest — formal Level Challenge", () => {
  test("start, answer, survive a refresh, review and submit", async ({ page }) => {
    await page.goto("/quest/briefing/?subject=math&grade=1");
    await expect(page.getByRole("heading", { name: "Level 1" })).toBeVisible();
    await expect(page.getByText("35", { exact: true })).toBeVisible();
    await expect(page.getByText(/up to 90 minutes/)).toBeVisible();

    const start = page.getByRole("button", { name: /Start Level Challenge/ });
    await expect(start).toBeDisabled();
    await page.getByLabel(/and I'm ready/).check();
    await start.click();

    await expect(page).toHaveURL(/\/quest\/play\/\?id=att_/);
    await expect(page.getByRole("button", { name: /Question 1 of 35/ })).toBeVisible();
    const timer = page.getByRole("timer");
    await expect(timer).toContainText(/1:29:5\d|1:30:00/);

    // No answers revealed during a formal challenge.
    await expect(page.getByRole("button", { name: /Check answer/ })).toHaveCount(0);

    for (let i = 0; i < 3; i++) {
      await answerCurrent(page);
      await page.getByRole("button", { name: /^Next/ }).click();
    }
    await expect(page.getByRole("button", { name: /Question 4 of 35/ })).toBeVisible();
    await page.getByRole("button", { name: "Flag" }).click();
    await page.waitForTimeout(400); // debounce

    // Refresh: same question, saved answers, timer continues from timestamps.
    page.once("dialog", (d) => d.accept());
    await page.reload();
    await expect(page.getByRole("button", { name: /Question 4 of 35/ })).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "3");
    await expect(page.getByRole("button", { name: "Flagged" })).toBeVisible();

    // Break pauses and hides the question.
    await page.getByRole("button", { name: /Take a break/ }).click();
    await expect(page.getByRole("heading", { name: /clock is paused/ })).toBeVisible();
    await page.getByRole("button", { name: /continue/i }).click();

    // Jump to the end via the navigator, then review.
    await page.getByRole("button", { name: /Question 4 of 35/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: /Review & submit/ }).click();
    await expect(page.getByRole("heading", { name: "Review your answers" })).toBeVisible();
    await expect(page.getByText(/Not answered yet \(32\)/)).toBeVisible();
    await page.getByRole("button", { name: /Submit challenge/ }).click();
    await expect(page.getByText(/32 questions are still unanswered/)).toBeVisible();
    await page.getByRole("button", { name: "Yes, submit" }).click();

    await expect(page).toHaveURL(/\/quest\/results\/\?id=/);
    await expect(page.getByRole("heading", { name: "Challenge finished!" })).toBeVisible();
    await expect(page.getByText("Unanswered")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your skills" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your learning path" })).toBeVisible();
    await expect(page.getByText(/Not complete yet/)).toBeVisible();
    // Explanations are shown after submission.
    await page.locator("details summary").first().click();
    await expect(page.getByText("Correct answer:").first()).toBeVisible();

    // The next formal attempt is a Mastery Challenge.
    await page.goto("/quest/briefing/?subject=math&grade=1");
    await expect(page.getByRole("heading", { name: "Mastery Challenge" })).toBeVisible();
    await expect(page.getByText(/2 left today/)).toBeVisible();
  });

  test("an unavailable level says so instead of padding questions", async ({ page }) => {
    await page.goto("/quest/briefing/?subject=math&grade=7");
    await expect(page.getByRole("heading", { name: /still being built/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Start/ })).toHaveCount(0);
    await page.goto("/quest/play/?new=challenge&subject=history&grade=4");
    await expect(page.getByRole("heading", { name: /can't start that/ })).toBeVisible();
  });
});

test.describe("Explore mode and Learning Lab", () => {
  test("explore shows hints and explanations; skill lesson works", async ({ page }) => {
    await page.goto("/quest/play/?new=explore&subject=science&grade=3");
    await expect(page.getByText("Untimed")).toBeVisible();
    await expect(page.getByRole("button", { name: /Question 1 of 8/ })).toBeVisible();
    await page.getByRole("button", { name: /Need a hint/ }).click();
    await answerCurrent(page);
    await page.getByRole("button", { name: "Check answer" }).click();
    await expect(page.getByText(/Brilliant!|Good try/)).toBeVisible();

    await page.goto("/learn/skill/?id=g3.fractions");
    await expect(page.getByRole("heading", { name: "Understanding fractions" })).toBeVisible();
    for (const h of ["What it means", "Why it matters", "The simple idea", "See an example", "In everyday life", "Try it yourself", "Quick practice", "Mini quiz", "Mastery check"]) {
      await expect(page.getByRole("heading", { name: h })).toBeVisible();
    }
    await page.getByRole("button", { name: "Increase Shaded" }).click();
    await expect(page.getByText("= 1/2")).toBeVisible();
    await page.getByRole("link", { name: "Take the mastery check" }).click();
    await expect(page.getByRole("button", { name: /Question 1 of 5/ })).toBeVisible();
  });
});

test("new levels open and play: Math 2 and 4, English 1–3, Science 1, 2 and 4, with lessons", async ({ page }) => {
  for (const [subject, grade] of [["math", 2], ["math", 4], ["ela", 1], ["ela", 2], ["ela", 3], ["science", 1], ["science", 2], ["science", 4]] as const) {
    await page.goto(`/quest/play/?new=explore&subject=${subject}&grade=${grade}`);
    await expect(page.getByText("Untimed")).toBeVisible();
    await expect(page.getByRole("button", { name: /Question 1 of \d+/ })).toBeVisible();
    await answerCurrent(page);
    await page.getByRole("button", { name: "Check answer" }).click();
    await expect(page.getByText(/Brilliant!|Good try/)).toBeVisible();
  }
  await page.goto("/learn/skill/?id=g2e.reading");
  await expect(page.getByRole("heading", { name: "Reading for meaning" })).toBeVisible();
  for (const h of ["What it means", "See an example", "Try it yourself", "Mini quiz"]) {
    await expect(page.getByRole("heading", { name: h })).toBeVisible();
  }
});

test("quest home: tapping a subject opens the level picker", async ({ page }) => {
  await page.goto("/quest/");
  await page.getByRole("button", { name: /Math/ }).first().click();
  const dialog = page.getByRole("dialog", { name: "Pick your level" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("link", { name: /Level 1, suggested/ })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();

  await page.goto("/quest/?subject=math");
  await expect(page.getByRole("dialog", { name: "Pick your level" })).toBeVisible();
  await page.getByRole("link", { name: /Level 3/ }).click();
  await expect(page.getByRole("heading", { name: "Level 3" })).toBeVisible();
});
