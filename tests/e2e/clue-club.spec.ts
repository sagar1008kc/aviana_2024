import { test, expect, type Page } from "@playwright/test";
import { CASES } from "../../little-learners/src/clue/story";

// Clue Club lives inside Little Learners: the level map at /little-learners/#clue-club, levels at #clue-club/level-N.
const SAVE = { stars: 0, quests: 0, music: false, age: "big", played: {}, progress: {}, player: { kind: "girl", name: "Aviana" } };
const IDS = ["cookies", "rain", "handprint", "puppies", "window", "hamster", "cake", "sunflower", "mitten", "truth", "footprints", "library", "cupcakes", "present", "crown", "lastcookie", "stories", "vase", "wetprints", "cup"];
const ANSWERS = ["Sam", "Zoe", "Kai", "Snowy", "Theo", "Finn", "Luna", "Remi", "Hugo", "Tom", "Sol", "Rosa", "Dad", "Milo", "Vera", "Rex", "Ravi", "Dion", "Gemma", "Mr. Grant"];

type W = Window & { __game?: { scale: { zoom: number }; textures: { list: object }; scene: { isActive(k: string): boolean; getScene(k: string): { children: { list: { type: string; name: string; x: number; y: number; input?: unknown; width: number }[] } } } } };

/** Saved stars for the first `n` levels (3 each), so later levels are open. */
const solvedUpTo = (n: number) => ({ v: 2, levels: Object.fromEntries(IDS.slice(0, n).map((id) => [id, { misses: 0, shown: false, stars: 3 }])) });

async function fresh(page: Page, clue?: unknown) {
  await page.goto("/little-learners/");
  await page.evaluate(([save, clue]) => {
    localStorage.clear();
    localStorage.setItem("avianaa-little-learners-v1", JSON.stringify(save));
    if (clue) localStorage.setItem("avianaa-clue-club-v2", JSON.stringify(clue));
  }, [SAVE, clue ?? null] as const);
}

async function hub(page: Page) {
  await page.waitForFunction(() => !!(window as W).__game?.scene.isActive("Hub"), undefined, { timeout: 30_000 });
}

/** Little Learners from the start: tap Big (6–10), then the Clue Club card in the games catalog. */
async function openFromCatalog(page: Page) {
  await page.reload();
  await hub(page);
  const big = await page.evaluate(() => {
    const g = (window as W).__game!;
    const cards = g.scene.getScene("Hub").children.list.filter((o) => o.type === "Container" && o.input && o.width > 200);
    const c = cards[cards.length - 1];
    return { x: c.x * g.scale.zoom, y: c.y * g.scale.zoom };
  });
  const cardPos = () => page.evaluate(() => {
    const g = (window as W).__game!;
    const c = g.scene.getScene("Hub").children.list.find((o) => o.name === "card:Clue");
    return c ? { x: c.x * g.scale.zoom, y: c.y * g.scale.zoom } : null;
  });
  await expect(async () => {
    if (!(await cardPos())) await page.mouse.click(big.x, big.y);
    expect(await cardPos()).not.toBeNull();
  }).toPass({ timeout: 15_000, intervals: [500, 1000] });
  await page.waitForTimeout(600); // the games screen ignores taps for a moment after it appears
  const pos = (await cardPos())!;
  await expect(async () => {
    if (!(await page.locator("#clue-club").count())) await page.mouse.click(pos.x, pos.y);
    await expect(page.locator("#clue-club")).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });
}

const chip = (page: Page, name: string) => page.locator(".cc-card-main").filter({ has: page.locator(".cc-card-name", { hasText: name }) });
const accuse = (page: Page) => page.locator('[data-act="accuse"]');
const total = (page: Page) => page.locator(".cc-total");

/** The case film waits behind a start card: "Skip, I'll just look" goes straight to the line-up. */
async function skipFilm(page: Page) {
  const skip = page.getByRole("button", { name: "Skip, I'll just look" });
  if (await skip.isVisible()) await skip.click();
}

async function guess(page: Page, name: string) {
  await chip(page, name).first().click();
  await expect(accuse(page)).toHaveText(`Accuse ${name}`);
  await accuse(page).click();
}

/** "Prove it!": picks the clue that proves it. */
async function prove(page: Page, levelId: string) {
  await expect(page.getByRole("heading", { name: "Prove it! Which clue proves it?" })).toBeVisible();
  await page.locator(".cc-proof-opt").filter({ hasText: CASES[levelId].proof.right }).click();
}

