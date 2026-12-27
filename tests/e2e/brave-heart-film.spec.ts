import { test, expect, type Page } from "@playwright/test";

// Brave Heart Theater plays each story as a narrated video (little-learners/public/stories, made by
// little-learners/tools/film). The video stops at the choice; part two plays after a good choice.
const SAVE = { stars: 0, quests: 0, music: false, age: "big", played: {}, progress: {}, player: { kind: "boy", name: "Testkid" } };

type St = { mode: string; startEpisode(i: number, animated?: boolean): void };
type W = Window & {
  __game?: { scene: { isActive(k: string): boolean; getScene(k: string): unknown; getScenes(a: boolean): { scene: { key: string } }[]; stop(k: string): void; start(k: string): void } };
  __film?: { ended(): void; part: number } | null;
};

async function theater(page: Page) {
  await page.goto("/little-learners/");
  await page.evaluate((save) => {
    localStorage.clear();
    localStorage.setItem("avianaa-little-learners-v1", JSON.stringify(save));
  }, SAVE);
  await page.reload();
  await page.waitForFunction(() => !!(window as W).__game?.scene.isActive("Hub"), undefined, { timeout: 30_000 });
  await page.evaluate(() => {
    const g = (window as W).__game!;
    for (const s of g.scene.getScenes(true)) g.scene.stop(s.scene.key);
    g.scene.start("Stories");
  });
  await page.waitForFunction(() => (window as W).__game!.scene.isActive("Stories"));
}

const open = (page: Page, i: number) => page.evaluate((i) => ((window as W).__game!.scene.getScene("Stories") as St).startEpisode(i), i);
const mode = (page: Page) => page.evaluate(() => ((window as W).__game!.scene.getScene("Stories") as St).mode);

test("every story has its two videos, captions, poster and choice sounds", async ({ request }) => {
  // The story ids, in order, as the Theater lists them.
  const ids = ["volcano", "tower", "picnic", "worries", "cookies", "listen", "screen", "join", "newkid", "friend", "race", "sorry", "messy", "juice", "laces", "swim"];
  for (const id of ids) {
    for (const f of [`${id}-1.mp4`, `${id}-2.mp4`, `${id}-1.vtt`, `${id}-2.vtt`, `${id}.jpg`, `${id}-why-0.mp3`, `${id}-why-1.mp3`]) {
      const r = await request.head(`/little-learners/stories/${f}`);
      expect(r.status(), f).toBe(200);
    }
    const vtt = await (await request.get(`/little-learners/stories/${id}-1.vtt`)).text();
    expect(vtt.startsWith("WEBVTT")).toBe(true);
    // Made-up names only: the films star Sagana, never a real child's name.
    expect(vtt).toContain("Sagana");
    expect(vtt).not.toMatch(/Aviana|Explorer\b/);
  }
});

test("a story plays as a video, stops for the choice, then plays part two and the lesson", async ({ page }) => {
  await theater(page);
  await open(page, 1); // The Tumbling Tower
  const film = page.getByRole("dialog", { name: /The Tumbling Tower/ });
  await expect(film).toBeVisible();
  await expect(film.locator("video")).toHaveAttribute("src", /stories\/tower-1\.mp4$/);
  expect(await mode(page)).toBe("film");
  // Controls are labelled; captions are on by default.
  for (const name of [/Close the video/, /Back 5 seconds/, "Video position"]) await expect(film.getByRole(name === "Video position" ? "slider" : "button", { name })).toBeVisible();
  await expect(film.getByRole("button", { name: "Captions" })).toHaveAttribute("aria-pressed", "true");
  // The video really plays (it moves on and has sound and pictures).
  await expect.poll(() => film.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.5);
  expect(await film.locator("video").evaluate((v: HTMLVideoElement) => v.videoWidth)).toBe(960);
  await expect(film.locator(".bh-cap")).toContainText(/Brave Heart Theater presents|Sagana/);

  // The end of part one: the choice.
  await page.evaluate(() => (window as W).__film!.ended());
  await expect(film.getByRole("heading", { name: /Sagana/ })).toBeVisible();
  const opts = film.locator(".bh-opt");
  await expect(opts).toHaveCount(3);
  await expect(opts.first()).toBeFocused();
  // A not-so-good choice: a reason and another try.
  await film.getByRole("button", { name: /Kick the blocks and yell at Gigi/ }).click();
  await expect(film.getByRole("status")).toContainText("Try another choice");
  await expect(film.getByRole("button", { name: /Kick the blocks and yell at Gigi/ })).toHaveAttribute("aria-disabled", "true");
  // The good choice: its reason, then part two.
  await film.getByRole("button", { name: /three slow dragon breaths/ }).click();
  await expect(film.getByRole("status")).not.toContainText("Try another choice");
  await expect(film.locator("video")).toHaveAttribute("src", /stories\/tower-2\.mp4$/, { timeout: 20_000 });
  await expect(film.locator(".bh-part")).toHaveText("Part 2 of 2");
  // The end of part two: the lesson and practice game on the stage.
  await page.evaluate(() => (window as W).__film!.ended());
  await expect(film).toHaveCount(0);
  await expect.poll(() => mode(page)).toBe("end");
});

test("the video can be paused, captioned, played by keyboard, and closed back to the stories", async ({ page }) => {
  await theater(page);
  await open(page, 0);
  const film = page.getByRole("dialog", { name: /Volcano/ });
  await expect(film).toBeVisible();
  const video = film.locator("video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 15_000 }).toBe(true);
  await page.keyboard.press("k");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await expect(film.locator(".bh-big")).toBeVisible();
  await film.locator(".bh-big").click();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
  // Captions off and on again (remembered).
  await page.keyboard.press("c");
  await expect(film.getByRole("button", { name: "Captions" })).toHaveAttribute("aria-pressed", "false");
  await expect(film.locator(".bh-cap")).toBeHidden();
  await film.getByRole("button", { name: "Captions" }).click();
  await expect(film.getByRole("button", { name: "Captions" })).toHaveAttribute("aria-pressed", "true");
  // Choices by number keys.
  await page.evaluate(() => (window as W).__film!.ended());
  await page.keyboard.press("1");
  await expect(film.getByRole("status")).not.toBeEmpty();
  // Escape closes the video and goes back to the story list.
  await page.keyboard.press("Escape");
  await expect(film).toHaveCount(0);
  await expect.poll(() => mode(page)).toBe("menu");
});

test("the player fits small phones held sideways", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await theater(page);
  await open(page, 2);
  const film = page.getByRole("dialog");
  await expect(film).toBeVisible();
  const box = (sel: string) => film.locator(sel).boundingBox();
  const [video, bar] = [await box("video"), await box(".bh-bar")];
  expect(video!.height).toBeGreaterThan(150);
  expect(bar!.y + bar!.height).toBeLessThanOrEqual(360);
  await page.evaluate(() => (window as W).__film!.ended());
  // Every choice can be reached on the short screen.
  const last = film.locator(".bh-opt").last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
});
