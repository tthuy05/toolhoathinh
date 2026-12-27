// Run through tests/isolated-browser.js. No model downloads or external APIs.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
const site = "http://127.0.0.1:" + process.env.STUDIO_PORT;
const cwd = process.env.STUDIO_TEST_CWD;
assert.ok(cwd);
const dir = path.join(cwd, "data");
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  const errors = [],
    writes = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.method() === "POST") writes.push(new URL(r.url()).pathname);
    if (
      !r.url().startsWith(site) &&
      !r.url().startsWith("blob:") &&
      !r.url().startsWith("data:")
    )
      errors.push(r.url());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  const capture = async (name) => {
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          (!document.querySelector("dialog[open]") ||
            document.querySelector("dialog[open]").scrollWidth <=
              document.querySelector("dialog[open]").clientWidth),
      ),
    );
    await page.screenshot({ path: "data/v4/" + name + ".jpg" });
  };
  const open = async () => {
    const request = page.waitForResponse(
      (r) => r.url() === site + "/api/storyboard",
    );
    await page.click("#open-board");
    const response = await request;
    assert.equal(
      response.status(),
      200,
      response.status() === 200 ? "" : await response.text(),
    );
    const frame = page.locator('#board-frame[src^="data:image/jpeg"]');
    await frame.waitFor({ state: "visible" });
    await frame.evaluate((el) => el.decode());
    return response.json();
  };
  await page.goto(site);
  await page.waitForSelector("#make");
  const old = fs.readdirSync(dir);
  const inView = async () => {
    for (const selector of ["#make", "#open-board"]) {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= page.viewportSize().height);
    }
  };
  await inView();
  const test = async (body) =>
    page.request.post(site + "/api/storyboard", {
      data: body,
      headers: { "X-Studio": "1" },
    });
  for (const body of [
    { options: { script: "" } },
    { options: { script: "Ròng rọc." }, payment: { mode: "openai" } },
    { options: { script: "An" }, index: -1 },
    { options: { script: "Một câu." }, index: 1 },
  ])
    assert.equal((await test(body)).status(), 400);
  const objects = await test({
    options: {
      script: fs.readFileSync("fixtures/knowledge/objects.txt", "utf8"),
    },
  });
  assert.equal(objects.status(), 200);
  assert.ok((await objects.json()).unresolved.length);
  const script =
    "# Tựa đề\r\n" + fs.readFileSync("fixtures/knowledge/A.txt", "utf8").trim();
  await page.setInputFiles("#file", {
    name: "Thu.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(script),
  });
  await page.waitForFunction(() =>
    document.querySelector("#script").value.includes("Ông lão"),
  );
  await capture("create81-wide");
  const a = await open();
  assert.equal(a.total, 8);
  assert.equal(await page.locator("#board-list button").count(), 6);
  await capture("board81-wide");
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.inputValue("#board-jump"), "1");
  await page.selectOption("#board-jump", "7");
  await page.waitForSelector("#board-label:has-text('8 / 8')");
  assert.ok(await page.isDisabled("#board-next"));
  const last = await page.textContent("#board-line");
  await page.click("#board-edit");
  assert.equal(
    await page
      .locator("#script")
      .evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd)),
    last,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  const english = fs
    .readFileSync("fixtures/knowledge/lift.en.txt", "utf8")
    .trim();
  await page.fill("#script", english);
  await page.check("[name=portrait]");
  await page.evaluate(() => scrollTo(0, 0));
  await inView();
  await capture("create81-mobile");
  const b = await open();
  assert.equal(b.language, "en");
  assert.ok(b.portrait);
  assert.deepEqual(b.unresolved, []);
  assert.deepEqual(
    b.shots.map((s) => s.goal),
    ["mechanism", "mechanism", "mechanism"],
  );
  await capture("board81-mobile");
  await page.keyboard.press("Escape");
  await page.uncheck("[name=portrait]");
  await page.selectOption("[name=mode]", { value: "ollama" }, { force: true });
  await open();
  assert.ok(await page.isHidden("#board-make"));
  await page.click("#board-close");
  await page.selectOption("[name=mode]", { value: "local" }, { force: true });
  await page.selectOption("[name=preset]", "dialogue");
  await page.fill("#script", "An: Chào ông ạ!");
  const d = await open();
  assert.equal(d.shots[0].text, "Chào ông ạ!");
  await page.click("#board-close");
  await page.selectOption("[name=preset]", "knowledge");
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.selectOption("[name=height]", "540");
  await page.fill(
    "#script",
    "Dây vắt qua ròng rọc cố định. Khi kéo đầu dây bên phải xuống, vật nặng bên trái đi lên.",
  );
  const c = await open();
  assert.equal(c.total, 2);
  assert.equal(c.language, "vi");
  assert.ok(!c.portrait);
  assert.deepEqual(fs.readdirSync(dir), old);
  assert.ok(
    writes.every((p) => ["/api/storyboard", "/api/import"].includes(p)),
  );
  assert.deepEqual(
    await (await page.request.get(site + "/api/jobs")).json(),
    [],
  );
  await capture("board81-pulley");
  await page.click("#board-make");
  await page.waitForURL(/#job/);
  await page.waitForSelector("video", { timeout: 180000 });
  const id = page.url().split("/").at(-1);
  const job = await (await page.request.get(site + "/api/jobs/" + id)).json();
  assert.equal(job.status, "done");
  assert.deepEqual(job.usage, []);
  assert.equal(job.history[0].qa.coverage, 100);
  assert.deepEqual(
    job.board.shots.map((s) => s.text),
    c.shots.map((s) => s.text),
  );
  assert.equal(writes.filter((p) => p === "/api/jobs").length, 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS storyboard VI/EN, mobile, edit, local VI export",
    path.join(dir, id, "1"),
    job.history[0].duration,
  );
  await page.goto(site + "/#new");
  await page.fill("#script", english);
  await page.selectOption("[name=height]", "540");
  await page.check("[name=portrait]");
  await open();
  await page.click("#board-make");
  await page.waitForURL(/#job/);
  await page.waitForSelector("video", { timeout: 180000 });
  const enId = page.url().split("/").at(-1);
  const en = await (await page.request.get(site + "/api/jobs/" + enId)).json();
  assert.equal(en.status, "done");
  assert.deepEqual(en.usage, []);
  assert.equal(en.o.narrator, "en-piper-bryce");
  assert.equal(en.history[0].qa.coverage, 100);
  assert.deepEqual(
    en.board.shots.map((s) => s.lesson.motion.action),
    ["rig", "lift", "lift"],
  );
  assert.equal(writes.filter((p) => p === "/api/jobs").length, 2);
  assert.deepEqual(errors, []);
  console.log(
    "PASS standalone English portrait export",
    path.join(dir, enId, "1"),
    en.history[0].duration,
  );
} finally {
  await browser.close();
}
