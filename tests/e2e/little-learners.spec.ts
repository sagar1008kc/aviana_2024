import { test, expect } from "@playwright/test";

test("Little Learners: first in the top bar on desktop, the big middle button on phones; opens its games", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/");
  // The navigation link (the home page also has a big Little Learners card).
  const link = page.getByRole("navigation", { name: "Main" }).filter({ visible: true }).getByRole("link", { name: "Little Learners" });
  await expect(link).toHaveCount(1);
  if (info.project.name === "mobile") {
    // The middle of the five bottom-bar items, raised above the others and big enough for small fingers.
    const items = page.getByRole("navigation", { name: "Main" }).filter({ visible: true }).getByRole("link");
    await expect(items).toHaveCount(5);
    await expect(items.nth(2)).toHaveText(/Little Learners/);
    const box = (await link.locator("span").first().boundingBox())!; // the round button
    const home = (await items.nth(0).boundingBox())!;
    expect(box.y).toBeLessThan(home.y);
    expect(box.width).toBeGreaterThanOrEqual(56);
  } else {
    // Straight after Home in the top bar.
    const links = page.getByRole("navigation", { name: "Main" }).filter({ visible: true }).getByRole("link");
    await expect(links.nth(0)).toHaveText(/Home/);
    await expect(links.nth(1)).toHaveText(/Little Learners/);
  }
  await link.click();

  await expect(page).toHaveURL(/\/little-learners\/$/);
  await expect(page).toHaveTitle(/Little Learners/);
  await expect(page.locator("#game canvas")).toBeVisible();
  await page.waitForFunction(() => {
    const g = (window as unknown as { __game?: { scene: { isActive(k: string): boolean } } }).__game;
    return !!g && g.scene.isActive("Hub");
  }, undefined, { timeout: 30_000 });
  expect(errors).toEqual([]);
});

