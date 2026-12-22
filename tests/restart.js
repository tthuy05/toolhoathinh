import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
const knowledge = process.argv.includes("--knowledge");
let cwd = fs.mkdtempSync("data/recovery-"),
  server;
const url = "http://127.0.0.1:4187/api/jobs";
async function start() {
  server = spawn(process.execPath, [path.resolve("server.js")], {
    cwd,
    env: { ...process.env, STUDIO_PORT: 4187 },
    windowsHide: true,
    stdio: ["ignore", "pipe", "inherit"],
  });
  await once(server.stdout, "data");
}
async function stop() {
  server.kill();
  await once(server, "exit");
}
async function post(s, data) {
  let r = await fetch(url + s, {
    method: "POST",
    headers: { "X-Studio": "1", "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  assert.equal(r.status, 200);
  return r.json();
}
async function until(id, check) {
  for (let n = 0; n < (knowledge ? 600 : 240); n++) {
    let j = await (await fetch(url + "/" + id)).json();
    if (check(j)) return j;
    if (j.status === "error") throw Error(j.error);
    await delay(250);
  }
  throw Error("timeout");
}
try {
  await start();
  assert.equal(
    (
      await fetch(url, {
        method: "POST",
        headers: { Origin: "https://invalid.example", "X-Studio": "1" },
      })
    ).status,
    403,
  );
  let { id } = await post("", {
    options: {
      style: process.argv.includes("--viet") ? "viet_v2" : "vietnamese_story",
      ...(knowledge ? { preset: "knowledge" } : {}),
      script: "An bước ra sân. An chạy vào nhà. An: Xin chào ông!",
      height: 540,
    },
  });
  const waiting = await post("", {
    options: {
      style: process.argv.includes("--viet") ? "vietnamese_story" : "viet_v2",
      script: "Bà cụ mỉm cười.",
      height: 540,
    },
  });
  await until(waiting.id, (j) => j.status === "queued");
  await until(id, (j) => j.progress.index === 2);
  const preview = await fetch(new URL("/preview/" + id + "/0", url));
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get("content-type"), "image/jpeg");
  assert.ok((await preview.arrayBuffer()).byteLength > 1000);
  await stop();
  await start();
  let j = await until(id, (j) => j.status === "done");
  assert.ok(j.history[0].hits >= 1);
  if (knowledge) {
    assert.equal(j.history[0].qa.coverage, 100);
    assert.equal(j.history[0].qa.voice, "vi-piper-2");
    assert.equal(j.usage.length, 0);
  }
  const next = await until(waiting.id, (j) => j.status === "done");
  assert.equal(next.history.length, 1);
  assert.equal(next.usage.length, 0);
  await post("/" + id + "/retry", {});
  await post("/" + id + "/cancel", {});
  await until(id, (j) => j.status === "cancelled");
  console.log(
    "PASS mixed queue, preview, restart, cache, cancel, origin",
    j.history[0],
  );
} finally {
  if (server?.exitCode === null) await stop();
  fs.rmSync(cwd, { recursive: true, force: true });
}
