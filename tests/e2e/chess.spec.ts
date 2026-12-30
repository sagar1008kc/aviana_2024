import { test, expect, type Page } from "@playwright/test";

// Avianaa Chess at /games/chess/: you against Robo, the computer.
const sq = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^${name}, `) });
const moves = (page: Page) => page.locator(".chess-moves li span").filter({ hasText: /\S/ });

async function open(page: Page, saved?: object) {
  await page.goto("/games/chess/");
  await page.evaluate((s) => {
    localStorage.removeItem("avianaa-chess-v1");
    if (s) localStorage.setItem("avianaa-chess-v1", JSON.stringify(s));
  }, saved ?? null);
  await page.reload();
  await expect(page.getByRole("group", { name: /Chess board/ })).toBeVisible();
}

test("chess is featured on the games page and fills the page width", async ({ page }) => {
  await page.goto("/games/");
  const card = page.getByRole("link", { name: /Chess.*Play Chess/s });
  await expect(card).toBeVisible();
  await card.click();
  await expect(page).toHaveURL(/\/games\/chess\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Chess" })).toBeVisible();
  const board = await page.locator(".chess-board").boundingBox();
  const vp = page.viewportSize()!;
  // A big board: nearly the full width on phones, and large on desktop. Nothing scrolls sideways.
  expect(board!.width).toBeGreaterThan(Math.min(vp.width * 0.85, 560));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("you move a pawn, Robo answers, and Undo takes it back", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("status")).toContainText(/You play White, so you move first/);
  await sq(page, "e2").click();
  await expect(sq(page, "e2")).toHaveAttribute("aria-pressed", "true");
  await expect(sq(page, "e4")).toHaveAccessibleName(/can move here/);
  await expect(sq(page, "e3")).toHaveAccessibleName(/can move here/);
  await sq(page, "e4").click();
  await expect(sq(page, "e4")).toHaveAccessibleName("e4, white pawn");
  await expect(moves(page).first()).toHaveText("e4");
  // Robo thinks, then moves a black piece.
  await expect(moves(page)).toHaveCount(2, { timeout: 15_000 });
  await expect(page.getByRole("status")).toContainText(/Robo Rookie (moved|took|castled)/);
  // The move is saved: still there after a reload.
  await page.reload();
  await expect(moves(page)).toHaveCount(2);
  await page.getByRole("button", { name: "↩ Undo" }).click();
  await expect(moves(page)).toHaveCount(0);
  await expect(sq(page, "e2")).toHaveAccessibleName("e2, white pawn");
});

test("checkmate wins the game and counts on the scoreboard", async ({ page }) => {
  // 1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6: now Qxf7 is checkmate.
  await open(page, { moves: ["e2e4", "e7e5", "d1h5", "b8c6", "f1c4", "g8f6"], you: "w", level: "easy", sound: false });
  await page.getByRole("button", { name: "💡 Hint" }).click();
  await expect(page.getByRole("status")).toContainText("Hint: try your queen from h5 to f7", { timeout: 10_000 });
  await expect(page.locator(".chess-arrow")).toBeVisible();
  await sq(page, "h5").click();
  await sq(page, "f7").click();
  await expect(page.getByText("You won! 🎉")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Checkmate! You beat Robo Rookie");
  await expect(page.locator(".chess-score")).toContainText("1 won");
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(moves(page)).toHaveCount(0);
  await expect(page.locator(".chess-score")).toContainText("1 won");
});

test("a pawn that reaches the end becomes the piece you pick", async ({ page }) => {
  await open(page, { moves: ["a2a4", "b7b5", "a4b5", "a7a6", "b5a6", "c8b7", "a6b7", "b8c6"], you: "w", level: "easy", sound: false });
  await sq(page, "b7").click();
  await sq(page, "a8").click();
  const dialog = page.getByRole("dialog", { name: "Choose a piece for your pawn" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "queen" })).toBeFocused();
  await dialog.getByRole("button", { name: "knight" }).click();
  await expect(sq(page, "a8")).toHaveAccessibleName("a8, white knight");
  await expect(moves(page).nth(8)).toHaveText("bxa8=N");
});

test("play as Black: Robo moves first and the board turns around; keyboard play works", async ({ page }) => {
  await open(page);
  await page.getByText("Black", { exact: true }).click();
  await expect(moves(page)).toHaveCount(1, { timeout: 15_000 });
  // Seen from Black's side, the first square is h1 and the last is a8.
  await expect(page.locator(".chess-sq").first()).toHaveAttribute("aria-label", /^h1, /);
  await expect(page.locator(".chess-sq").last()).toHaveAttribute("aria-label", /^a8, /);
  // Keyboard: from e7 (where focus starts for Black), Enter picks the pawn; arrow up (towards White, at the top of the turned board) twice, Enter moves to e5.
  await sq(page, "e7").focus();
  await page.keyboard.press("Enter");
  await expect(sq(page, "e7")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(sq(page, "e5")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(sq(page, "e5")).toHaveAccessibleName("e5, black pawn");
  await expect(moves(page)).toHaveCount(3, { timeout: 15_000 });
});

test("levels: Medium and Hard play too, and the level is remembered", async ({ page }) => {
  await open(page);
  await page.getByText("Robo Master").click();
  await expect(page.getByText("Thinks deep. Can you beat it?")).toBeVisible();
  await sq(page, "d2").click();
  await sq(page, "d4").click();
  await expect(moves(page)).toHaveCount(2, { timeout: 20_000 });
  await page.reload();
  await expect(page.locator(".chess-player").first()).toContainText("Robo Master");
});

test("pieces can be dragged to their square", async ({ page }) => {
  await open(page);
  // The page brings the whole board into view by itself.
  await expect.poll(async () => { const b = (await page.locator(".chess-board").boundingBox())!; return b.y >= 0 && b.y + b.height <= page.viewportSize()!.height; }).toBe(true);
  // Wait for that smooth scroll to finish before dragging.
  let lastY = -1;
  await expect.poll(async () => { const y = await page.evaluate(() => window.scrollY); const still = y === lastY; lastY = y; return still; }, { intervals: [250] }).toBe(true);
  const from = (await sq(page, "g1").boundingBox())!, to = (await sq(page, "f3").boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2, from.y, { steps: 3 });
  await expect(page.locator(".chess-ghost")).toBeVisible();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(sq(page, "f3")).toHaveAccessibleName("f3, white knight");
  await expect(moves(page).first()).toHaveText("Nf3");
  // Dropping on a square the piece can't reach puts it back.
  await expect(moves(page)).toHaveCount(2, { timeout: 15_000 });
  const a = (await sq(page, "a2").boundingBox())!, h = (await sq(page, "h5").boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(sq(page, "a2")).toHaveAccessibleName("a2, white pawn");
  await expect(moves(page)).toHaveCount(2);
});

test("nothing floats over the board's corner squares", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("link", { name: "Daily Challenge" })).toHaveCount(0);
  // Wait for the board to finish gliding into view.
  let last = -1;
  await expect.poll(async () => { const y = (await page.locator(".chess-board").boundingBox())!.y; const still = y === last; last = y; return still && y >= 0; }, { intervals: [250] }).toBe(true);
  for (const name of ["a1", "h1", "a8", "h8"]) {
    const b = (await sq(page, name).boundingBox())!;
    const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("[data-sq]")?.getAttribute("aria-label") ?? "", [b.x + b.width / 2, b.y + b.height / 2]);
    expect(hit, name).toMatch(new RegExp(`^${name}, `));
  }
});

test("Easy mode explains why a move isn't allowed: a king can't take a protected pawn", async ({ page }) => {
  // 1. e4 d5 2. Ke2 dxe4 3. Ke3 f5: the black pawn on e4 is protected by the pawn on f5.
  await open(page, { moves: ["e2e4", "d7d5", "e1e2", "d5e4", "e2e3", "f7f5"], you: "w", level: "easy", sound: false });
  await expect(page.locator(".chess-legend")).toContainText("Risky: Robo can take it");
  await sq(page, "e3").click();
  await expect(page.getByRole("status")).toContainText("A king steps one square in any direction");
  await expect(sq(page, "e4")).not.toHaveAccessibleName(/can capture/);
  await sq(page, "e4").click();
  await expect(page.getByRole("status")).toContainText("Your king can't take that pawn: it's protected by the black pawn on f5");
  // The king stays picked, so the child can try another square right away.
  await expect(sq(page, "e3")).toHaveAttribute("aria-pressed", "true");
  await expect(sq(page, "e4")).toHaveClass(/nope/);
  // The guarding pawn is outlined, so the child can see why.
  await expect(sq(page, "f5")).toHaveClass(/attacker/);
  await expect(sq(page, "f5")).toHaveAccessibleName(/the reason/);
  // Pieces that can't move say why, and wrong pawn moves are explained too.
  await sq(page, "c1").click();
  await expect(page.getByRole("status")).toContainText(/bishop is boxed in|bishop can't move like that|in the way/);
  await sq(page, "a2").click();
  await sq(page, "b3").click();
  await expect(page.getByRole("status")).toContainText("A pawn only moves diagonally when it captures");
  // Tapping one of Robo's pieces with nothing picked says whose it is.
  await sq(page, "a2").click();
  await sq(page, "h7").click();
  await expect(page.getByRole("status")).toContainText("That's Robo Rookie's pawn. Tap one of your own white pieces first.");
});
