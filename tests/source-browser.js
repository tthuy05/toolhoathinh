import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:" + process.env.STUDIO_PORT;
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1340, height: 970 },
  });
  page.setDefaultTimeout(75000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  const source = "Why does the duck float?\r\n\r\nIt moves through the water.";
  await page.setInputFiles("#file", {
    name: "ducks.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("\ufeff" + source),
  });
  await page.waitForSelector(".voice-note:has-text('Bryce')");
  assert.equal(await page.inputValue("[name=rate]"), "152");
  assert.equal(await page.inputValue("[name=language]"), "auto");
  await page.click("#source-preview summary");
  await page.waitForSelector("#source-lines article");
  assert.equal(await page.locator("#source-lines article").count(), 2);
  assert.ok(
    (await page.innerText("#source-lines")).includes(
      source.indexOf("It") + "–" + source.length,
    ),
  );
  await page.screenshot({ path: "data/v4/source-en.png", fullPage: true });
  await page.click("#lexicon summary");
  await page.fill("#pronounce-en", "duck = mallard");
  assert.match(await page.innerText("#source-lines"), /mallard/);
  await page.fill("#pronounce-en", "duck = mallard\nduck = duplicate");
  assert.ok(
    await page.locator("#pronounce-en").evaluate((e) => !e.validity.valid),
  );
  await page.fill("#pronounce-en", "duck = duck");
  await page.fill("#pronounce-vi", "cm = xen ti mét");
  await page.fill("#script", "Nước trong lọ cao 2,5 cm.\nTại sao?");
  await page.waitForSelector(".voice-note:has-text('Quang Huy')");
  assert.match(await page.innerText("#source-lines"), /2 phẩy 5 xen ti mét/);
  await page.selectOption("[name=language]", "vi");
  await page.fill("#script", source);
  assert.match(await page.innerText(".voice-note"), /Quang Huy/);
  await page.selectOption("[name=language]", "auto");
  await page.setInputFiles("#file", {
    name: "another.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(source),
  });
  await page.waitForFunction(
    () => document.querySelector("[name=title]").value === "another",
  );
  await page.click("#make");
  await page.waitForURL(/#job/);
  await page.waitForSelector("video");
  const job = await (
    await page.request.get(base + "/api/jobs/" + page.url().split("/").at(-1))
  ).json();
  assert.equal(job.o.script, source);
  assert.deepEqual(job.o.pronunciation, { duck: "duck" });
  assert.ok(job.board.shots[0].text.includes("duck"));
  assert.equal(job.o.narrator, "en-piper-bryce");
  assert.equal(job.status, "done");
  assert.deepEqual(errors, []);
  console.log("PASS", job.history[0].qa.duration);
} finally {
  await browser.close();
}
