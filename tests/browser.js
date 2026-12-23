import { chromium } from "playwright";
import assert from "node:assert/strict";
const site = "http://127.0.0.1:" + (Number(process.env.STUDIO_PORT) || 4173);
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 920 } });
  p.setDefaultTimeout(180000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await p.goto(site);
  await p.selectOption("[name=sample]", { index: 3 });
  await p.locator('[name=style]:not([value="viet_v2"])').first().check();
  await p.selectOption("[name=height]", "540");
  await p.fill("[name=title]", "Lớp học của Minh");
  await p.screenshot({
    path: (process.env.STUDIO_TEST_CWD || ".") + "/data/create.png",
    fullPage: true,
  });
  await p.click("#make");
  await p.waitForSelector("video");
  let id = p.url().split("/").at(-1);
  console.log(id, await p.locator("#result").innerText());
  await p.locator("video").evaluate(async (v) => {
    v.muted = true;
    await v.play();
  });
  await p.waitForFunction(
    () => document.querySelector("video")?.currentTime > 0.4,
  );
  await p.screenshot({
    path: (process.env.STUDIO_TEST_CWD || ".") + "/data/result.png",
  });
  await p.locator(".shot [name=camera]").first().selectOption("close");
  await p.click("#edit");
  await p.waitForFunction(
    () => document.querySelector("[name=revision]")?.value === "2",
  );
  let j = await (
    await p.request
      .get("/api/jobs/" + id)
      .catch(() => p.request.get(site + "/api/jobs/" + id))
  ).json();
  console.log(j.history);
  assert.equal(j.history[0].hits, 4);
  await p.setViewportSize({ width: 390, height: 844 });
  for (let page of ["new", "assets", "projects", "settings"]) {
    await p.click('nav a[href="#' + page + '"]:not(.logo)');
    await p.waitForTimeout(650);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      page,
    );
  }
  assert.deepEqual(errors, []);
  console.log("UI PASS");
} finally {
  await browser.close();
}
