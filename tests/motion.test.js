import test from "node:test";
import assert from "node:assert/strict";
import { pack, rig } from "../lib/v2/pack.js";
import { lockCast, skeleton } from "../lib/v2/rig.js";
import { perform, prepareActors, transferAt } from "../lib/v2/motion.js";
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
const actors = lockCast(
  [
    { name: "Ông lão", id: "c0", recipe: 1 },
    { name: "An", id: "c1", recipe: 2 },
  ],
  "vi",
);
const r = rig("character/grandpa", "right");
test("foot stays planted during the first step", () => {
  for (const action of ["walk", "run"]) {
    for (let t of [0.01, 0.1, 0.16, 0.21]) {
      let p = perform(r, actors[0], { action, focus: "c0" }, t, t * 3, 0, 120);
      let foot = skeleton(r, p).foot_r;
      assert.ok(Math.abs(foot.y - 183) < 0.01);
      assert.ok(Math.abs(foot.x + p.dx - (foot.rest[0] - 120)) < 0.01);
    }
  }
});
test("speech overrides only the speaking mouth, then restores expression", () => {
  const s = { action: "talk", speaker: "c0", focus: "c0", mood: "smile" };
  assert.equal(perform(r, actors[0], s, 0.5, 1, 8, 0).mouth, "A");
  assert.equal(perform(r, actors[1], s, 0.5, 1, 8, 0).mouth, undefined);
  const quiet = perform(r, actors[0], s, 0.5, 1, 0, 0);
  assert.equal(quiet.mouth, undefined);
  assert.equal(quiet.expression, "happy");
});
test("render motion and handoff sheet", async () => {
  fs.mkdirSync("data", { recursive: true });
  const canvas = createCanvas(1200, 900),
    ctx = canvas.getContext("2d");
  ctx.fillStyle = pack.style.palette.cream;
  ctx.fillRect(0, 0, 1200, 900);
  for (const [i, action] of [
    "idle",
    "walk",
    "run",
    "wave",
    "point",
    "talk",
    "hold",
    "give",
    "sit",
    "nod",
    "look",
    "turn",
  ].entries()) {
    let s = {
      focus: "c0",
      action,
      mood: "smile",
      speaker: action === "talk" ? "c0" : "",
      ...(["hold", "give"].includes(action)
        ? { object: "props/book", owner: "c0", receiver: "c1" }
        : {}),
    };
    let draw = await prepareActors(
      action === "give" ? actors : actors.slice(0, 1),
      s,
      [
        {
          x: action === "give" ? 82 : 165,
          y: 202,
          scale: 1,
          dir: 1,
          travel: 70,
        },
        { x: 182, y: 202, scale: 1, dir: -1, travel: 0 },
      ],
    );
    ctx.save();
    ctx.translate((i % 4) * 300, Math.floor(i / 4) * 300);
    let slots = draw(
      ctx,
      action === "give" ? transferAt : action === "turn" ? 1 : 0.51,
      1,
      8,
    );
    if (action === "give")
      assert.ok(Math.abs(slots.get("c0").x - slots.get("c1").x) < 25);
    ctx.fillStyle = "#302922";
    ctx.font = "19px Arial";
    ctx.fillText(action, 110, 256);
    ctx.restore();
  }
  fs.writeFileSync("data/v2-poses.png", canvas.toBuffer("image/png"));
});
