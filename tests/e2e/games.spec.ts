import { test, expect } from "@playwright/test";

test("home links to games and books", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Mini Games/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ready to play?" })).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: /Aviana Creation Books/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Books for kids and families" })).toBeVisible();
});

test("games hub lists every game and the old /home address still works", async ({ page }) => {
  await page.goto("/games/");
  for (const t of ["Tic-Tac-Toe", "Memory Match", "Trivia", "Emoji Game", "Hangman", "Puzzle Master", "Word Hint", "Emoji Spinner", "Rock, Paper, Scissors", "Calculator", "Coding Survey"]) {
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

test("trivia works offline with built-in questions", async ({ page }) => {
  await page.route("https://opentdb.com/**", (r) => r.abort());
  await page.goto("/games/trivia/");
  await page.getByRole("button", { name: "Play 10 questions" }).click();
  for (let i = 0; i < 10; i++) {
    await page.getByRole("radio").first().click();
    await page.getByRole("button", { name: "Check answer" }).click();
    await page.getByRole("button", { name: /Next question|See my score/ }).click();
  }
  await expect(page.getByText(/You scored \d+ out of 10/)).toBeVisible();
});

test("emoji game ends after 10 taps", async ({ page }) => {
  await page.goto("/games/emoji/");
  await page.getByRole("button", { name: "Start game" }).click();
  for (let i = 0; i < 10; i++) await page.getByRole("button", { name: /^Tap / }).first().click();
  await expect(page.getByText(/Game over! You scored/)).toBeVisible();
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

test("spinner, rock-paper-scissors and calculator", async ({ page }) => {
  await page.goto("/games/spinner/");
  await page.getByRole("button", { name: "Spin" }).click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByText(/points!|No match|DIAMONDS/)).toBeVisible();

  await page.goto("/games/rock-paper-scissors/");
  await page.getByRole("button", { name: "Rock", exact: true }).click();
  await expect(page.getByText(/You win!|Computer wins|It's a draw!/)).toBeVisible();

  await page.goto("/games/calculator/");
  for (const k of ["7", "times", "8", "equals"]) await page.getByRole("button", { name: k, exact: true }).click();
  await expect(page.getByLabel("Answer")).toHaveText("56");
});

test("survey asks for required answers", async ({ page }) => {
  await page.goto("/games/survey/");
  await page.getByRole("button", { name: "Submit survey" }).click();
  await expect(page.getByText(/Please answer the \d+ required questions?/)).toBeVisible();
});

test("books link out to Amazon and YouTube in a new tab", async ({ page }) => {
  await page.goto("/books/");
  const amazon = page.getByRole("link", { name: /Check it out/ });
  await expect(amazon).toHaveCount(5);
  await expect(page.getByRole("img", { name: "Cover of Aviana's Brave Heart Stories" })).toBeVisible();
  await expect(page.getByText("Coming soon", { exact: true }).first()).toBeVisible();
  await expect(amazon.first()).toHaveAttribute("target", "_blank");
  await expect(amazon.first()).toHaveAttribute("rel", /noopener/);
  await expect(page.getByRole("link", { name: /Watch on YouTube/ })).toHaveAttribute("href", "https://www.youtube.com/@avianacreation");
});
