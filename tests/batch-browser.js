import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const base = "http://127.0.0.1:" + process.env.STUDIO_PORT;
const cwd = process.env.STUDIO_TEST_CWD;
assert.match(cwd, /^data[\\/]ui-[a-zA-Z0-9]+$/);
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1320, height: 960 },
  });
  page.setDefaultTimeout(240000);
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) console.error(r.status(), r.url());
  });
  await page.goto(base + "/#production");
  const input = (name, text) => ({
    name,
    mimeType: "text/plain",
    buffer: Buffer.from(text),
  });
  const manifest = [1, 11, 21, 34, 103, 108, 150].map((n) => ({
    topic_id: n,
    series_id: Math.ceil(n / 10),
    title_vi: "Tập " + n,
    targets: n === 103 ? ["vi-wide", "en-tall"] : ["vi-wide"],
    script_vi: n === 150 ? "x".repeat(421) : "",
  }));
  await page.setInputFiles(
    "#batch-list",
    input("series.json", JSON.stringify(manifest)),
  );
  await page.waitForSelector("#counts:has-text('7 tập')", { timeout: 10000 });
  await page.setInputFiles("#batch-files", [
    input("001.vi.txt", "Vịt nổi trên mặt ao. Vịt ngừng chèo nhưng vẫn nổi."),
    input("011.vi.md", "Đàn kiến đi thành hàng. Chúng đi theo đường mòn."),
    input("021.vi.txt", "Cá chép bơi trong ao. Nó dừng bơi."),
    input("034.vi.txt", "Cây hút nước từ rễ. Nước di chuyển lên lá."),
    input(
      "103.vi.txt",
      "Sợi dây vắt qua ròng rọc. Kéo đầu dây xuống, vật đi lên.",
    ),
    input(
      "103.en.txt",
      "The rope passes over a pulley. Pull down on the rope and the load rises.",
    ),
    input("empty.txt", ""),
  ]);
  await page.waitForSelector("#file-errors:has-text('empty.txt')", {
    timeout: 10000,
  });
  await page.selectOption("[name=height]", "540");
  await page.selectOption("[name=quality]", "fast");
  await page.check("#batch-paused");
  await page.click("#batch-save");
  await page.waitForSelector("aside:has-text('Đã lưu')");
  await page.click("#batch-preview");
  await page.waitForSelector("#batch-report:has-text('6 phiên bản mới')", {
    timeout: 10000,
  });
  await page.screenshot({ path: "data/v4/episodes.png", fullPage: true });
  const created = page.waitForResponse((r) =>
    r.url().endsWith("/production/create"),
  );
  await page.click("#batch-start");
  const { batch, count } = await (await created).json();
  assert.equal(count, 6);
  const ep = batch.episodes;
  const job = ep[0].variants[0].job;
  console.log("batch", batch.id, "first", job);
  const block = path.join(cwd, "data", job);
  fs.writeFileSync(block, "intentional output directory conflict", {
    flag: "wx",
  });
  await page.waitForSelector("#items:has-text('Tạm dừng')");
  await page.click("[data-act=resume]:not([data-id])");
  await page.waitForSelector("#items:has-text('bị trùng')", { timeout: 20000 });
  fs.unlinkSync(block);
  await page.waitForSelector("#totals:has-text('5 / 6')");
  await page.screenshot({ path: "data/v4/queue-issue.png" });
  await page.click('[data-id="' + job + '"][data-act=retry]');
  await page.waitForSelector("#totals:has-text('6 / 6')");
  const download = page.waitForEvent("download");
  await page.click('a[download]:has-text("Báo cáo JSON")');
  const report = JSON.parse(
    fs.readFileSync(await (await download).path(), "utf8"),
  );
  assert.equal(report.done, 6);
  assert.equal(report.waiting, 1);
  assert.equal(report.errors, 1);
  assert.equal(report.calls, 0);
  assert.equal(report.items[0].rev, 2);
  fs.writeFileSync(
    "data/v4/batch-report.json",
    JSON.stringify(report, null, 2),
  );
  const masters = [];
  for (const item of report.items.filter((i) => i.output)) {
    const result = await page.request.get(base + item.output.report);
    const q = await result.json();
    assert.ok(
      q.decode &&
        q.coverage === 100 &&
        q.sha256 &&
        Math.abs(q.avDeltaMs) <= 100,
    );
    assert.ok((await page.request.get(base + item.output.movie)).ok());
    if (item.id === "103") masters.push(q.masterId);
    console.log(
      item.id,
      item.variant,
      q.duration,
      q.width,
      q.height,
      q.audioLevels,
    );
  }
  assert.equal(masters.length, 2);
  assert.equal(masters[0], masters[1]);
  await page.screenshot({ path: "data/v4/batch-done.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.click('a:has-text("Danh sách tập")');
  await page.click("#batch-preview");
  await page.waitForSelector("#batch-report:has-text('0 phiên bản mới')", {
    timeout: 10000,
  });
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
}
