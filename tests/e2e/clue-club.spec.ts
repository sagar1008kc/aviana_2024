import { test, expect, type Page } from "@playwright/test";

// Clue Club lives inside Little Learners at /little-learners/#clue-club/case-N.
const SAVE = { stars: 0, quests: 0, music: false, age: "big", played: {}, progress: {}, player: { kind: "girl", name: "Aviana" } };
const ANSWERS = ["blue", "green", "jo", "bag4", "wave15", "p1", "fern", "cartD", "D2", "crate4"];
const QUESTIONS = [
  "Which kite belongs in this photo?",
  "Which shoe made this print?",
];

type W = Window & { __game?: { scale: { zoom: number }; scene: { isActive(k: string): boolean; getScene(k: string): { children: { list: { type: string; name: string; x: number; y: number; input?: unknown; width: number }[] } } } } };

async function fresh(page: Page, clue?: unknown) {
  await page.goto("/little-learners/");
  await page.evaluate(([save, clue]) => {
    localStorage.clear();
    localStorage.setItem("avianaa-little-learners-v1", JSON.stringify(save));
    if (clue) localStorage.setItem("avianaa-clue-club-v1", JSON.stringify(clue));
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

const coins = (page: Page) => page.locator(".cc-pouch");

async function pick(page: Page, id: string) {
  await page.locator(`[data-fk="fk-tray-${id}"]`).click();
  await page.locator(`[data-fk="fk-choose-${id}"]`).click();
  await expect(page.locator(`[data-fk="fk-choose-${id}"]`)).toHaveAttribute("aria-pressed", "true");
}

async function dismissIntro(page: Page) {
  const got = page.locator('[data-act="intro"]');
  if (await got.count()) await got.click();
}

async function solve(page: Page, id: string) {
  await dismissIntro(page);
  await pick(page, id);
  await page.locator('[data-fk="fk-check"]').click();
  await expect(page.getByRole("heading", { name: /Solved/ })).toBeVisible();
}

test("Clue Club: in the Big catalog, opens from Little Learners and Back returns there", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await fresh(page);
  await openFromCatalog(page);
  await expect(page).toHaveURL(/#clue-club\/case-1$/);
  // The first screen is the mystery itself, with the case 1 cue.
  await expect(page.getByRole("heading", { level: 1, name: QUESTIONS[0] })).toBeVisible();
  await expect(page.getByText("Tap the torn photo.")).toBeVisible();
  await expect(page.locator(".cc-scene svg").first()).toBeVisible();
  await expect(coins(page)).toHaveText(/0/);

  // Browser Back closes Clue Club and shows the Little Learners games again.
  await page.goBack();
  await expect(page.locator("#clue-club")).toHaveCount(0);
  await expect(page).toHaveURL(/\/little-learners\/$/);
  await expect.poll(() => page.evaluate(() => !!(window as W).__game!.scene.getScene("Hub").children.list.find((o) => o.name === "card:Clue"))).toBe(true);

  // The ← Little Learners button does the same.
  await openFromCatalog(page);
  await page.getByRole("button", { name: "Back to Little Learners games" }).click();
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

test("Clue Club: a clean run earns 30 coins, opens the casebook, and replays pay nothing", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await fresh(page);
  await page.goto("/little-learners/#clue-club/case-1");
  // The games screen underneath must not rebuild (and pile up pictures) while Clue Club is in front.
  const textures = () => page.evaluate(() => Object.keys((window as unknown as { __game: { textures: { list: object } } }).__game.textures.list).length);
  const texBefore = await textures();
  for (let i = 0; i < 10; i++) {
    await expect(page).toHaveURL(new RegExp(`#clue-club/case-${i + 1}$`));
    await expect(page.locator(".cc-progress-label")).toHaveText(`Case ${i + 1} of 10`);
    await solve(page, ANSWERS[i]);
    await expect(page.locator(".cc-coins-earned")).toHaveText(/\+3 coins/);
    await expect(coins(page)).toHaveText(new RegExp(`${(i + 1) * 3}`));
    // Success waits for the child: nothing moves on until Next.
    await page.waitForTimeout(850);
    await expect(page.getByRole("heading", { name: /Solved/ })).toBeVisible();
    await page.locator('[data-fk="fk-next"]').click();
  }
  await expect(page).toHaveURL(/#clue-club\/casebook$/);
  await expect(page.getByRole("heading", { name: "📒 Your casebook is complete!" })).toBeVisible();
  expect(await textures()).toBe(texBefore);
  await expect(page.locator(".cc-total")).toContainText("30 of 30 coins");
  await expect(page.locator(".cc-stampcard.is-earned")).toHaveCount(10);
  // Replay case 1: fun, no coins.
  await page.locator('[data-fk="fk-replay-0"]').click();
  await expect(page.getByText("replay for fun")).toBeVisible();
  await solve(page, "blue");
  await expect(page.locator(".cc-coins-note")).toContainText("already in your pouch");
  await expect(coins(page)).toHaveText(/30/);
  // Refresh keeps everything.
  await page.reload();
  await expect(coins(page)).toHaveText(/30/);
  expect(errors).toEqual([]);
});

test("Clue Club: inspecting is free; a miss keeps the clues; a miss survives refresh and then pays 2", async ({ page }) => {
  await fresh(page);
  await page.goto("/little-learners/#clue-club/case-1");
  // Inspect the photo: pinned in the notebook, caption describes what is visible, question still on screen.
  await page.locator('[data-fk="fk-hot-photo"]').click();
  await expect(page.locator(".cc-caption")).toContainText("two bows");
  await expect(page.locator(".cc-notes li")).toHaveCount(1);
  await expect(page.getByText("Which kite belongs in this photo?").first()).toBeVisible();
  // Hints are free.
  await page.getByRole("button", { name: "💡 Hint" }).click();
  await expect(page.locator(".cc-hint")).toBeVisible();
  // Choose, change your mind, choose again: nothing is spent.
  await pick(page, "yellow");
  await pick(page, "red");
  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem("avianaa-clue-club-v1") ?? "{}"));
  expect(saved.cases?.kite?.misses ?? 0).toBe(0);
  await page.locator('[data-fk="fk-check"]').click();
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("Not quite: Red kite");
  await expect(alert).toContainText(/tail/);
  // The scene and notebook stay.
  await expect(page.locator(".cc-scene svg").first()).toBeVisible();
  await expect(page.locator(".cc-notes li")).toHaveCount(1);
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem("avianaa-clue-club-v1")!));
  expect(saved.cases.kite.misses).toBe(1);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: QUESTIONS[0] })).toBeVisible();
  await solve(page, "blue");
  await expect(page.locator(".cc-coins-earned")).toHaveText(/\+2 coins/);
  await expect(coins(page)).toHaveText(/2/);
});

