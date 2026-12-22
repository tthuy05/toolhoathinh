// End-to-end smoke against a running local studio. Creates one sample project.
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const port = Number(process.env.STUDIO_PORT || 4173),
  site = "http://127.0.0.1:" + port;
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1320, height: 930 },
  });
  page.setDefaultTimeout(240000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto(site);
  assert.equal(await page.inputValue("[name=preset]"), "knowledge");
  assert.equal(await page.inputValue("[name=mode]"), "local");
  const script = fs.readFileSync("fixtures/knowledge/A.txt", "utf8").trim();
  await page.setInputFiles("#file", {
    name: "A.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(script),
  });
  await page.waitForFunction(() =>
    document.querySelector("#script").value.includes("Ông lão"),
  );
  assert.equal((await page.inputValue("#script")).trim(), script);
  await page.fill("[name=title]", "Quyển sách trong sân · V3");
  await page.click("#saveVoice");
  await page.screenshot({ path: "data/knowledge-create.png", fullPage: true });
  const preview = page.waitForResponse((r) => r.url().endsWith("/api/voice"));
  await page.click("#test");
  const audio = await preview;
  assert.equal(audio.status(), 200);
  assert.ok((await audio.body()).length > 10000);
  await page.click("#make");
  await page.waitForURL(/#job/);
  const id = page.url().split("/").at(-1);
  console.log("Created", page.url());
  await page.waitForSelector("video");
  await page.locator("video").evaluate(async (v) => {
    v.muted = true;
    await v.play();
  });
  await page.waitForFunction(
    () => document.querySelector("video")?.currentTime > 0.45,
  );
  await page.click("#quality summary");
  const job = await (await page.request.get(site + "/api/jobs/" + id)).json();
  assert.equal(job.status, "done");
  assert.equal(job.usage.length, 0);
  assert.equal(job.history[0].qa.coverage, 100);
  assert.equal(job.o.narrator, "vi-piper-2");
  assert.equal(await page.locator(".shot").count(), 8);
  await page.screenshot({ path: "data/knowledge-result.png" });
  for (const file of [
    "quality.json",
    "frames.jpg",
    "film.srt",
    "timeline.json",
  ]) {
    assert.equal(
      (await page.request.get(site + "/file/" + id + "/1/" + file)).status(),
      200,
    );
  }
  await page.click("#copy");
  assert.equal(await page.inputValue("[name=preset]"), "knowledge");
  assert.equal(await page.locator("[name=rate]").getAttribute("readonly"), "");
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.click('nav a[href="#assets"]');
  await page.selectOption("[name=kind]", "Hình kiến thức");
  assert.equal(await page.locator(".cards img").count(), 3);
  assert.deepEqual(errors, []);
  console.log(
    "PASS MD, preview, one click, playback, report, editor, series, mobile and library",
    id,
  );
} finally {
  await browser.close();
}
