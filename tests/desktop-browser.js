import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
import { spawn, execFileSync, spawnSync } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { build, workspaceId } from "../lib/production/desktop.js";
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
  const repeat = { ...opts, encoding: "utf8", timeout: 15000 };
  assert.match(execFileSync(process.execPath, [launch], repeat), /Mây Studio/);
  const other = spawnSync(process.execPath, [launch], {
    ...repeat,
    cwd: process.cwd(),
  });
  assert.equal(other.status, 1);
  assert.match(other.stderr, /STUDIO_PORT/);
  const cfg = await (await fetch(base + "/api/config")).json();
  assert.equal(cfg.build, build);
  assert.equal(cfg.workspace, workspaceId(cwd + "/data"));
  assert.notEqual(cfg.workspace, workspaceId("."));
  const headers = {
    "X-Studio": "1",
    Origin: base,
    "X-Studio-Session": cfg.instance,
    "Content-Type": "application/json",
  };
  const close = (h) =>
    fetch(base + "/api/studio/shutdown", {
      headers: h,
      method: "POST",
      body: "{}",
    });
  assert.equal((await close({ "X-Studio": "1", Origin: base })).status, 403);
  assert.equal(
    (await close({ "X-Studio": "1", "X-Studio-Session": cfg.instance })).status,
    403,
  );
  assert.equal(
    (await close({ ...headers, Origin: "https://example.invalid" })).status,
    403,
  );
  assert.equal(
    (await close({ ...headers, "X-Studio-Session": "old" })).status,
    409,
  );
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
  await page.evaluate(() => {
    localStorage.draft = JSON.stringify({
      script: "Bản 8.0",
      preset: "knowledge",
    });
    localStorage["may.other.draft"] = JSON.stringify({ script: "Kho khác" });
  });
  await page.reload();
  assert.match(await page.inputValue("#script"), /ròng rọc/i);
  await page.goto(base + "/#settings");
  page.once("dialog", (d) => d.accept());
  await page.click("#restore-legacy");
  assert.equal(await page.inputValue("#script"), "Bản 8.0");
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage["may.other.draft"]).script,
    ),
    "Kho khác",
  );
  await page.goto(base + "/#settings");
  page.once("dialog", (d) => d.dismiss());
  await page.click("#close-studio");
  const post = async (route, data) => {
    const r = await fetch(base + "/api/jobs" + route, {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });
    assert.equal(r.status, 200);
    return r.json();
  };
  const { id } = await post("", {
    options: {
      script: "An đi ra sân. An bước vào nhà.",
      style: "viet_v2",
      height: 540,
    },
  });
  assert.equal((await close(headers)).status, 409);
  await post("/" + id + "/pause", {});
  for (let attempt = 0; ; attempt++) {
    const job = await (await fetch(base + "/api/jobs/" + id)).json();
    if (job.status === "paused") break;
    assert.equal(job.status, "pausing");
    assert.ok(attempt < 200, "Timed out waiting for pause");
    await delay(100);
  }
  const done = once(proc, "exit");
  page.once("dialog", (d) => d.accept());
  const shutting = page.waitForResponse(
    (r) => r.url() === base + "/api/studio/shutdown",
    { timeout: 5000 },
  );
  await page.click("#close-studio");
  const result = await shutting;
  assert.equal(result.status(), 200, await result.text());
  await page.getByRole("heading", { name: "Đã đóng Mây Studio" }).waitFor();
  assert.equal((await done)[0], 0);
  const db = new DatabaseSync(cwd + "/data/studio.db", { readOnly: true });
  assert.equal(db.prepare("SELECT count(*) AS n FROM coordinator").get().n, 0);
  assert.equal(
    JSON.parse(db.prepare("SELECT body FROM jobs WHERE id=?").get(id).body)
      .status,
    "paused",
  );
  db.close();
  assert.deepEqual(errors, []);
  console.log("PASS", base, build);
} finally {
  await browser?.close();
  if (proc.exitCode === null) proc.kill();
}
