import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { plan } from "../lib/plan.js";
import { arrange } from "../lib/science/lessons.js";
import { growing, stemPath } from "../lib/science/growth.js";
import { point } from "../lib/science/ground.js";
const run = (script) =>
  plan({ preset: "knowledge", script }).shots.map((s) => s.lesson);
const fixture = (id) =>
  run(fs.readFileSync("fixtures/knowledge/" + id + ".txt", "utf8"));
test("root system stays on the same ground as water reaches the leaves", () => {
  const rows = fixture("roots");
  assert.equal(rows[4].transpiration, undefined);
  assert.equal(rows[6].transpiration, true);
  assert.equal(
    run("Cây không thoát hơi nước để kéo nước lên cao.")[0]?.transpiration,
    undefined,
  );
  assert.deepEqual(
    rows.map((s) => s.action),
    ["plant", "roots", "uptake", "xylem", "transport", "vapor", "transport"],
  );
  for (let size of [
    [1600, 900],
    [900, 1600],
  ]) {
    const nodes = rows.map(
      (s) => arrange({ ...s, safeBottom: 12 }, ...size).snapshot().nodes[0],
    );
    assert.equal(nodes[0].id, "plant@1");
    for (const n of nodes) assert.deepEqual(n, nodes[0]);
  }
  const path = stemPath;
  for (let i = 1; i <= 30; i++)
    assert.ok(point(path, i / 30).y < point(path, (i - 1) / 30).y);
  assert.notEqual(run("Hạt giống này không nảy mầm.")[0]?.kind, "growth");
});
test("germination changes one stage at a time in both layouts", () => {
  const rows = fixture("sprout");
  assert.deepEqual(
    rows.map((s) => s.action),
    ["seed", "radicle", "branch", "shoot", "unfold"],
  );
  for (const [i, s] of rows.entries()) {
    assert.ok(s.growth);
    if (i) assert.deepEqual(growing(s, 0), growing(rows[i - 1], 1));
    assert.equal(
      Object.values(growing(s, 0.5)).reduce((a, b) => a + b),
      i + 0.5,
    );
    for (const size of [
      [1600, 900],
      [900, 1600],
    ])
      for (const safeBottom of [0, 12]) {
        const g = arrange({ ...s, safeBottom, locale: "en" }, ...size);
        assert.equal(g.snapshot().labels[1].rows[0], "Time-lapse");
      }
  }
});
