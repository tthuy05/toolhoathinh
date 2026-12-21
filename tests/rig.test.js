import test from "node:test";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { pack, svg } from "../lib/v2/pack.js";
import {
  drawRig,
  lockCast,
  prepareRig,
  Textures,
  raster,
} from "../lib/v2/rig.js";
test("all 60 rest poses match composite artwork", async () => {
  let worst = 0;
  for (let [id, c] of Object.entries(pack.characters))
    for (let [view, info] of Object.entries(c.views)) {
      let canvas = createCanvas(200, 200),
        textures = new Textures(),
        r = await prepareRig(textures, id, view, false, 1);
      drawRig(canvas.getContext("2d"), textures, r, {
        x: 100,
        y: 190,
        dir: 1,
        scale: 1,
      });
      const result = canvas.data(),
        ref = (await raster(svg(info.preview))).data();
      assert.ok(result.some((x) => x > 0));
      let err = 0;
      for (let i = 0; i < ref.length; i++) err += Math.abs(ref[i] - result[i]);
      let avg = err / ref.length;
      worst = Math.max(worst, avg);
      assert.ok(avg < 1, id + " " + view + " " + avg);
    }
  console.log({ worst });
});
test("nested rotations and mirror transform both hand slots", async () => {
  const canvas = createCanvas(400, 400),
    textures = new Textures(),
    r = await prepareRig(textures, "character/child", "right");
  let draw = (dir, angles) =>
    drawRig(
      canvas.getContext("2d"),
      textures,
      r,
      { x: 200, y: 380, dir, scale: 2 },
      { angles },
    ).right;
  let a = draw(1, { upper_arm_r: -90 }),
    b = draw(-1, { upper_arm_r: -90 });
  assert.equal(a.x + b.x, 400);
  assert.equal(a.y, b.y);
  assert.ok(a.x > draw(1, {}).x + 65);
});
test("locked original cast and voice survive a reordered revision", () => {
  const cast = lockCast(
    ["Ông lão", "Bà cụ", "Nông dân", "An"].map((name, i) => ({
      name,
      recipe: i,
    })),
    "vi",
  );
  assert.deepEqual(
    cast.map((a) => a.character_id),
    [
      "character/grandpa",
      "character/grandma",
      "character/farmer",
      "character/child",
    ],
  );
  assert.deepEqual(lockCast([...cast].reverse(), "vi", cast).reverse(), cast);
  assert.ok(cast.every((a) => a.identity_locked));
});
