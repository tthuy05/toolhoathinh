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
} finally {
  await browser?.close();
  server.kill();
  await once(server, "exit");
  fs.rmSync(cwd, { recursive: true, force: true });
}
