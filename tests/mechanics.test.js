import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { plan } from "../lib/plan.js";
import { arrange } from "../lib/science/lessons.js";
import {
  mechanismPose,
  posesFor,
  motionEvent,
} from "../lib/science/mechanics.js";
const read = (id) =>
  plan({
    preset: "knowledge",
    script: fs.readFileSync("fixtures/knowledge/" + id + ".txt", "utf8"),
  }).shots;
test("load and pull are opposite, no reset between shots and no lifting on hold", () => {
  const shots = read("pulley");
  let previous = 0;
  for (const s of shots) {
    const spec = s.lesson;
    assert.equal(spec.motion.from, previous);
    const g = arrange(spec, 900, 1600);
    const moving = spec.motion.action === "lift";
    assert.equal(g.nodes.length, moving ? 3 : 1);
    for (let i = 0; i <= 48; i++) {
      const q = mechanismPose(spec, i / 48);
      assert.ok(q.progress >= previous - 1e-8);
      assert.ok(Math.abs(q.wheel * 35 - q.travel) < 1e-9);
      assert.equal(q.loadY + q.pullY, 241);
      previous = q.progress;
    }
    const [e] = motionEvent(s, 120);
    assert.equal(e.sourceBeat, s.beats[0].id);
    assert.equal(e.endState, spec.motion.to);
  }
  assert.equal(previous, 1);
  assert.deepEqual(
    shots.map((s) => s.lesson.motion.action),
    ["rig", "pivot", "rig", "lift", "lift", "hold", "hold"],
  );
});
test("moon crosses rays in one direction and shadow clears the earth in both layouts", () => {
  const shots = read("eclipse");
  for (const [w, h] of [
    [1600, 900],
    [900, 1600],
  ])
    for (const safeBottom of [0, 12]) {
      let prev = -Infinity;
      for (const { lesson } of shots) {
        const s = { ...lesson, safeBottom },
          g = arrange(s, w, h);
        for (let i = 0; i <= 24; i++) {
          const t = i / 24,
            q = mechanismPose(s, t);
          const { nodes } = g.snapshot(t, posesFor(s, g, t));
          assert.ok(q.offset >= prev - 1e-7);
          prev = q.offset;
          if (s.motion.action === "shadow") assert.equal(q.offset, 0);
          const axis = w > h ? "x" : "y";
          assert.ok(
            nodes[0].world[axis] < nodes[1].world[axis] &&
              nodes[1].world[axis] < nodes[2].world[axis],
          );
        }
      }
      assert.ok(prev * 2 > 102);
    }
});

function phases(script) {
  return plan({ preset: "knowledge", script }).shots.map((s) =>
    s.lesson?.kind === "pulley" ? s.lesson.motion : null,
  );
}
test("standalone English keeps the fixed pulley but does not lift on its name", () => {
  const shots = read("lift.en");
  assert.deepEqual(
    shots.map((s) => s.lesson?.motion?.action),
    ["rig", "lift", "lift"],
  );
  assert.deepEqual(
    shots.map((s) => s.lesson?.motion?.to),
    [0, 0.5, 1],
  );
  assert.ok(
    shots.every((s) => s.lesson.kind === "pulley" && s.lesson.locale === "en"),
  );
});
test("negative commands and pauses keep the previous rope position in both languages", () => {
  for (const script of [
    "A fixed pulley supports a rope. Do not pull down on the right. The load does not rise. Pull down on the right. Stop pulling. Lower the load.",
    "Dây vắt qua một ròng rọc cố định. Đừng kéo dây. Vật nặng không đi lên. Kéo đầu dây xuống. Ngừng kéo. Hạ kiện hàng.",
  ]) {
    const motion = phases(script);
    assert.deepEqual(
      motion.map((m) => m?.action),
      ["rig", "hold", "hold", "lift", "hold", "lower"],
    );
    assert.deepEqual(
      motion.map((m) => m?.from),
      [0, 0, 0, 0, 1, 1],
    );
    assert.deepEqual(
      motion.map((m) => m?.to),
      [0, 0, 0, 1, 1, 0],
    );
  }
});
test("a change of subject clears the mechanism, and lowering first starts high", () => {
  for (const text of [
    "We download the file.",
    "We work without a pulley.",
    "We use a movable pulley.",
    "Pull down the window shade.",
    "The wheel of a bicycle turns.",
    "Kéo cánh cửa lại.",
    "The wheel of the car spins.",
  ]) {
    assert.equal(
      phases("A fixed pulley supports a rope. " + text)[1],
      null,
      text,
    );
  }
  assert.deepEqual(
    phases(
      "A fixed pulley changes the direction of the pull. Don't pull. The load isn't rising.",
    ).map((m) => m?.action),
    ["hold", "hold", "hold"],
  );
  const m = phases("A fixed pulley supports a rope. Lower the load.");
  assert.deepEqual(
    m.map((s) => [s.from, s.to]),
    [
      [1, 1],
      [1, 0],
    ],
  );
});
