import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { once } from "node:events";
const cwd = fs.mkdtempSync("data/browser-");
for (let dir of ["web", "fixtures"])
  fs.cpSync(dir, cwd + "/" + dir, { recursive: true });
const server = spawn(process.execPath, [path.resolve("server.js")], {
  cwd,
  env: { ...process.env, STUDIO_PORT: 4193 },
  windowsHide: true,
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const p = await browser.newPage({ viewport: { width: 1260, height: 850 } });
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await p.goto("http://127.0.0.1:4193/#assets");
  await p.waitForSelector(".viet img");
  assert.equal(await p.locator(".viet img").count(), 20);
  await p.locator('[data-view="1"]').first().click();
  await p.waitForFunction(
    () => document.querySelector(".viet img").naturalWidth > 0,
  );
  await p.screenshot({ path: "data/v2-library.png" });
  for (const group of [
    "Bối cảnh",
    "Đạo cụ",
    "Cây cối",
    "Động vật",
    "Hiệu ứng",
    "Biểu cảm",
    "Bản gốc",
  ]) {
    await p.selectOption("[name=kind]", group);
    await p
      .locator(".viet img")
      .first()
      .evaluate((el) => el.decode());
  }
  await p.click("#original");
  await p.waitForSelector("#pack", { state: "attached" });
  assert.deepEqual(errors, []);
  console.log("V2 library PASS");
  p.setDefaultTimeout(120000);
  await p.click('nav a[href="#new"]:not(.logo)');
  await p.selectOption("[name=sample]", { index: 5 });
  assert.match(await p.inputValue("#script"), /bác nông dân/);
  await p.selectOption("[name=height]", "540");
  await p
    .locator(".tile img")
    .evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
  await p.screenshot({ path: "data/v2-create.png", fullPage: true });
  await p.fill("#script", "An vẫy tay. Ông lão: “Chào An!”");
  const piper = (await p.inputValue("[name=tts]")) === "piper";
  if (piper) {
    await p.locator("#prefs summary").first().click();
    const response = p.waitForResponse((r) => r.url().endsWith("/api/voice"));
    await p.click("#test");
    const audio = await response;
    assert.equal(audio.status(), 200);
    assert.ok((await audio.body()).length > 10000);
    console.log("Piper preview PASS");
  }
  await p.click("#make");
  await p.waitForSelector("video");
  await p.locator("video").evaluate(async (v) => {
    v.muted = true;
    await v.play();
  });
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 0.3,
  );
  await p.screenshot({ path: "data/v2-result.png" });
  await p.locator(".lipInspector summary").click();
  await p.locator(".nextLine").click();
  assert.match(
    await p.locator(".lipValues output").first().textContent(),
    /Ông lão/,
  );
  const current = () => p.locator("video").evaluate((v) => v.currentTime);
  const at = await current();
  await p.click('[data-step="1"]');
  assert.ok(Math.abs((await current()) - at - 1 / 24) < 0.001);
  await p.click('[data-step="-1"]');
  assert.ok(Math.abs((await current()) - at) < 0.001);
  await p.locator(".lipInspector summary").click();
  await p.locator(".shot [name=view]").first().selectOption("right");
  await p.click("#edit");
  await p.waitForFunction(
    () => document.querySelector("[name=revision]")?.value === "2",
  );
  const j = await (
    await p.request.get(
      "http://127.0.0.1:4193/api/jobs/" + p.url().split("/").at(-1),
    )
  ).json();
  assert.equal(j.history[0].hits, 1);
  assert.equal(j.board.actors[0].character_id, "character/child");
  assert.equal(j.usage.length, 0);
  if (piper) assert.equal(j.o.tts, "piper");
  assert.equal(j.board.shots[0].view, "right");
  for (let f of ["film.mp4", "storyboard.json", "film.srt", "timeline.json"]) {
    let res = await p.request.get(
      "http://127.0.0.1:4193/file/" + j.id + "/2/" + f,
    );
    assert.ok(res.ok());
    assert.ok((await res.body()).length);
  }
  assert.deepEqual(errors, []);
  console.log("V2 browser render, edit, cache, playback and exports PASS");
  const job = async () => {
    await p.waitForSelector("video");
    return (
      await p.request.get(
        "http://127.0.0.1:4193/api/jobs/" + p.url().split("/").at(-1),
      )
    ).json();
  };
  const duplicate = async (script) => {
    await p.click("#copy");
    await p.fill("#script", script);
    await p.click("#make");
    return job();
  };
  await p.locator("#board summary").click();
  await p
    .locator(".actor [name=voice_id]")
    .first()
    .selectOption("vi-VN-x-central");
  await p.click("#edit");
  await p.waitForFunction(
    () => document.querySelector("[name=revision]")?.value === "3",
  );
  const second = await duplicate("Ông lão vẫy tay.");
  assert.equal(second.board.actors.length, 1);
  assert.equal(second.board.absent[0].name, "An");
  const exported = await p.request.get(
    "http://127.0.0.1:4193/file/" + second.id + "/1/storyboard.json",
  );
  await p.click('nav a[href="#new"]:not(.logo)');
  p.once("dialog", (dialog) => dialog.accept());
  await p.setInputFiles("#file", {
    name: "storyboard.json",
    mimeType: "application/json",
    buffer: await exported.body(),
  });
  const restored = await job();
  assert.notEqual(restored.id, second.id);
  assert.deepEqual(restored.board.absent, second.board.absent);
  const third = await duplicate("An: Cháu chào ông!");
  assert.equal(third.board.actors[0].voice_id, "vi-VN-x-central");
  assert.equal(third.board.actors[0].character_id, "character/child");
  assert.deepEqual(errors, []);
  console.log("V2 series continuity and storyboard import PASS");
} finally {
  await browser?.close();
  server.kill();
  await once(server, "exit");
  fs.rmSync(cwd, { recursive: true, force: true });
}
