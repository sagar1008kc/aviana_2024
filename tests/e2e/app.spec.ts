import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";

test("diary: write, save, read, edit, search", async ({ page }) => {
  await page.goto("/diary/");
  await page.getByRole("link", { name: /Write today/ }).click();
  await page.getByLabel("Today I learned…").fill("How magnets repel each other");
  await page.getByRole("radio", { name: /Happy/ }).click();
  await page.getByRole("button", { name: "Sticker ⭐" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page).toHaveURL(/\/diary\/entry\/\?id=dia_/);
  await expect(page.getByText("How magnets repel each other")).toBeVisible();
  await expect(page.getByText("I felt happy")).toBeVisible();

  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByRole("button", { name: /more questions/ }).click();
  await page.getByLabel("Something I am thankful for…").fill("Grandpa's garden");
  await page.getByRole("button", { name: "Save my diary" }).click();
  await expect(page.getByText("Grandpa's garden")).toBeVisible();
  await expect(page).not.toHaveURL(/edit=1/); // the address switches back to the reading page
  await page.reload();
  await expect(page.getByText("Grandpa's garden")).toBeVisible();

  await page.goto("/diary/");
  await page.getByPlaceholder("Search your entries…").fill("magnets");
  await expect(page.getByText("How magnets repel each other")).toBeVisible();
  await page.getByPlaceholder("Search your entries…").fill("volcano");
  await expect(page.getByText("No entries match")).toBeVisible();
  await page.getByRole("tab", { name: "Calendar" }).click();
  await expect(page.getByRole("link", { name: /1 entry/ })).toBeVisible();
});

test("diary: Save with nothing written asks for something first", async ({ page }) => {
  await page.goto("/diary/entry/?new=1&template=daily");
  await page.getByRole("button", { name: "Save my diary" }).click();
  await expect(page.getByText(/Write something or pick a mood first/)).toBeVisible();
});

test("settings: gate, profile, backup export & import, delete", async ({ page }) => {
  await page.goto("/settings/");
  await page.getByLabel("What is 7 × 8?").fill("56");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel(/Name shown on certificates/).fill("Aviana");
  await page.getByRole("button", { name: "Save learner settings" }).click();
  await expect(page.getByText("✓ Saved")).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download backup" }).click();
  const file = await (await download).path();
  const backup = JSON.parse(fs.readFileSync(file!, "utf8"));
  expect(backup.format).toBe("avianaa-backup");

  await page.getByRole("button", { name: "Delete all progress" }).click();
  await page.getByLabel("Type DELETE to confirm").fill("DELETE");
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText(/has been deleted/)).toBeVisible();
  await expect(page.getByLabel(/Name shown on certificates/)).toHaveValue("");

  await page.locator('input[type="file"]').setInputFiles(file!);
  await page.getByRole("button", { name: "Replace everything" }).click();
  await expect(page.getByText(/Replaced all data/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/Name shown on certificates/)).toHaveValue("Aviana");
});

test("brain gym: a workout records a result", async ({ page }) => {
  await page.goto("/brain-gym/?play=logic");
  for (let i = 0; i < 5; i++) {
    await page.locator("main .grid button").first().click();
    await page.getByRole("button", { name: /Next|Finish/ }).click();
  }
  await expect(page.getByText(/\d \/ 5/)).toBeVisible();
  await page.goto("/brain-gym/");
  await expect(page.getByText("1 workout today")).toBeVisible();
});

test("footer links to Terms & Privacy", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Terms & Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Terms & Privacy" })).toBeVisible();
  await expect(page.getByText(/not medical, psychological, safety, legal/)).toBeVisible();
});

test("settings are not in the navigation; Daily Challenge on home and Quest, never floating", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main" }).filter({ visible: true }).getByRole("link", { name: /Grown-ups/ })).toHaveCount(0);
  await expect(page.getByRole("banner").getByRole("link", { name: /Grown-ups|Settings/ })).toHaveCount(0);
  const daily = page.getByRole("link", { name: /Daily Challenge/ });
  await expect(daily).toHaveCount(1);
  await expect(daily).toHaveAttribute("href", /new=daily/);
  expect(await daily.evaluate((el) => getComputedStyle(el).position)).not.toBe("fixed");
  await page.goto("/games/");
  await expect(page.getByRole("link", { name: /Daily Challenge/ })).toHaveCount(0);
  await page.goto("/quest/");
  await page.getByRole("link", { name: /Daily Challenge/ }).click();
  await expect(page).toHaveURL(/\/quest\/play\/\?new=daily/);
});

