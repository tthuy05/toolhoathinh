import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:" + process.env.STUDIO_PORT);
  await page.click("#story-tool summary");
  await page.fill("#story-topic", "Vì sao cầu vồng có nhiều màu?");
  await page.click("#story-generate");
  await page.waitForFunction(() =>
    document.querySelector("#script").value.includes("cầu vồng"),
  );
  assert.match(await page.textContent("#story-score"), /100/);
  await page.click("#make");
  await page.waitForURL(/#job/);
  const id = page.url().split("/").at(-1);
  const j = await (
    await page.request.get(
      "http://127.0.0.1:" + process.env.STUDIO_PORT + "/api/jobs/" + id,
    )
  ).json();
  assert.ok(j.board.story.score.total >= 85);
  assert.deepEqual(errors, []);
  console.log("OK story authoring on Chrome");
} finally {
  await browser.close();
}
