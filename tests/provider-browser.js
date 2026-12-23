import { chromium } from "playwright";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const base = "http://127.0.0.1:" + process.env.STUDIO_PORT;
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1350, height: 980 },
  });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith("blob:"))
      errors.push("outbound");
  });
  await page.goto(base);
  assert.equal(await page.inputValue("[name=mode]"), "local");
  await page.goto(base + "/#settings");
  const fake = randomUUID();
  assert.equal(await page.getAttribute("#session-key", "type"), "password");
  await page.fill("#session-key", fake);
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/provider/key") && r.ok()),
    page.click("#replace-key"),
  ]);
  await page.waitForSelector("text=đã có ·");
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/provider/on") && r.ok()),
    page.click("[name=enabled]"),
  ]);
  await page.waitForSelector("#mode:has-text('API')");
  await page.goto(base + "/#new");
  await page.fill("#script", "Vịt nổi trên mặt ao. Một bộ cộng hưởng.");
  await page.click("#advanced summary");
  await page.selectOption("[name=mode]", "hybrid");
  for (const [k, v] of Object.entries({
    model: "offline-test",
    max: "2",
    budget: "1",
    input: "2",
    output: "4",
    date: "2026-01-01",
  }))
    await page.fill("[name=" + k + "]", v);
  assert.ok(await page.isDisabled("[name=allow]"));
  await page.click("#quote");
  await page.waitForSelector("#estimate:has-text('1 câu')");
  await page.check("[name=allow]");
  await page.fill("#script", "Một câu khác.");
  assert.ok(
    !(await page.isChecked("[name=allow]")) &&
      (await page.isDisabled("[name=allow]")),
  );
  await page.selectOption("[name=language]", "en");
  assert.equal(await page.inputValue("[name=mode]"), "local");
  await page.fill(
    "#script",
    "Vịt nổi trên mặt ao. Một con ong và một con bướm.",
  );
  await page.selectOption("[name=language]", "vi");
  await page.selectOption("[name=mode]", "hybrid");
  for (const [k, v] of Object.entries({
    model: "offline-test",
    max: "2",
    budget: "1",
    input: "2",
    output: "4",
    date: "2026-01-01",
  }))
    await page.fill("[name=" + k + "]", v);
  await page.click("#quote");
  await page.waitForSelector("#estimate:has-text('1 câu')");
  await page.check("[name=allow]");
  await page.click("#make");
  await page.waitForURL(/#job/);
  await page.waitForSelector("video", { timeout: 60000 });
  const job = await (
    await page.request.get(base + "/api/jobs/" + page.url().split("/").at(-1))
  ).json();
  assert.equal(job.usage.length, 1);
  assert.equal(job.usage[0].shot, 2);
  assert.equal(job.usage[0].input, 220);
  assert.ok(job.history[0].qa.decode);
  const qa = job.history[0].qa;
  assert.equal(qa.profile, "standard");
  assert.equal(qa.coverage, 100);
  assert.ok(qa.visual.visualCoverage > 0 && qa.visual.visualCoverage < 100);
  assert.ok(qa.audioLevels.lufs < 0 && qa.audioLevels.truePeakDb < 0);
  const dir = base + "/file/" + job.id + "/1/";
  const evidence = await (await page.request.get(dir + "evidence.json")).json();
  assert.ok(evidence.shots[1].missing.includes("bee"));
  assert.equal(evidence.shots[1].status, "review");
  assert.ok((await page.request.get(dir + "motion-1.jpg")).ok());
  await page.click(".refresh-shot[data-index='1']");
  await page.waitForFunction(
    () => document.querySelector("video")?.src.includes("/2/"),
    null,
    { timeout: 60000 },
  );
  const next = await (
    await page.request.get(base + "/api/jobs/" + job.id)
  ).json();
  assert.equal(next.history[0].qa.hits, 1);
  assert.equal(next.history.length, 2);
  assert.ok((await page.request.get(dir + "film.mp4")).ok());
  assert.equal(job.board.shots[1].exhibit.id, "butterfly");
  assert.ok(!JSON.stringify(job).includes(fake));
  await page.click("#clean");
  await page.click("#pin-cache");
  await page.waitForSelector("#clean:has-text('đã ghim')");
  await page.click("#clean");
  assert.equal(await page.locator("#plan-cache").count(), 0);
  await page.click("#pin-cache");
  await page.waitForSelector("#clean:not(:has-text('đã ghim'))");
  await page.click("#clean");
  await page.fill("#cache-days", "0");
  await page.click("#plan-cache");
  await page.waitForSelector("#cache-result:has-text('Không có')");
  await page.uncheck("#cache-keep");
  await page.click("#plan-cache");
  page.once("dialog", (d) => d.accept());
  await page.click("#confirm-cache");
  await page.waitForSelector("#clean:has-text('0.0 MB')");
  const cleaned = await (
    await page.request.get(base + "/api/jobs/" + job.id)
  ).json();
  assert.equal(cleaned.cacheBytes, 0);
  assert.deepEqual(cleaned.usage, next.usage);
  assert.ok((await page.request.get(dir + "film.mp4")).ok());
  await page.goto(base + "/#settings");
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/provider/key") && r.ok()),
    page.click("#forget-key"),
  ]);
  const cfg = await (await page.request.get(base + "/api/config")).json();
  assert.equal(cfg.key, false);
  assert.ok(
    !JSON.stringify([
      cfg,
      await page.context().storageState(),
      await page.content(),
    ]).includes(fake),
  );
  await page.reload();
  await page.goto(base + "/#new");
  assert.equal(
    await page.locator("[name=mode] option[value=hybrid]").count(),
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS Local default, ephemeral credentials, quote, consent reset, no external browser request",
  );
} finally {
  await browser.close();
}