test("Clue Club: in the Big catalog, opens on the level map, and Back returns to Little Learners", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await fresh(page);
  await openFromCatalog(page);
  await expect(page).toHaveURL(/#clue-club$/);
  await expect(page.getByRole("heading", { level: 1, name: "Clue Club" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Level 1: The Cookie Jar\. Not solved yet/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Level 2: Rainy Doorway\. Locked/ })).toHaveAttribute("aria-disabled", "true");
  await expect(total(page)).toHaveText("★ 0/60");
  for (const tier of ["Rookie", "Detective", "Master", "Mastermind"]) await expect(page.getByRole("heading", { level: 2, name: new RegExp(`^${tier} `) })).toBeVisible();

  // Browser Back closes Clue Club and shows the Little Learners games again.
  await page.goBack();
  await expect(page.locator("#clue-club")).toHaveCount(0);
  await expect(page).toHaveURL(/\/little-learners\/$/);
  await expect.poll(() => page.evaluate(() => !!(window as W).__game!.scene.getScene("Hub").children.list.find((o) => o.name === "card:Clue"))).toBe(true);

  // So does the ← Little Learners button.
  await openFromCatalog(page);
  await page.getByRole("button", { name: "← Little Learners" }).click();
  await expect(page.locator("#clue-club")).toHaveCount(0);
  await expect(page).toHaveURL(/\/little-learners\/$/);
  expect(errors).toEqual([]);
});

test("Clue Club: little explorers (3–5) do not see it", async ({ page }) => {
  await fresh(page);
  await page.evaluate((save) => localStorage.setItem("avianaa-little-learners-v1", JSON.stringify({ ...save, age: "little", player: undefined })), SAVE);
  await page.reload();
  await hub(page);
  const little = await page.evaluate(() => {
    const g = (window as W).__game!;
    const cards = g.scene.getScene("Hub").children.list.filter((o) => o.type === "Container" && o.input && o.width > 200);
    return { x: cards[0].x * g.scale.zoom, y: cards[0].y * g.scale.zoom };
  });
  const count = () => page.evaluate(() => (window as W).__game!.scene.getScene("Hub").children.list.filter((o) => o.name?.startsWith("card:")).length);
  await expect(async () => {
    if (!(await count())) await page.mouse.click(little.x, little.y);
    expect(await count()).toBeGreaterThan(3);
  }).toPass({ timeout: 15_000 });
  expect(await page.evaluate(() => !!(window as W).__game!.scene.getScene("Hub").children.list.find((o) => o.name === "card:Clue"))).toBe(false);
});