test("Clue Club: after two misses, Show me the clues guides to the answer for 1 coin", async ({ page }) => {
  await fresh(page);
  await page.goto("/little-learners/#clue-club/case-2");
  await expect(page.getByRole("heading", { level: 1, name: QUESTIONS[1] })).toBeVisible();
  await expect(page.getByRole("button", { name: "🧭 Show me the clues" })).toHaveCount(0);
  for (const id of ["orange", "purple"]) {
    await pick(page, id);
    await page.locator('[data-fk="fk-check"]').click();
    await expect(page.getByRole("alert")).toBeVisible();
  }
  await page.locator('[data-fk="fk-guide"]').click();
  for (let i = 0; i < 6 && (await page.locator('[data-fk="fk-gnext"]').count()); i++) await page.locator('[data-fk="fk-gnext"]').click();
  await expect(page.getByRole("heading", { name: "Only one is left" })).toBeVisible();
  await page.locator('[data-fk="fk-choose-green"]').click();
  await page.locator('[data-fk="fk-check"]').click();
  await expect(page.locator(".cc-coins-earned")).toHaveText(/\+1 coin!/);
  await expect(coins(page)).toHaveText(/1/);
});

test("Clue Club: double taps, refresh during the reward and Back never pay twice", async ({ page }) => {
  await fresh(page);
  await page.goto("/little-learners/#clue-club/case-1");
  await pick(page, "blue");
  await page.locator('[data-fk="fk-check"]').dblclick();
  // The second tap lands where Next now is: it must not skip the success screen.
  await expect(page.locator(".cc-coins-earned")).toHaveText(/\+3 coins/);
  await expect(page).toHaveURL(/case-1$/);
  await expect(coins(page)).toHaveText(/3/);
  await page.reload(); // in the middle of the reward
  await expect(coins(page)).toHaveText(/3/);
  await solve(page, "blue");
  await expect(page.locator(".cc-coins-note")).toBeVisible();
  await page.goBack();
  await page.goForward();
  await expect(coins(page)).toHaveText(/3/);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("avianaa-clue-club-v1")!));
  expect(saved.cases.kite.award).toBe(3);
});

