import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = "http://127.0.0.1:" + process.env.STUDIO_PORT;
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1320, height: 920 },
  });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto(base);
  await page.fill(
    "#script",
    "Một con vịt nổi trên mặt ao. Viên đá chìm xuống nước.",
  );
  await page.fill("[name=title]", "Cùng nhìn mặt ao");
  await page.selectOption("[name=height]", "540");
  await page.click("#make");
  await page.waitForSelector("video");
  await page.click(".publication summary");
  await page.fill("#publication-title", "Vịt và đá trên ao");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.click("#copy-title");
  await page.waitForSelector("aside:has-text('Đã sao chép')");
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    "Vịt và đá trên ao",
  );
  await page.fill("#sources", "https://example.org/pond");
  await page.fill("#credits", "Minh họa thử");
  await page.click("#copy-description");
  await page.waitForFunction(async () =>
    (await navigator.clipboard.readText()).includes("Minh họa thử"),
  );
  await page.click("#choose-cover");
  await page.waitForSelector("#covers img");
  await page
    .locator("#covers img")
    .evaluateAll((list) => Promise.all(list.map((img) => img.decode())));
  assert.ok((await page.locator("#covers img").count()) >= 2);
  await page.locator("#covers input").nth(1).check();
  await page.click("#pack");
  await page.waitForSelector("#packets article");
  const packet = page.locator("#packets article").first();
  const get = async (name) => {
    const a = packet.locator('a[download][href$="' + name + '"]');
    const wait = page.waitForEvent("download");
    await a.click();
    const d = await wait;
    assert.equal(d.suggestedFilename(), name);
    return fs.readFileSync(await d.path());
  };
  const manifest = JSON.parse(await get("project-manifest.json"));
  assert.equal(manifest.title, "Vịt và đá trên ao");
  assert.equal(manifest.cover.rank, 1);
  const metadata = JSON.parse(await get("metadata.json"));
  assert.equal(metadata.credits, "Minh họa thử");
  assert.deepEqual(metadata.sources, ["https://example.org/pond"]);
  assert.equal(
    (await get("title-description.txt")).toString().trim(),
    metadata.title +
      "\n\n" +
      (await page.evaluate(() => navigator.clipboard.readText())).replaceAll(
        "\r\n",
        "\n",
      ),
  );
  const image = await get(manifest.cover.picture);
  assert.equal(image.readUInt32BE(16), 1280);
  assert.equal(image.readUInt32BE(20), 720);
  assert.equal(
    (await get("film.mp4")).length,
    manifest.files["film.mp4"].bytes,
  );
  const url = await packet.locator('a[href$="film.mp4"]').getAttribute("href");
  assert.equal(
    (
      await page.request.get(base + url.replace("film.mp4", "timeline.json"))
    ).status(),
    404,
  );
  await page.click("#pack");
  await page.waitForSelector("#packets article:nth-child(2)");
  assert.notEqual(
    url,
    await packet.locator('a[href$="film.mp4"]').getAttribute("href"),
  );
  await page.reload();
  await page.click(".publication summary");
  assert.equal(await page.locator("#packets article").count(), 2);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log("PASS", url);
} finally {
  await browser.close();
}
