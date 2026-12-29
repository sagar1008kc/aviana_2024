import { test, expect, type Page } from "@playwright/test";

test("Learning Lab shows one subject and level at a time and remembers it", async ({ page }) => {
  await page.goto("/learn/");
  await expect(page.getByRole("heading", { level: 1, name: "Your Learning Lab" })).toBeVisible();
  const subjects = page.getByRole("group", { name: "Subject" });
  const levels = page.getByRole("group", { name: "Level" });
  // Starts at Math and the child's level (Level 3 by default).
  await expect(subjects.getByRole("button", { name: /Math/ })).toHaveAttribute("aria-pressed", "true");
  await expect(levels.getByRole("button", { name: /Level 3/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: /Multiplication/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Counting & comparing/ })).toHaveCount(0);

  await levels.getByRole("button", { name: /Level 1/ }).click();
  await expect(page.getByRole("link", { name: /Counting & comparing/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Multiplication/ })).toHaveCount(0);
  await expect(page).toHaveURL(/subject=math&level=1/);

  await subjects.getByRole("button", { name: /Science/ }).click();
  await expect(page).toHaveURL(/subject=science&level=1/);
  await page.reload();
  await expect(page.getByRole("group", { name: "Subject" }).getByRole("button", { name: /Science/ })).toHaveAttribute("aria-pressed", "true");
  // No wall of grey "Not started" chips for a new child.
  await expect(page.getByText("Not started")).toHaveCount(0);
  // The page stays short: well under three phone screens of lessons.
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(4200);
});

test("My Progress: a new child gets one welcome card and a compact level map", async ({ page }) => {
  await page.goto("/progress/");
  await expect(page.getByRole("heading", { name: "Your journey starts here!" })).toBeVisible();
  const level = page.getByRole("link", { name: "Math Level 1: not started" });
  await expect(level).toBeVisible();
  await expect(page.getByRole("heading", { name: "Learning history" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Skills", exact: true })).toHaveCount(0);
  await level.click();
  await expect(page).toHaveURL(/\/quest\/briefing\/\?subject=math&grade=1/);
});

test("Quest only offers subjects that have questions; Superpowers can jump to a world", async ({ page }) => {
  await page.goto("/quest/");
  await expect(page.getByText("Coming soon")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Social Studies/ })).toHaveCount(0);
  await page.goto("/powers/");
  const worlds = page.getByRole("navigation", { name: "Worlds" }).getByRole("link");
  await expect(worlds.first()).toBeVisible();
  expect(await worlds.count()).toBeGreaterThanOrEqual(3);
  const first = worlds.first();
  const target = (await first.getAttribute("href"))!;
  await first.click();
  await expect(page.locator(target)).toBeInViewport();
});

/** Give the page a pretend on-device English voice and record what it is asked to say. */
async function fakeVoice(page: Page) {
  await page.addInitScript(() => {
    const said: string[] = [];
    (window as unknown as { __said: string[] }).__said = said;
    const voice = { name: "Test", lang: "en-US", localService: true, default: true, voiceURI: "test" };
    const synth = {
      getVoices: () => [voice], speak: (u: { text: string; onend?: () => void }) => { said.push(u.text); setTimeout(() => u.onend?.(), 50); },
      cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {}, speaking: false, pending: false, paused: false,
    };
    Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
    class U { text: string; voice: unknown; rate = 1; pitch = 1; onend?: () => void; onerror?: () => void; constructor(t: string) { this.text = t; } }
    (window as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = U;
  });
}

test("Read to me: lessons and quiz questions can be read aloud with the device's voice", async ({ page }) => {
  await fakeVoice(page);
  await page.goto("/learn/skill/?id=g1.time");
  await page.getByRole("region", { name: /What it means/ }).getByRole("button", { name: "Read this to me" }).click();
  const said = () => page.evaluate(() => (window as unknown as { __said: string[] }).__said);
  await expect.poll(said).toEqual([expect.stringMatching(/^What it means\. A clock/)]);

  await page.goto("/quest/play/?new=explore&subject=math&grade=1");
  await expect(page.getByText("Untimed")).toBeVisible();
  const prompt = (await page.getByRole("heading", { level: 2 }).first().textContent())!.trim();
  await page.getByRole("button", { name: "Read this to me" }).click();
  await expect.poll(async () => (await said()).at(-1) ?? "").toContain(prompt);
});

test("Books sit two across on phones", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "phone layout");
  await page.goto("/books/");
  const covers = page.getByRole("img", { name: /^Cover of/ });
  const [a, b] = await Promise.all([covers.nth(0).boundingBox(), covers.nth(1).boundingBox()]);
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(4);
});
