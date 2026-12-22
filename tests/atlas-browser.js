import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 880 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto("http://127.0.0.1:" + process.env.STUDIO_PORT + "/#assets");
  await page.waitForSelector(".viet img");
  assert.equal(await page.locator(".viet img").count(), 20);
  const filter = page.locator("[name=kind]");
  const groups = await filter.locator("option").allTextContents();
  for (const group of groups.filter((n) => n.startsWith("V4"))) {
    await filter.selectOption({ label: group });
    const images = page.locator(".viet img");
    assert.ok(await images.count());
    await images.evaluateAll((list) =>
      Promise.all(
        list.map(async (img) => {
          img.loading = "eager";
          await img.decode();
          if (img.naturalWidth !== 384) throw Error("Sai kích thước");
        }),
      ),
    );
  }
  assert.equal(groups.filter((n) => n.startsWith("V4")).length, 15);
  await filter.selectOption({ label: "V4 · Côn trùng" });
  await page.fill("#search", "kien");
  assert.equal(await page.locator(".viet img").count(), 2);
  await page.fill("#search", "butterfly");
  assert.equal(await page.locator(".viet img").count(), 1);
  await page.fill("#search", "");
  fs.mkdirSync("data/v4/atlas", { recursive: true });
  await page.screenshot({ path: "data/v4/atlas/library.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log("PASS", groups.length, "groups, search, decode, desktop/mobile");
} finally {
  await browser.close();
}