test("Clue Club: a wrong guess is ruled out with a reason, tapping the culprit in the picture solves it, and the map remembers", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await fresh(page);
  await page.goto("/little-learners/#clue-club");
  await page.getByRole("button", { name: /Level 1: The Cookie Jar/ }).click();
  await expect(page).toHaveURL(/#clue-club\/level-1$/);
  await expect(page.getByRole("heading", { level: 1, name: "Who ate the cookies?" })).toBeVisible();
  await expect(page.locator(".cc-badge")).toHaveCount(4);
  await expect(page.getByRole("button", { name: /Play the case/ }).first()).toBeVisible();
  await skipFilm(page);
  await expect(page.locator(".cc-start")).toHaveCount(0);
  await expect(accuse(page)).toHaveAttribute("aria-disabled", "true");
  // Every suspect has an answer card below the picture with their own words.
  await expect(page.locator(".cc-card")).toHaveCount(4);
  await expect(chip(page, "Sam")).toContainText("Cookies? What cookies?");

  // Wrong: Mia is ruled out with a specific reason, and can't be picked again.
  await guess(page, "Mia");
  await expect(page.locator(".cc-fb-wrong")).toContainText("Mia's shirt and face are clean");
  await expect(chip(page, "Mia")).toHaveAttribute("aria-disabled", "true");
  await expect(chip(page, "Mia")).toContainText("✗");
  await chip(page, "Mia").click({ force: true });
  await expect(accuse(page)).toHaveText("Pick a suspect first");

  // The hint is free.
  await page.getByRole("button", { name: "💡 Hint" }).click();
  await expect(page.locator(".cc-hint")).toContainText("crumbly");

  // Pick Sam by tapping him in the picture.
  await page.getByRole("button", { name: /^Suspect 4, Sam/ }).click();
  await accuse(page).click();
  // Caught! Sam owns up, then the detective proves it. A clue that doesn't prove it is crossed out.
  await expect(page.locator(".cc-got")).toHaveText(/You caught Sam!/);
  await expect(page.locator(".cc-reply")).toContainText("I ate them");
  await page.locator(".cc-proof-opt").filter({ hasText: "Leo is wearing headphones" }).click();
  await expect(page.locator(".cc-proof-opt").filter({ hasText: "Leo is wearing headphones" })).toHaveAttribute("aria-disabled", "true");
  await prove(page, "cookies");
  await expect(page.getByRole("heading", { name: /Case closed!/ })).toBeVisible();
  await expect(page.locator(".cc-small").first()).toContainText("first try next time");
  await expect(page.getByRole("heading", { name: /Case closed!/ })).toContainText("2 of 3 stars");
  await expect(page.locator(".cc-tag")).toHaveCount(3); // spotlights: crumbs, chocolate, empty jar
  await expect(page.locator(".cc-explain")).toContainText("crumbs all down his sweater");
  await expect(total(page)).toHaveText("★ 2");

  // The result waits for the child: a quick second tap where Accuse was does nothing.
  await page.waitForTimeout(900);
  await page.getByRole("button", { name: "Next case ▶" }).click();
  await expect(page).toHaveURL(/#clue-club\/level-2$/);
  await expect(page.getByRole("heading", { level: 1, name: "Who just came in from the rain?" })).toBeVisible();

  // Back goes to the map, which shows the stars and the next level to play.
  await page.goBack();
  await expect(page).toHaveURL(/#clue-club$/);
  await expect(page.getByRole("button", { name: /Level 1: The Cookie Jar\. 2 of 3 stars/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Level 2: Rainy Doorway\. Not solved yet/ })).toContainText("Play");
  await expect(total(page)).toHaveText("★ 2/60");

  // Replaying for 3 stars raises the best; it never lowers it. A first-try proof earns the 🔎 seal.
  await page.getByRole("button", { name: /Level 1: The Cookie Jar/ }).click();
  await skipFilm(page);
  await guess(page, "Sam");
  await prove(page, "cookies");
  await expect(page.getByRole("heading", { name: /Case closed!/ })).toContainText("3 of 3 stars");
  await expect(page.locator(".cc-seal-line")).toContainText("Proof found on the first try");
  await page.reload();
  await expect(total(page)).toHaveText("★ 3");
  expect(errors).toEqual([]);
});

test("Clue Club: after two misses, Show me reveals the answer for 1 star; double taps and refresh never pay twice", async ({ page }) => {
  await fresh(page, solvedUpTo(6));
  await page.goto("/little-learners/#clue-club/level-7");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Who took a bite of the birthday cake?" })).toBeVisible();
  await skipFilm(page);
  await expect(page.getByRole("button", { name: "Show me the answer" })).toHaveCount(0);
  await guess(page, "Max");
  await expect(page.locator(".cc-fb-wrong")).toContainText("gap in the middle");
  await guess(page, "Eli");
  await page.getByRole("button", { name: "Show me the answer" }).click();
  await expect(page.getByRole("heading", { name: /Case closed!/ })).toContainText("1 of 3 stars");
  await expect(page.locator(".cc-tag").filter({ hasText: "Missing tooth" })).toBeVisible();
  const before = await total(page).textContent();
  // Mash the buttons where Accuse was: nothing extra happens.
  await page.locator(".cc-result").click({ clickCount: 3 });
  await page.reload();
  await expect(total(page)).toHaveText(before!);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("avianaa-clue-club-v2")!).levels.cake);
  expect(saved).toEqual({ misses: 2, shown: true, stars: 1 });
});