test("Clue Club: direct links and refresh open the right case; the casebook link works", async ({ page }) => {
  await fresh(page, { v: 1, current: 3, cases: { kite: { misses: 0, guided: false, award: 3 } } });
  await page.goto("/little-learners/#clue-club/case-4");
  await expect(page.getByRole("heading", { level: 1, name: "Which bag matches Mina's claim ticket?" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Which bag matches Mina's claim ticket?" })).toBeVisible();
  await page.goto("/little-learners/#clue-club/casebook");
  await expect(page.getByRole("heading", { name: "📒 Your casebook" })).toBeVisible();
  await expect(page.locator(".cc-total")).toContainText("3 of 30 coins");
  await page.locator('[data-fk="fk-continue"]').click();
  await expect(page).toHaveURL(/#clue-club\/case-4$/);
  // From a direct link, ← Little Learners lands on the games.
  await page.getByRole("button", { name: "Back to Little Learners games" }).click();
  await expect(page.locator("#clue-club")).toHaveCount(0);
  await expect(page).toHaveURL(/\/little-learners\/$/);
  await expect.poll(() => page.evaluate(() => !!(window as W).__game?.scene.getScene("Hub").children.list.find((o) => o.name === "card:Clue"))).toBe(true);
});

test("Clue Club: keyboard only, including the pipe tracer and the robot practice marker", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "keyboard run on desktop");
  await fresh(page);
  await page.goto("/little-learners/#clue-club/case-1");
  const fk = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.fk ?? document.activeElement?.tagName);
  const tabTo = async (key: string) => {
    for (let i = 0; i < 60; i++) {
      if ((await fk()) === key) return;
      await page.keyboard.press("Tab");
    }
    throw new Error(`could not Tab to ${key}`);
  };
  await tabTo("fk-hot-photo");
  // Focus is visible.
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  expect(await fk()).toBe("fk-inspector");
  await expect(page.locator(".cc-caption")).toContainText("split");
  await page.keyboard.press("Escape");
  await tabTo("fk-tray-blue");
  await page.keyboard.press("Enter");
  await tabTo("fk-choose-blue");
  await page.keyboard.press("Space");
  await tabTo("fk-check");
  await page.keyboard.press("Enter");
  expect(await fk()).toBe("fk-reveal");
  await tabTo("fk-next");
  await page.waitForTimeout(850);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/case-2$/);

  // Case 7: the tracer follows the pipes with the arrow keys; the closed valve blocks the left branch.
  await page.goto("/little-learners/#clue-club/case-7");
  await page.reload();
  await expect(page.getByRole("heading", { name: "How pipes work" })).toBeVisible();
  await tabTo("fk-intro");
  await page.keyboard.press("Enter");
  await tabTo("fk-tray-trace");
  await page.keyboard.press("Enter");
  const note = page.locator(".cc-caption");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(note).toContainText("bridge");
  await page.keyboard.press("ArrowDown");
  await expect(note).toContainText("closed");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await expect(note).toContainText("reached the fern");
  await expect(page.locator(".cc-desc")).toContainText("bridge");

  // Case 9: the practice marker turns in place and moves forward; the description says where it faces.
  await page.goto("/little-learners/#clue-club/case-9");
  await page.reload();
  await tabTo("fk-tray-program");
  await page.keyboard.press("Enter");
  await tabTo("fk-robot-forward");
  await page.keyboard.press("Enter");
  await expect(page.locator(".cc-inspector")).toContainText("B2, facing up");
  await tabTo("fk-robot-right");
  await page.keyboard.press("Enter");
  await expect(page.locator(".cc-inspector")).toContainText("B2, facing right");
  await expect(page.locator(".cc-desc")).toContainText("practice marker is on B2, facing right");
});

test("Clue Club: reduced motion, narrow phone layout and big touch targets", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, reducedMotion: "reduce", hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await fresh(page);
  await page.goto("/little-learners/#clue-club/case-1");
  await expect(page.getByText("Tap the torn photo.")).toBeVisible();
  expect(await page.locator(".cc-cue").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  // Nothing spills sideways on a small phone.
  const over = await page.evaluate(() => { const r = document.getElementById("clue-club")!; return r.scrollWidth - r.clientWidth; });
  expect(over).toBeLessThanOrEqual(0);
  // Buttons are at least 44px.
  const small = await page.$$eval("#clue-club button", (bs) => bs.filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height < 44; }).map((b) => b.textContent));
  expect(small).toEqual([]);
  // The robot reveal shows its finished path at once.
  await page.goto("/little-learners/#clue-club/case-9");
  await page.reload();
  await solve(page, "D2");
  await expect(page.locator(".cc-reveal")).toContainText("D2, facing up (turning does not move Pip)");
  await ctx.close();
});
