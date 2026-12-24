import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

type Q = { id: string; answer: Record<string, unknown> & { kind: string } };
const bank: { questions: Q[] } = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../src/content/banks/math-grade-1.json"), "utf8"));

function correct(q: Q) {
  const a = q.answer as unknown as Record<string, never>;
  switch (q.answer.kind) {
    case "option": return { kind: "option", optionId: a.optionId };
    case "options": return { kind: "options", optionIds: a.optionIds };
    case "boolean": return { kind: "boolean", value: a.value };
    case "text": return { kind: "text", value: (a.accepted as string[])[0] };
    case "number": return { kind: "number", value: String(a.value) };
    case "ordering": return { kind: "ordering", order: a.order };
    default: return null;
  }
}

/** Edit the stored attempt directly in IndexedDB (simulates a learner's saved state). */
async function patchAttempt(page: Page, patch: (a: Record<string, unknown>) => void, fnSrc: string, payload: unknown) {
  void patch;
  const id = new URL(page.url()).searchParams.get("id")!;
  await page.evaluate(async ({ id, fnSrc, payload }) => {
    const fn = new Function("a", "payload", fnSrc);
    const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open("avianaa"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const a = await new Promise<Record<string, unknown>>((res) => { const r = db.transaction("attempts").objectStore("attempts").get(id); r.onsuccess = () => res(r.result); });
    fn(a, payload);
    await new Promise((res) => { const tx = db.transaction("attempts", "readwrite"); tx.objectStore("attempts").put(a); tx.oncomplete = res; });
    db.close();
  }, { id, fnSrc, payload });
}

async function startChallenge(page: Page) {
  await page.goto("/quest/briefing/?subject=math&grade=1");
  await page.getByLabel(/and I'm ready/).check();
  await page.getByRole("button", { name: /Start Level Challenge/ }).click();
  await expect(page).toHaveURL(/\/quest\/play\/\?id=att_/);
  await expect(page.getByRole("button", { name: /Question 1 of 35/ })).toBeVisible();
}

test("passing a level awards a printable certificate", async ({ page }) => {
  await page.goto("/settings/");
  await page.getByLabel("What is 7 × 8?").fill("56");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel(/Name shown on certificates/).fill("Aviana");
  await page.getByRole("button", { name: "Save learner settings" }).click();
  await expect(page.getByText("✓ Saved")).toBeVisible();

  await startChallenge(page);
  const answers = Object.fromEntries(bank.questions.map((q) => [q.id, correct(q)]));
  await patchAttempt(page, () => {}, "a.responses = Object.fromEntries(a.questionIds.map((id) => [id, payload[id]]));", answers);
  page.once("dialog", (d) => d.accept());
  await page.reload();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "35");
  await page.getByRole("button", { name: /Question 1 of 35/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Review & submit/ }).click();
  await page.getByRole("button", { name: /Submit challenge/ }).click();
  await page.getByRole("button", { name: "Yes, submit" }).click();

  await expect(page.getByRole("heading", { name: "Level complete!" })).toBeVisible();
  await expect(page.getByText("100%").first()).toBeVisible();
  await page.getByRole("link", { name: "View certificate" }).click();
  await expect(page.getByText("Certificate of Achievement")).toBeVisible();
  await expect(page.getByText("Aviana", { exact: true })).toBeVisible();
  await expect(page.getByText(/Mathematics · Level 1/i)).toBeVisible();
  await expect(page.getByText(/Counted, read and compared numbers/)).toBeVisible();
  await expect(page.getByText(/AVY-MTH-L01-[A-Z2-9]{6}/)).toBeVisible();
  await expect(page.getByText(/a learning celebration, not an official record/)).toBeVisible();

  await page.goto("/progress/");
  await expect(page.getByRole("link", { name: /Level 1 · Math/ })).toBeVisible();
  await page.goto("/quest/?subject=math");
  await expect(page.getByText("Done").first()).toBeVisible();
});

test("when time runs out while away, saved answers are submitted", async ({ page }) => {
  await startChallenge(page);
  await page.locator('main input[inputmode], input[type="radio"]').first().evaluate(() => {});
  await patchAttempt(page, () => {}, "a.startedAt = Date.now() - a.timeLimitMs - 60000; a.responses[a.questionIds[0]] = { kind: 'number', value: '3' };", null);
  page.once("dialog", (d) => d.accept());
  await page.reload();
  await expect(page.getByRole("heading", { name: /Time's up/ })).toBeVisible();
  await expect(page.getByText(/the 1 answer you gave/)).toBeVisible();
  await page.getByRole("link", { name: "See my results" }).click();
  await expect(page.getByText(/Time ran out, so we submitted/)).toBeVisible();
});
