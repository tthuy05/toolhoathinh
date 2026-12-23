import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  cachePlan,
  cleanCache,
  publishCache,
} from "../lib/production/storage.js";
test("cache preview protects live groups, pins, paused jobs, foreign files and changes", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cache-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = root + "/cache/";
  fs.mkdirSync(dir);
  const now = "a".repeat(64),
    old = "b".repeat(64),
    other = "c".repeat(64);
  publishCache(dir + "current.json", JSON.stringify([now]));
  for (const f of [
    now + ".mp4",
    old + ".mp4",
    old + ".sha256",
    other + ".wav",
    "film.mp4",
    "my.txt",
  ])
    publishCache(dir + f, "ok");
  const past = new Date(Date.now() - 12 * 864e5);
  for (const f of [old + ".mp4", old + ".sha256"])
    fs.utimesSync(dir + f, past, past);
  const j = { id: "sample", rev: 1, status: "done" };
  assert.equal(cachePlan(root, j).count, 2);
  assert.equal(cachePlan(root, j, { days: 0, mb: 1 }).bytes, 0);
  assert.equal(cachePlan(root, j, { days: 0 }).count, 3);
  assert.equal(cachePlan(root, { ...j, cachePinned: true }).count, 0);
  for (const status of ["queued", "running", "paused"])
    assert.equal(cachePlan(root, { ...j, status }).count, 0);
  const { token } = cachePlan(root, j);
  publishCache(dir + old + ".sha256", "new");
  assert.throws(() => cleanCache(root, j, { token }));
  const opts = { days: 0, token: cachePlan(root, j, { days: 0 }).token };
  assert.throws(() => cleanCache(root, j, { ...opts, keep: false }));
  cleanCache(root, j, opts);
  assert.deepEqual(fs.readdirSync(dir).sort(), [
    now + ".mp4",
    "current.json",
    "film.mp4",
    "my.txt",
  ]);
});
test("reject a linked cache directory", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "test-junction-"));
  const dest = root + "/export";
  fs.mkdirSync(dest);
  fs.symlinkSync(dest, root + "/cache", "junction");
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  assert.throws(() => cachePlan(root, {}), /liên kết/);
});