test("Little Learners: age picker first, then every game opens at every level without errors", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/little-learners/");
  type G = { scene: { isActive(k: string): boolean; getScene(k: string): { children: { list: { type: string; input?: unknown; width: number; x: number; y: number }[] } }; getScenes(a: boolean): { scene: { key: string } }[]; stop(k: string): void; start(k: string): void }; scale: { zoom: number } };
  type W = Window & { __game?: G; __llSave?: { age: string; progress: Record<string, { level: number; round: number }> } };
  await page.waitForFunction(() => !!(window as W).__game?.scene.isActive("Hub"), undefined, { timeout: 30_000 });

  // Two big age cards in the middle of the screen; tap "Big · 6–10" (the second).
  const big = await page.evaluate(() => {
    const g = (window as W).__game!;
    const cards = g.scene.getScene("Hub").children.list.filter((o) => o.type === "Container" && o.input && o.width > 200);
    const c = cards[cards.length - 1];
    return { n: cards.length, x: c.x * g.scale.zoom, y: c.y * g.scale.zoom };
  });
  expect(big.n).toBe(2);
  // Under heavy load the very first tap can land before the game is listening, so tap again until it takes.
  await expect(async () => {
    await page.mouse.click(big.x, big.y);
    expect(await page.evaluate(() => (window as W).__llSave!.age)).toBe("big");
  }).toPass({ timeout: 15_000, intervals: [500, 1000, 1500] });

  // Big explorers pick who they are and type their name.
  const name = page.getByRole("textbox", { name: "Your name" });
  await expect(name).toBeVisible();
  const girl = await page.evaluate(() => {
    const g = (window as W).__game!;
    const cards = g.scene.getScene("Hub").children.list.filter((o) => o.type === "Container" && o.input && o.width > 120 && (o as unknown as { height: number }).height > 120);
    const c = cards.sort((a, b) => a.x - b.x)[cards.length - 1];
    return { n: cards.length, x: c.x * g.scale.zoom, y: c.y * g.scale.zoom };
  });
  expect(girl.n).toBe(2);
  await page.mouse.click(girl.x, girl.y);
  // Tapping the name box must not count as a tap on the game behind it (it used to press "Let's play!").
  if (info.project.name === "mobile") await name.tap();
  else await name.click();
  await page.waitForTimeout(300);
  await expect(name).toBeVisible();
  // Phones and tablets: the box moves to the top before the keyboard opens, and the keyboard shrinking the window must
  // not redraw or jump the game. Computers have no on-screen keyboard and keep the full layout.
  const vp = page.viewportSize()!;
  const canvasH = await page.evaluate(() => (window as unknown as { __game: { scale: { height: number } } }).__game.scale.height);
  if (info.project.name === "mobile") {
    await page.setViewportSize({ width: vp.width, height: Math.round(vp.height * 0.5) });
    await page.waitForTimeout(500);
    const r = (await name.boundingBox())!;
    expect(r.y + r.height).toBeLessThan(vp.height * 0.5);
    expect(await page.evaluate(() => (window as unknown as { __game: { scale: { height: number } } }).__game.scale.height)).toBe(canvasH);
    await page.setViewportSize(vp);
  } else {
    const r = (await name.boundingBox())!;
    expect(r.y + r.height).toBeLessThan(vp.height);
  }
  expect(await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))).toBe("Your name");
  await name.fill("Aviana");
  await name.press("Enter");
  await expect(name).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __llSave: { player?: unknown } }).__llSave.player)).toEqual({ kind: "girl", name: "Aviana" });
  // Now the game cards are shown: seven, plus Brave Heart Theater for big explorers.
  await expect.poll(() => page.evaluate(() => (window as W).__game!.scene.getScene("Hub").children.list.filter((o) => o.type === "Container" && o.input && o.width > 100).length)).toBeGreaterThanOrEqual(8);

  // Brave Heart Theater (the animated version; the videos have their own tests): every story opens;
  // one plays through its choice, lesson and practice to the reward.
  type St = { mode: string; beat: number; startEpisode(i: number, animated?: boolean): void; skipBeat(good?: boolean): void; finishPractice(): void; startPractice(): void };
  await page.evaluate(() => {
    const g = (window as W).__game!;
    for (const s of g.scene.getScenes(true)) g.scene.stop(s.scene.key);
    g.scene.start("Stories");
  });
  await page.waitForFunction(() => (window as W).__game!.scene.isActive("Stories"));
  for (let i = 0; i < 10; i++) {
    await page.evaluate((i) => {
      const s = (window as W).__game!.scene.getScene("Stories") as unknown as St;
      s.startEpisode(i, true);
      s.skipBeat();
      s.skipBeat();
      s.skipBeat();
    }, i);
    await page.waitForTimeout(250);
  }
  const before = await page.evaluate(() => (window as unknown as { __llSave: { stars: number } }).__llSave.stars);
  await page.evaluate(() => ((window as W).__game!.scene.getScene("Stories") as unknown as St).startEpisode(0, true));
  // Skip through the story, answering the choice well; the good answer's reason is said before it goes on.
  await expect.poll(() => page.evaluate(() => {
    const s = (window as W).__game!.scene.getScene("Stories") as unknown as St;
    if (s.mode === "choice") s.skipBeat(true);
    else if (s.mode === "play") s.skipBeat();
    return s.mode;
  }), { timeout: 25_000, intervals: [100] }).toBe("end");
  await page.evaluate(() => {
    const s = (window as W).__game!.scene.getScene("Stories") as unknown as St;
    s.startPractice();
    s.finishPractice();
  });
  expect(await page.evaluate(() => ((window as W).__game!.scene.getScene("Stories") as unknown as St).mode)).toBe("done");
  expect(await page.evaluate(() => (window as unknown as { __llSave: { stars: number } }).__llSave.stars)).toBeGreaterThan(before);

  // Big explorers' Magic Meadow has helping quests: the first one asks you to help a friend with a feeling.
  await page.evaluate(() => {
    const w = window as unknown as W & { __llSave: { quests: number } };
    w.__llSave.quests = 0;
    const g = w.__game!;
    for (const s of g.scene.getScenes(true)) g.scene.stop(s.scene.key);
    g.scene.start("Sky");
    g.scene.start("World");
    g.scene.start("UI");
  });
  await page.waitForFunction(() => (window as W).__game!.scene.isActive("UI"));
  // Ask for the first quest now rather than waiting for the welcome to finish (the game clock runs slowly on CI).
  type Ui = { qm: { quest?: { kind: string } | null }; nextQuest(): void };
  const first = await page.evaluate(() => {
    const ui = (window as W).__game!.scene.getScene("UI") as unknown as Ui;
    if (!ui.qm.quest) ui.nextQuest();
    return ui.qm.quest?.kind;
  });
  expect(first).toBe("feel");
  await page.evaluate(() => ((window as W).__game!.scene.getScene("UI") as unknown as { openHelp(): void }).openHelp());
  await page.waitForTimeout(300);

  for (const age of ["little", "big"]) {
    for (const key of ["Bubbles", "Orchard", "Memory", "Spell", "Patterns", "Clock"]) {
      for (const level of [0, 5, 9]) {
        await page.evaluate(([key, age, level]) => {
          const w = window as W;
          const g = w.__game!;
          w.__llSave!.age = age as string;
          w.__llSave!.progress[`${key}:${age}`] = { level: level as number, round: 0 };
          for (const s of g.scene.getScenes(true)) g.scene.stop(s.scene.key);
          g.scene.start(key as string);
        }, [key, age, level] as const);
        await page.waitForFunction((k) => (window as W).__game!.scene.isActive(k), key);
        await page.waitForTimeout(150);
      }
    }
  }
  expect(errors).toEqual([]);
});

