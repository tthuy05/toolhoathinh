import { chromium } from "playwright";
import assert from "node:assert/strict";
const site = "http://127.0.0.1:" + process.env.STUDIO_PORT;
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(site);
  await page.selectOption("[name=language]", "en");
  assert.equal(await page.inputValue("[name=rate]"), "152");
  assert.match(await page.innerText(".voice-note"), /Bryce/);
  await page.fill(
    "#script",
    "A fixed pulley guides the rope. The pulley turns as the load rises.",
  );
  const sample = page.waitForResponse((r) => r.url().endsWith("/api/voice"));
  await page.click("#test");
  const r = await sample;
  assert.equal(r.status(), 200);
  assert.equal(r.request().postDataJSON().voice, "en-piper-bryce");
  assert.ok((await r.body()).length > 12000);
  await page.click("#make");
  await page.waitForURL(/#job/);
  await page.waitForSelector("video");
  const id = page.url().split("/").at(-1);
  const job = await (await page.request.get(site + "/api/jobs/" + id)).json();
  assert.equal(job.status, "done");
  assert.equal(job.history[0].qa.locale, "en");
  assert.equal(job.history[0].qa.voice, "en-piper-bryce");
  assert.equal(job.usage.length, 0);
  assert.deepEqual(errors, []);
  await page.screenshot({ path: "data/v4/bryce-browser.png" });
  console.log("PASS", job.history[0].qa.duration, id);
} finally {
  await browser.close();
}
