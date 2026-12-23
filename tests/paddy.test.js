import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { plan } from "../lib/plan.js";
import { arrange } from "../lib/science/lessons.js";
import { field } from "../lib/science/paddy.js";
import { poseAt } from "../lib/science/chapters.js";
const run = (script) =>
  plan({ preset: "knowledge", script }).shots.map((s) => s.lesson);
test("fish stays in the trench as the field drains and rice stays rooted", () => {
  const rows = run(fs.readFileSync("fixtures/knowledge/paddy.txt", "utf8"));
  assert.deepEqual(
    rows.map((s) => s.action),
    ["rice", "ditch", "section", "swim", "drain", "coexist"],
  );
  for (let [i, s] of rows.entries()) {
    assert.equal(s.hasFish, i >= 2);
    if (i) assert.equal(s.from, rows[i - 1].to);
    if (i > 2) assert.equal(s.start, rows[i - 1].end);
    for (let size of [
      [1600, 900],
      [900, 1600],
    ])
      for (let safeBottom of [0, 12]) {
        const g = arrange({ ...s, safeBottom }, ...size);
        let last = 0;
        for (let j = 0; j <= 60; j++) {
          const t = j / 60,
            { bed, surface, depth, left, edge } = field(s, g, t);
          assert.ok(surface < bed && bed < depth);
          if (i === 4) assert.ok(surface > last);
          last = surface;
          const nodes = g.snapshot(t, poseAt(s, g, t)).nodes;
          for (let {
            asset,
            bounds: [x, y, w, h],
          } of nodes) {
            if (asset === "character/farmer") {
              assert.equal(s.action, "coexist");
              assert.ok(x > edge && y > 0 && y + h <= surface + 0.001);
            } else if (asset === "plants/rice_clump")
              assert.ok(y < surface && y + h >= bed && x + w <= edge);
            else
              assert.ok(
                asset === "animals/fish_carp" &&
                  x >= left &&
                  y > surface &&
                  y + h < depth,
              );
          }
        }
      }
  }
});
test("the far bank only shows a farmer when named", () => {
  for (const [text, show] of [
    ["Người dân trồng lúa và nuôi cá trên ruộng lúa.", true],
    ["Ruộng lúa kết hợp nuôi cá.", false],
    ["Ruộng lúa nuôi cá không có người dân ở bên.", false],
  ]) {
    const [s] = run(text);
    assert.equal(!!s.farmer, show);
  }
});
test("a field without fish stays empty", () => {
  const row = run("Ruộng lúa ngập nước nhưng không có cá.")[0];
  assert.equal(row.hasFish, false);
  assert.equal(run("Ruộng lúa khô cạn.")[0]?.kind, undefined);
});