test("home: Little Learners first, then today, adventures, certificates, books", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Ready to play and learn/ })).toBeVisible();
  const headings = await page.getByRole("heading", { level: 2 }).allTextContents();
  expect(headings.slice(0, 7)).toEqual(["Little Learners", "Today", "Pick an adventure", "Watch & Learn", "Certify today with Avianaa!", "Aviana Creation Books", "More to explore"]);
  // The big play button is in the first screen on every device.
  const play = page.getByRole("link", { name: /Let's play/ });
  await expect(play).toBeInViewport();
  await expect(play).toHaveAttribute("href", "/little-learners/");
  // Today's pick always points somewhere real.
  const pick = page.getByRole("region", { name: "Today" }).getByRole("link", { name: /Today's pick/ });
  await expect(pick).toHaveAttribute("href", /^\/[a-z-]+\//);
  // Each adventure shows who it is for.
  for (const t of ["Quizzy Quest", "Superpower Academy", "Games", "Brain Gym"]) {
    await expect(page.getByRole("region", { name: "Pick an adventure" }).getByRole("link", { name: new RegExp(t) })).toContainText(/Ages|All ages/);
  }
});

test("old Grown-ups address opens Settings", async ({ page }) => {
  await page.goto("/grown-ups/");
  await expect(page).toHaveURL(/\/settings\/$/);
});

test("navigation reaches every main section", async ({ page }, info) => {
  await page.goto("/");
  // [link name, heading, lives under "More" (the same on phones and desktop)]
  const sections: [string, string | RegExp, boolean][] = [
    ["Quest", /Discover Your Level/, false],
    ["Learning Lab", "Your Learning Lab", true],
    ["Powers", /Be Brave/, false],
    ["Games", "Ready to play?", false],
    ["Books", "Books for kids and families", info.project.name === "mobile"],
    ["Tools", "Handy tools", true],
    ["Watch & Learn", "Life skill cartoons", true],
    ["Brain Gym", "Warm up your brain", true],
    ["My Diary", "Daily life & learning journal", true],
    ["My Progress", "Look how you're growing", true],
    ["Home", /Ready to play and learn/, false],
  ];
  for (const [name, heading, underMore] of sections) {
    if (underMore) {
      await page.getByRole("button", { name: /More/ }).filter({ visible: true }).click();
      await page.getByRole("link", { name, exact: true }).filter({ visible: true }).click();
    } else {
      await page.getByRole("navigation", { name: "Main" }).filter({ visible: true }).getByRole("link", { name, exact: true }).click();
    }
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }
});

test("phones: the header holds just the logo and More; Books lives under More", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "phone header only");
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Avianaa home" })).toBeVisible();
  await expect(header.getByRole("button", { name: /More/ }).filter({ visible: true })).toBeVisible();
  await expect(header.getByRole("link").filter({ visible: true })).toHaveCount(1);
  await header.getByRole("button", { name: /More/ }).filter({ visible: true }).click();
  await expect(page.getByRole("link", { name: "Books", exact: true }).filter({ visible: true })).toBeVisible();
});

for (const path of ["/", "/quest/", "/quest/?subject=math", "/quest/briefing/?subject=math&grade=3", "/learn/skill/?id=g1.time", "/diary/", "/progress/", "/brain-gym/", "/games/", "/books/", "/legal/", ...["connect-four", "picture-sudoku", "tic-tac-toe", "memory", "trivia", "hangman", "puzzle-master", "word-hint"].map((g) => `/games/${g}/`), "/tools/", ...["calculator", "timer", "times-tables", "converter", "story-spinner"].map((t) => `/tools/${t}/`)]) {
  test(`accessibility: no serious axe violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
