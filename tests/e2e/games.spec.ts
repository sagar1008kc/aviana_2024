import { test, expect } from "@playwright/test";

test("home links to games and books", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("region", { name: "Pick an adventure" }).getByRole("link", { name: /Games/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ready to play?" })).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: "See all books" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Books for kids and families" })).toBeVisible();
});

test("games hub lists every game and the old /home address still works", async ({ page }) => {
  await page.goto("/games/");
  for (const t of ["Connect Four", "Picture Sudoku", "Tic-Tac-Toe", "Memory Match", "Trivia", "Hangman", "Puzzle Master", "Word Hint"]) {
    await expect(page.getByRole("link", { name: new RegExp(t.replace(/[,]/g, ",")) }).first()).toBeVisible();
  }
  await page.getByRole("radio", { name: "5 stars" }).click();
  await expect(page.getByText(/thank you/i)).toBeVisible();
  await page.goto("/home/");
  await expect(page).toHaveURL(/\/games\/$/);
});

test("tic-tac-toe: you play O, the computer answers", async ({ page }) => {
  await page.goto("/games/tic-tac-toe/");
  await page.getByRole("button", { name: /Row 2, column 2: empty/ }).click();
  await expect(page.getByRole("button", { name: /Row 2, column 2: O, yours/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /X, computer/ })).toHaveCount(1);
  await expect(page.getByText("Your turn: tap a square")).toBeVisible();
});

test("memory: two flips count as one move", async ({ page }) => {
  await page.goto("/games/memory/");
  await page.getByRole("button", { name: "Card 1, face down" }).click();
  await page.getByRole("button", { name: "Card 2, face down" }).click();
  await expect(page.locator("dd").first()).toHaveText("1");
});

test("trivia: 10 questions from Avianaa's own question bank", async ({ page }) => {
  await page.goto("/games/trivia/");
  await page.getByRole("button", { name: "Play 10 questions" }).click();
  for (let i = 0; i < 10; i++) {
    await page.getByRole("radio").first().click();
    await page.getByRole("button", { name: "Check answer" }).click();
    await page.getByRole("button", { name: /Next question|See my score/ }).click();
  }
  await expect(page.getByText(/You scored \d+ out of 10/)).toBeVisible();
});

test("hangman: letters can be guessed by tapping or typing", async ({ page }) => {
  await page.goto("/games/hangman/");
  await page.getByRole("button", { name: "Letter E", exact: true }).click();
  await expect(page.getByRole("button", { name: /Letter E, (in|not in) the word/ })).toBeDisabled();
  await page.keyboard.press("a");
  await expect(page.getByRole("button", { name: /Letter A, (in|not in) the word/ })).toBeDisabled();
});

test("puzzle master: a correct answer scores a point", async ({ page }) => {
  await page.goto("/games/puzzle-master/");
  const text = (await page.getByText(/= \?$/).textContent())!;
  const [, a, op, b] = /(\d+) ([+−]) (\d+)/.exec(text)!;
  const answer = op === "+" ? Number(a) + Number(b) : Number(a) - Number(b);
  await page.getByPlaceholder("Your answer").fill(String(answer));
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByText(/Correct!/)).toBeVisible();
});

test("word hint: a wrong guess reveals the next clue", async ({ page }) => {
  await page.goto("/games/word-hint/");
  await page.getByPlaceholder("Type your guess").fill("zzz");
  await page.getByRole("button", { name: "Guess" }).click();
  await expect(page.getByText(/Clue 2:/)).toBeVisible();
});

test("connect four: your disc drops and the computer answers", async ({ page }) => {
  await page.goto("/games/connect-four/");
  await page.getByRole("button", { name: "Drop in column 4" }).click();
  await expect(page.getByText(/1 yellow and 1 red discs/)).toBeAttached();
  await expect(page.getByText("Your turn: tap a column")).toBeVisible();
});

test("picture sudoku: place a picture and use a hint", async ({ page }) => {
  await page.goto("/games/picture-sudoku/");
  await page.getByRole("gridcell", { name: /empty/ }).first().click();
  await page.getByRole("button", { name: "Place Dog" }).click();
  await expect(page.getByRole("gridcell", { name: /Dog/ }).first()).toBeVisible();
  await page.getByRole("button", { name: /Hint/ }).click();
  await page.getByRole("button", { name: "Big (6×6)" }).click();
  await expect(page.getByRole("gridcell")).toHaveCount(36);
});

test("tools: hub, calculator, timer, times tables, converter, story spinner", async ({ page }) => {
  await page.goto("/tools/");
  for (const t of ["Calculator", "Timer & Stopwatch", "Times Tables", "Unit Converter", "Story Spinner"]) await expect(page.getByRole("link", { name: new RegExp(t) })).toBeVisible();

  await page.goto("/tools/calculator/");
  for (const k of ["7", "times", "8", "equals"]) await page.getByRole("button", { name: k, exact: true }).click();
  await expect(page.getByLabel("Answer")).toHaveText("56");

  await page.goto("/tools/timer/");
  await page.getByRole("button", { name: "1 min" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.getByRole("tab", { name: "stopwatch" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("timer")).not.toHaveText("00:00.0");

  await page.goto("/tools/times-tables/");
  await page.getByRole("button", { name: "7", exact: true }).click();
  await expect(page.getByText("7 × 8 = 56")).toBeVisible();

  await page.goto("/tools/converter/");
  await expect(page.getByRole("status")).toContainText("10 centimeters = 3.937 inches");

  await page.goto("/tools/story-spinner/");
  await expect(page.getByText(/^Once upon a time, there was /)).toBeVisible();
  await page.getByRole("button", { name: /Keep Hero/ }).click();
  await page.getByRole("button", { name: /Spin/ }).click();
  await expect(page.getByRole("button", { name: /Spin/ })).toBeEnabled();
  await page.getByRole("button", { name: /Use it as my beginning/ }).click();
  await expect(page.getByLabel(/Beginning/)).toHaveValue(/^Once upon a time/);
  await page.getByLabel(/Middle/).click();
  await page.getByRole("group", { name: "Word bank" }).getByRole("button").first().click();
  await expect(page.getByText(/words · \d+ more for/)).toBeVisible();
});

test("books link out to Amazon and YouTube in a new tab", async ({ page }) => {
  await page.goto("/books/");
  const amazon = page.getByRole("link", { name: /Check it out/ });
  await expect(amazon).toHaveCount(5);
  await expect(page.getByRole("img", { name: "Cover of Aviana's Brave Heart Stories" })).toBeVisible();
  await expect(page.getByText("Coming soon", { exact: true }).first()).toBeVisible();
  await expect(amazon.first()).toHaveAttribute("target", "_blank");
  await expect(page.getByRole("listitem").filter({ hasText: "Aviana and Aviyan's Happy Holidays" }).getByRole("link", { name: /Check it out/ })).toHaveAttribute("href", "https://a.co/d/095H6Og2");
  await expect(page.getByRole("listitem").filter({ hasText: "Aviana's Brave Heart Stories" }).getByRole("link", { name: /Check it out/ })).toHaveAttribute("href", "https://a.co/d/0eAk9Zdx");
  await expect(amazon.first()).toHaveAttribute("rel", /noopener/);
  await expect(page.getByRole("link", { name: /Watch on YouTube/ })).toHaveAttribute("href", "https://www.youtube.com/@avianacreation");
});