test("Clue Club: links: locked levels and old case links go to the map; refresh keeps the level", async ({ page }) => {
  await fresh(page);
  await page.goto("/little-learners/#clue-club/level-5");
  await page.reload();
  await expect(page).toHaveURL(/#clue-club$/);
  await expect(page.locator(".cc-note")).toHaveText("Solve level 4 first to open level 5.");
  await page.goto("/little-learners/#clue-club/case-3");
  await page.reload();
  await expect(page).toHaveURL(/#clue-club$/);
  await expect(page.getByRole("heading", { level: 1, name: "Clue Club" })).toBeVisible();

  await fresh(page, solvedUpTo(14));
  await page.goto("/little-learners/#clue-club/level-15");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Who took the golden crown?" })).toBeVisible();
  await expect(page.locator(".cc-badge")).toHaveCount(5);
  // ← Levels from a direct link goes to the map, not out of Clue Club.
  await page.getByRole("button", { name: "← Levels" }).click();
  await expect(page).toHaveURL(/#clue-club$/);
  await expect(page.getByRole("button", { name: /Level 15: The Golden Crown\. Not solved yet/ })).toBeVisible();
});

test("Clue Club: the magnifier follows taps and arrow keys, and Escape puts it away", async ({ page }, info) => {
  await fresh(page);
  await page.goto("/little-learners/#clue-club/level-1");
  await page.reload();
  await page.getByRole("button", { name: /Magnifier/ }).click();
  await expect(page.getByRole("button", { name: /Lens on/ })).toHaveAttribute("aria-pressed", "true");
  const stage = page.locator(".cc-stage");
  const box = (await stage.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.6);
  const lens = page.locator(".cc-lens");
  await expect(lens).toBeVisible();
  const left = await lens.evaluate((el) => parseFloat(el.style.left));
  expect(left).toBeGreaterThan(70);
  expect(left).toBeLessThan(80);
  // With the magnifier on, tapping the picture doesn't pick anyone.
  await expect(accuse(page)).toHaveAttribute("aria-disabled", "true");
  if (info.project.name !== "mobile") {
    await stage.focus();
    await page.keyboard.press("ArrowLeft");
    expect(await lens.evaluate((el) => parseFloat(el.style.left))).toBeLessThan(left);
    await page.keyboard.press("Escape");
    await expect(lens).toHaveCount(0);
  }
});

test("Clue Club: keyboard only: number keys pick, Enter accuses, focus lands on the result", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "keyboard run on desktop");
  await fresh(page, solvedUpTo(9));
  await page.goto("/little-learners/#clue-club/level-10");
  await page.reload();
  await page.getByRole("button", { name: "Skip, I'll just look" }).press("Enter");
  await expect(page.locator(".cc-card")).toHaveCount(4);
  await expect(chip(page, "Tom")).toContainText("I was reading my book the whole time.");
  await page.keyboard.press("2");
  await expect(chip(page, "Tom")).toBeFocused();
  await expect(chip(page, "Tom")).toHaveAttribute("aria-pressed", "true");
  // Detective notes: mark a statement true or false.
  const note = page.locator('[data-act="note"][data-id="tom"]');
  await note.press("Enter");
  await expect(note).toHaveText("✓ True");
  await note.press("Enter");
  await expect(note).toHaveText("✗ False");
  await accuse(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#cc-proof-h")).toBeFocused();
  // Number keys choose a clue on "Prove it!".
  const right = await page.locator(".cc-proof-opt").evaluateAll((bs, t) => bs.findIndex((b) => b.textContent!.includes(t)), CASES.truth.proof.right);
  await page.keyboard.press(String(right + 1));
  await expect(page.locator("#cc-res-h")).toBeFocused();
  await expect(page.locator(".cc-truth li.is-f")).toContainText("Tom");
  await expect(page.locator(".cc-tag").filter({ hasText: "Upside-down book" })).toBeVisible();
  // The picture description names the giveaway for screen-reader players.
  await expect(page.locator(".cc-desc")).toContainText("holding a book, held upside down");
});

test("Clue Club: all twenty cases, 60 stars, and the games screen does not pile up pictures meanwhile", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await fresh(page);
  await page.goto("/little-learners/#clue-club");
  await page.reload();
  const textures = () => page.evaluate(() => Object.keys((window as W).__game!.textures.list).length);
  // Little Learners finishes loading its pictures underneath first (it waits there, paused).
  await page.waitForFunction(() => !!(window as W).__game?.textures, undefined, { timeout: 30_000 });
  let texBefore = -1;
  await expect.poll(async () => { const n = await textures(); const same = n === texBefore; texBefore = n; return same; }, { intervals: [1000] }).toBe(true);
  await page.getByRole("button", { name: /Level 1:/ }).click();
  for (let i = 0; i < 20; i++) {
    await expect(page).toHaveURL(new RegExp(`#clue-club/level-${i + 1}$`));
    await skipFilm(page);
    await guess(page, ANSWERS[i]);
    await prove(page, IDS[i]);
    await expect(page.getByRole("heading", { name: /Case closed!/ })).toContainText("3 of 3 stars");
    await page.waitForTimeout(820);
    await page.getByRole("button", { name: i < 19 ? "Next case ▶" : "See all levels" }).click();
  }
  await expect(page).toHaveURL(/#clue-club$/);
  await expect(total(page)).toHaveText("★ 60/60");
  await expect(page.locator(".cc-hero-stats")).toContainText("20/20 proofs");
  await expect(page.locator(".cc-foot")).toContainText("Mastermind Detective");
  expect(await textures()).toBe(texBefore);
  expect(errors).toEqual([]);
});

test("Clue Club: reduced motion, narrow phone layout and big touch targets", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, reducedMotion: "reduce", hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await fresh(page);
  for (const hash of ["#clue-club", "#clue-club/level-1"]) {
    await page.goto(`/little-learners/${hash}`);
    await page.reload();
    await expect(page.locator("#cc-h")).toBeVisible();
    // Nothing spills sideways on a small phone.
    const over = await page.evaluate(() => { const r = document.getElementById("clue-club")!; return r.scrollWidth - r.clientWidth; });
    expect(over, hash).toBeLessThanOrEqual(0);
    // Buttons are at least 44px tall (the people in the picture are tap areas too, and have chips below as well).
    const small = await page.$$eval("#clue-club button:not(.cc-suspect)", (bs) => bs.filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height < 44; }).map((b) => b.textContent));
    expect(small, hash).toEqual([]);
  }
  await skipFilm(page);
  await guess(page, "Sam");
  await prove(page, "cookies");
  expect(await page.locator(".cc-ring").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  await ctx.close();
});

