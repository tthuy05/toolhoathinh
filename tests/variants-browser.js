import fs from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:" + process.env.STUDIO_PORT;
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1260, height: 960 },
  });
  const errors = [];
  page.setDefaultTimeout(200000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (![200, 206, 304].includes(r.status()))
      errors.push([r.status(), r.url()]);
  });
  await page.goto(base);
  await page.fill(
    "#script",
    fs.readFileSync("fixtures/knowledge/lift.vi.txt", "utf8"),
  );
  await page.click("#lexicon summary");
  await page.fill("#pronounce-en", "rope = rope");
  await page.fill("#pronounce-vi", "dây = dây");
  await page.click("#variants summary");
  await page.check('#variants [value="en-tall"]');
  await page.setInputFiles("#peer-file", "fixtures/knowledge/lift.en.txt");
  await page.waitForFunction(() =>
    document.querySelector("#english").value.includes("rope"),
  );
  await page.click("#review-variants");
  await page.waitForSelector("#mapping article");
  assert.equal(await page.locator("#mapping article").count(), 2);
  await page.screenshot({ path: "data/v4/variants-form.png", fullPage: true });
  const pending = page.waitForResponse((r) =>
    r.url().endsWith("/variants/create"),
  );
  await page.click("#create-variants");
  const r = await pending;
  if (!r.ok()) throw Error(await r.text());
  const { ids } = await r.json();
  assert.equal(ids.length, 2);
  console.log("jobs", ids);
  await page.waitForSelector("#editions a[download]");
  await page.waitForFunction(
    () => document.querySelectorAll("#editions a[download]").length === 6,
  );
  const masters = new Set();
  for (const id of ids) {
    const j = await (await page.request.get(base + "/api/jobs/" + id)).json();
    assert.equal(j.status, "done");
    assert.equal(j.usage.length, 0);
    masters.add(j.board.master.id);
    assert.deepEqual(
      j.o.pronunciation,
      j.o.language === "vi" ? { dây: "dây" } : { rope: "rope" },
    );
    const q = j.history[0].qa;
    assert.equal(q.decode, true);
    const url = base + "/file/" + id + "/1/film.";
    const vtt = await (await page.request.get(url + "vtt")).text();
    assert.match(vtt, /^WEBVTT\n\n1\n00:00:00.000 -->/);
    assert.equal((await page.request.get(url + "srt")).status(), 200);
    console.log(j.variant, q.duration, q.width, q.height);
  }
  assert.equal(masters.size, 1);
  const event = page.waitForEvent("download");
  await page.locator('#editions a[download$="en-tall-r1.mp4"]').click();
  const download = await event;
  assert.equal(await download.failure(), null);
  assert.ok(fs.statSync(await download.path()).size > 10000);
  await page.screenshot({ path: "data/v4/variants-ready.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
}