test("little learners awards: a sample first, then a printable award once earned", async ({ page }) => {
  await page.goto("/certificates/little-learners/");
  await expect(page.getByRole("heading", { name: "Certify today with Avianaa!" })).toBeVisible();
  await expect(page.getByText("Awards to earn")).toBeVisible();
  await page.evaluate(() => localStorage.setItem("avianaa-little-learners-v1", JSON.stringify({
    stars: 20, quests: 0, music: false, age: "big", played: {}, progress: {}, player: { kind: "girl", name: "Aviana" },
    wins: { "Orchard:big": { count: 2, top: 2, at: Date.parse("2026-12-24T12:00:00Z") }, "Clock:big": { count: 1, top: 1 } },
  })));
  await page.reload();
  await expect(page.getByRole("heading", { name: "You earned 1 award!" })).toBeVisible();
  const cert = page.locator(".certificate");
  await expect(cert.getByText("Little Learners Award")).toBeVisible();
  await expect(cert.getByText("Aviana", { exact: true })).toBeVisible();
  await expect(cert.getByText(/Apple Orchard/)).toBeVisible();
  await expect(cert.getByText(/a learning celebration, not an official record/)).toBeVisible();
  await expect(page.getByText("1 of 2 levels finished")).toBeVisible();
  // The name can be changed for printing.
  await page.getByLabel(/Name on the award/).fill("Aviyan");
  await expect(cert.getByText("Aviyan", { exact: true })).toBeVisible();
});

test("Little Learners: redrawing after a resize does not leave the old screen behind in memory", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  type G = { textures: { list: object }; scene: { isActive(k: string): boolean; getScene(k: string): { children: { list: unknown[] } }; getScenes(a: boolean): { scene: { key: string } }[]; stop(k: string): void; start(k: string): void } };
  type W = Window & { __game?: G };
  await page.goto("/little-learners/");
  await page.evaluate(() => localStorage.setItem("avianaa-little-learners-v1", JSON.stringify({
    stars: 0, quests: 0, music: false, age: "big", played: {}, progress: {}, player: { kind: "girl", name: "Aviana" },
  })));
  await page.reload();
  await page.waitForFunction(() => !!(window as W).__game?.scene.isActive("Hub"), undefined, { timeout: 30_000 });
  const vp = page.viewportSize()!;
  const counts = () => page.evaluate(() => {
    const g = (window as W).__game!;
    const key = g.scene.getScenes(true)[0].scene.key;
    return { textures: Object.keys(g.textures.list).length, objects: g.scene.getScene(key).children.list.length };
  });
  // Resize back and forth; the screen redraws each time. Only textures alive before the loop may remain.
  const wobble = async () => {
    for (let i = 0; i < 20; i++) {
      await page.setViewportSize({ width: vp.width + (i % 2 ? 0 : 40), height: vp.height - (i % 2 ? 0 : 30) });
      await page.waitForTimeout(60);
    }
    await page.setViewportSize(vp);
    await page.waitForTimeout(300);
  };
  for (const key of ["Hub", "Orchard", "Stories"]) {
    if (key !== "Hub") {
      await page.evaluate((k) => {
        const g = (window as W).__game!;
        for (const s of g.scene.getScenes(true)) g.scene.stop(s.scene.key);
        g.scene.start(k);
      }, key);
      await page.waitForFunction((k) => (window as W).__game!.scene.isActive(k), key);
      await page.waitForTimeout(500);
    }
    await wobble(); // the first redraws can load a few shared pictures once
    const before = await counts();
    await wobble();
    const after = await counts();
    expect(after.textures, `${key} textures`).toBeLessThanOrEqual(before.textures + 2);
    expect(after.objects, `${key} objects`).toBeLessThanOrEqual(before.objects + 5);
  }
  expect(errors).toEqual([]);
});
