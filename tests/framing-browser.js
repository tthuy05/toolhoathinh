import fs from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome", headless: true });
const site = "http://127.0.0.1:" + process.env.STUDIO_PORT;
try {
  const page = await b.newPage({ viewport: { width: 1320, height: 960 } });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto(site);
  await page.fill(
    "#script",
    "Khi vịt nổi yên, lực đẩy của nước cân bằng với trọng lực.",
  );
  await page.fill("[name=title]", "Cân bằng lực");
  await page.check("[name=portrait]");
  await page.click("#advanced summary");
  await page.fill("[name=safeBottom]", "8");
  await page.click("#make");
  await page.waitForURL(/#job/);
  await page.waitForSelector("video");
  const video = page.locator("video");
  await video.evaluate(async (v) => {
    v.muted = true;
    await v.play();
  });
  await page.waitForFunction(
    () => document.querySelector("video").currentTime > 0.75,
  );
  await video.evaluate((v) => v.pause());
  const id = page.url().split("/").at(-1);
  const job = await (await page.request.get(site + "/api/jobs/" + id)).json();
  assert.equal(job.status, "done");
  assert.equal(job.o.safeBottom, 8);
  const [shot] = await (
    await page.request.get(site + "/file/" + id + "/1/timeline.json")
  ).json();
  assert.equal(shot.graph.focus, "duck@1");
  fs.mkdirSync("data/v4/framing", { recursive: true });
  await video.screenshot({ path: "data/v4/framing/browser.png" });
  assert.deepEqual(errors, []);
  console.log("PASS", id, shot.graph.safe);
} finally {
  await b.close();
}
