import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { plan } from "../lib/plan.js";
import { fishPose } from "../lib/science/gills.js";
import { arrange } from "../lib/science/lessons.js";
import { poseAt } from "../lib/science/chapters.js";
const run = (script) =>
  plan({ preset: "knowledge", script }).shots.map((s) => s.lesson);
test("carp stops propelling before the gill close-up then turns to leave", () => {
  const rows = run(fs.readFileSync("fixtures/knowledge/gills.txt", "utf8"));
  assert.deepEqual(
    rows.map((s) => s.action),
    ["swim", "fins", "stop", "inspect", "flow", "oxygen", "flow", "turn"],
  );
  for (const [i, s] of rows.entries()) {
    assert.equal(s.species, "animals/fish_carp");
    if (i) assert.equal(rows[i - 1].to, s.from);
  }
  const stop = rows[2],
    turn = rows.at(-1);
  assert.ok(fishPose(rows[0], 0.8, 1).x > fishPose(rows[0], 0, 0).x);
  assert.ok(
    fishPose(stop, 0.9, 1).fin === 0 && fishPose(stop, 0.9, 1).tail === 0,
  );
  assert.equal(fishPose(turn, 0, 0).dir, 1);
  assert.equal(fishPose(turn, 1, 3).dir, -1);
  assert.ok(fishPose(turn, 1, 3).x < fishPose(turn, 0.4, 1.2).x);
});
test("a school keeps species, distinct tail cycles and stays within the water", () => {
  const shots = run(
    "Đàn cá bạc bơi trong ao. Chúng đổi hướng. Chúng bơi tiếp.",
  );
  assert.equal(shots[2].direction, -1);
  for (const s of shots) {
    assert.equal(s.species, "animals/fish_silver");
    assert.notEqual(
      fishPose(s, 0.25, 0.5, 0).tail,
      fishPose(s, 0.25, 0.5, 1).tail,
    );
    for (const size of [
      [1600, 900],
      [900, 1600],
    ]) {
      const g = arrange({ ...s, safeBottom: 12 }, ...size);
      assert.equal(g.nodes.length, 3);
      for (let i = 0; i <= 50; i++) g.snapshot(i / 50, poseAt(s, g, i / 50));
    }
  }
  assert.notEqual(run("Cá voi bơi trong biển.")[0]?.kind, "gills");
});