test("Clue Club: the case film plays the recorded voices with captions, moves the camera, pauses, and the next case starts by itself", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const clips: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/little-learners/clue/")) clips.push(r.url().split("/little-learners/clue/")[1]); });
  await fresh(page);
  await page.goto("/little-learners/#clue-club/level-1");
  await page.reload();
  await expect(page.locator(".cc-start-len")).toHaveText(/^0:\d\d$/);
  await page.locator(".cc-start-play").click();
  await expect(page.locator(".cc-caption")).toContainText("Chief Hart");
  await expect(page.locator(".cc-caption")).toContainText("Case number one");
  await expect.poll(() => clips).toContain("cookies/brief-0.mp3");
  // The recordings are real files.
  const res = await page.request.get("/little-learners/clue/cookies/brief-0.mp3");
  expect(res.status()).toBe(200);
  expect((await res.body()).length).toBeGreaterThan(5000);
  // The camera zooms in on the cookie jar (unless the device asks for less motion).
  await expect.poll(() => page.locator(".cc-cam").evaluate((el) => el.style.transform)).toMatch(/scale\(2\.2/);
  // The next line is a suspect speaking, captioned with their number and name.
  await expect(page.locator(".cc-caption")).toContainText("Ava", { timeout: 20_000 });
  await expect(page.locator(".cc-badge.is-talking")).toHaveAttribute("data-id", "ava");
  const pause = page.getByRole("button", { name: "Pause the case" });
  await pause.click();
  await expect(page.getByRole("button", { name: "Play the case" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Play the case" }).first().click();
  await page.getByRole("button", { name: "Skip ⏭" }).click();
  await expect(page.locator(".cc-filmrow")).toHaveClass(/is-empty/);
  await expect(page.getByRole("button", { name: /Replay the case/ })).toBeVisible();
  // Read the case as text too.
  await page.locator(".cc-desc summary").click();
  await expect(page.locator(".cc-script")).toContainText("Cookies? What cookies?");
  await guess(page, "Sam");
  await prove(page, "cookies");
  await page.waitForTimeout(900);
  await page.getByRole("button", { name: "Next case ▶" }).click();
  // The child chose to listen, so the next case film starts by itself.
  await expect(page.locator(".cc-caption")).toContainText("Splish, splash", { timeout: 10_000 });
  expect(errors).toEqual([]);
});

test("Clue Club: Mastermind logic case: the rule is on screen and the truth table explains the answer", async ({ page }) => {
  await fresh(page, solvedUpTo(17));
  await page.goto("/little-learners/#clue-club/level-18");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Who broke the vase?" })).toBeVisible();
  await expect(page.locator(".cc-rule")).toContainText("Only ONE of them is telling the truth.");
  await skipFilm(page);
  await guess(page, "Felix");
  await expect(page.locator(".cc-fb-wrong")).toContainText("three");
  await guess(page, "Dion");
  await prove(page, "vase");
  await expect(page.locator(".cc-truth li.is-t")).toHaveCount(1);
  await expect(page.locator(".cc-truth li.is-t")).toContainText("Cara");
});
