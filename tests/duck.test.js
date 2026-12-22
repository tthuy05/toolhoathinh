import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import {
  duckPose,
  drawDuck,
  tracksFor,
  movement,
} from "../lib/science/duck.js";
import { resolve } from "../lib/render.js";
import { settings, plan } from "../lib/plan.js";
const options = settings.parse({
  preset: "knowledge",
  script: fs.readFileSync("fixtures/knowledge/duck.txt", "utf8"),
});
const rows = resolve(plan(options), options).map((r) => r.s);
test("one duck, a submerged stone and a separate diving species", () => {
  const birds = rows.map((s) => s.ducks[0]);
  assert.equal(new Set(birds.map((d) => d.identity)).size, 2);
  assert.ok(rows.slice(2).every((s) => s.stone === "rock@1"));
  assert.deepEqual(
    rows.map((s) => s.waterAction || s.ducks[0].action),
    [
      "shore",
      "enter",
      "sink",
      "preen",
      "feet",
      "paddle",
      "stop",
      "dive",
      "float",
    ],
  );
  assert.equal(birds.at(-1).identity, birds[0].identity);
  assert.equal(birds[7].instance_id, "diver@1");
  assert.equal(duckPose(birds[7], 0, 0).depth, 0);
  assert.equal(duckPose(birds[7], 0.5, 2).depth, 1);
  assert.equal(duckPose(birds[7], 1, 4).depth, 0);
  assert.deepEqual(
    tracksFor(rows[7], 120).map((e) => e.action),
    ["descend", "forage", "surface"],
  );
  assert.equal(movement("Vịt không lặn xuống."), "float");
});
test("paddling changes foot pose without submerging the body, then the stroke stops", () => {
  const d = rows[5].ducks[0],
    stop = rows[6].ducks[0];
  assert.notDeepEqual(duckPose(d, 0.2, 0.31).feet, duckPose(d, 0.3, 0.48).feet);
  assert.deepEqual(duckPose(stop, 0.6, 2).feet, duckPose(stop, 1, 4).feet);
  assert.equal(duckPose(stop, 1, 4).active, false);
  assert.ok(d.x > d.from);
  assert.equal(stop.from, d.x);
  for (let t = 0; t <= 1; t += 0.025) {
    const q = duckPose(stop, t, t * 4);
    assert.equal(q.level, 1);
    assert.equal(q.depth, 0);
  }
  const [a, b] = tracksFor(rows[6], 78);
  assert.equal(a.end, b.start);
  assert.equal(b.end, 78);
  assert.equal(b.action, "float");
});
test("neck bends to the wing while torso stays fixed", () => {
  const d = rows[3].ducks[0];
  const canvas = createCanvas(400, 400),
    ctx = canvas.getContext("2d");
  const shot = (t) => {
    ctx.clearRect(0, 0, 400, 400);
    const state = drawDuck(ctx, 200, 224, 380, d, t, t * 2);
    return { state, data: ctx.getImageData(120, 40, 255, 135).data };
  };
  const a = shot(0),
    b = shot(0.5);
  assert.equal(a.state.x, b.state.x);
  assert.ok(b.state.bend > 0.6);
  assert.ok(
    a.data.filter((x, i) => Math.abs(x - b.data[i]) > 60).length > 2000,
  );
});
