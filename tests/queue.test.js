import test from "node:test";
import assert from "node:assert/strict";
import { setImmediate as tick } from "node:timers/promises";
import fs from "node:fs";
import { openStore } from "../lib/store.js";
import { ownerLease, productionQueue } from "../lib/production/queue.js";
function setup(t) {
  const dir = fs.mkdtempSync("data/điều phối-");
  const dbPath = dir + "/studio.db";
  const store = openStore(dbPath, {});
  const lease = ownerLease(store.db);
  const jobs = new Map(),
    seen = [];
  const options = {
    jobs,
    ...store,
    lease,
    cancel: () => {},
    output: (j) => dir + "/" + j.id,
    run: async (j, flag, report) => {
      seen.push(j.id);
      report({ stage: "test", percent: 100, index: 1 });
      if (j.id === "bad") throw Error("Test failure");
      const d = dir + "/" + j.id;
      fs.mkdirSync(d, { recursive: true });
      for (const f of [
        "film.mp4",
        "film.srt",
        "timeline.json",
        "storyboard.json",
      ])
        fs.writeFileSync(d + "/" + f, "stub");
      return { bytes: 4 };
    },
  };
  t.after(() => {
    lease.close();
    store.db.close();
  });
  return { dir, dbPath, options, seen };
}
const job = (id) => ({
  id,
  rev: 1,
  board: { actors: [], warning: [] },
  o: { title: id },
  history: [],
  usage: [],
});
test("one SQLite owner, transaction and verified exports before 100 percent", async (t) => {
  const { dbPath, options, dir } = setup(t);
  const second = openStore(dbPath, {});
  assert.throws(() => ownerLease(second.db), /máy chủ/);
  second.db.close();
  const q = productionQueue(options);
  const j = job("ok");
  assert.throws(() => q.enqueueAll([job("other"), { id: "broken" }]));
  assert.equal(options.db.prepare("select count(*) n from jobs").get().n, 0);
  q.enqueue(j);
  await tick();
  assert.equal(j.status, "done");
  fs.unlinkSync(dir + "/ok/film.mp4");
  q.recover();
  assert.equal(j.status, "error");
  assert.ok(j.error.includes("thiếu"));
  assert.equal(
    options.db.prepare("select count(*) n from stage_events").get().n,
    1,
  );
});
test("reorder and pause survive restart, failed work is isolated and can be retried", async (t) => {
  const { options, seen } = setup(t);
  const q = productionQueue(options);
  const rows = ["one", "bad", "three", "four"].map(job);
  q.enqueueAll(rows);
  q.control(rows[2], "first");
  q.control(rows[0], "pause");
  q.control(rows[3], "cancel");
  const persisted = options.db
    .prepare("select body from jobs")
    .all()
    .map((x) => JSON.parse(x.body));
  assert.equal(persisted.find((x) => x.id === "one").status, "paused");
  assert.ok(
    persisted.find((x) => x.id === "three").position <
      persisted.find((x) => x.id === "bad").position,
  );
  q.control(rows[0], "resume");
  for (let i = 0; i < 5; i++) await tick();
  assert.deepEqual(seen, ["three", "bad", "one"]);
  assert.equal(rows[1].status, "error");
  assert.equal(rows[3].status, "cancelled");
  q.control(rows[1], "retry");
  await tick();
  assert.equal(options.jobs.get("bad").rev, 2);
});
test("a running pause is acknowledged only when the worker yields", async (t) => {
  const { options } = setup(t);
  let finish, stopped;
  options.run = async (j, flag, report) => {
    stopped = () => Atomics.load(new Int32Array(flag), 0);
    report({ stage: "test", percent: 100 });
    return new Promise((r) => (finish = r));
  };
  const q = productionQueue(options);
  const row = job("wait");
  q.enqueue(row);
  await tick();
  assert.equal(row.progress.percent, 99);
  q.control(row, "pause");
  assert.equal(row.status, "pausing");
  assert.equal(stopped(), 1);
  finish();
  await tick();
  assert.equal(row.status, "paused");
});
