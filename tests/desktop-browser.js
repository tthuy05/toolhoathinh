import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
import { build } from "../lib/production/desktop.js";
const cwd = fs.mkdtempSync("data/start-");
fs.cpSync("web", cwd + "/web", { recursive: true });
fs.mkdirSync(cwd + "/data");
const port = process.env.STUDIO_TEST_PORT || "4195",
  base = "http://127.0.0.1:" + port;
const env = {
  ...process.env,
  STUDIO_PORT: port,
  STUDIO_NO_BROWSER: "1",
  OPENAI_API_KEY: "",
};
const launch = path.resolve("launch.js");
const opts = { env, cwd, windowsHide: true };
const proc = spawn(process.execPath, [launch], {
  ...opts,
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(proc.stdout, "data"),
    once(proc, "exit").then(() => {
      throw Error("start failed");
    }),
  ]);
  assert.match(
    execFileSync(
      process.platform === "win32" ? "cmd.exe" : process.execPath,
      process.platform === "win32" ? ["/d", "/c", "start.bat"] : [launch],
      {
        ...opts,
        cwd: process.platform === "win32" ? process.cwd() : cwd,
        encoding: "utf8",
        timeout: 15000,
      },
    ),
    /Mây Studio/,
  );
  const cfg = await (await fetch(base + "/api/config")).json();
  assert.equal(cfg.build, build);
  assert.equal(cfg.knowledgeVersion, 8);
  for (const headers of [
    { Origin: "https://example.invalid", "X-Studio": "1" },
    {},
  ])
    assert.equal(
      (await fetch(base + "/api/jobs", { method: "POST", headers })).status,
      403,
    );
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  for (const width of [1320, 390]) {
    await page.setViewportSize({ width, height: 860 });
    await page.goto(base + "/#settings");
    await page.waitForSelector("#doctor:has-text('encoder')");
    await page.screenshot({
      path: "data/v4/desktop-" + width + ".png",
      fullPage: true,
    });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.goto(base + "/#new");
    await page.selectOption("[name=sample]", { label: "Ròng rọc" });
    assert.match(await page.inputValue("#script"), /ròng rọc/i);
    assert.equal(await page.inputValue("[name=preset]"), "knowledge");
  }
  assert.deepEqual(errors, []);
  console.log("PASS", base, build);
} finally {
  await browser?.close();
  if (proc.exitCode === null) proc.kill();
}
