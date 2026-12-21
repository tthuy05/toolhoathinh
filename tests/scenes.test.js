import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { vietStage, blocking } from "../lib/v2/scene.js";
import { pack, scene } from "../lib/v2/pack.js";
import { lockCast } from "../lib/v2/rig.js";
fs.mkdirSync("data", { recursive: true });
const cast = lockCast(
  ["Ông lão", "An", "Nông dân", "Bà cụ"].map((name, i) => ({
    name,
    id: "c" + i,
    recipe: i,
  })),
  "vi",
);
for (const [aspect, w, h, cols] of [
  ["16x9", 352, 198, 3],
  ["9x16", 180, 320, 5],
])
  test(aspect + " distinct animated layouts", async () => {
    const stage = vietStage(w, h),
      sheet = createCanvas(cols * w, (15 / cols) * h),
      c = sheet.getContext("2d");
    for (const [i, place] of Object.keys(pack.scenes).entries()) {
      const layout = scene(place, aspect);
      const s = {
        place,
        light: "day",
        action: "wave",
        focus: "c0",
        mood: "smile",
        diagram: true,
        wind: true,
        flow: 1,
      };
      let people = i === 0 ? cast : i === 1 ? cast.slice(0, 2) : [];
      for (const a of blocking(layout, cast, s))
        assert.ok(
          a.y < layout.canvas[1] - layout.safe_area.caption_keepout_bottom,
        );
      await stage.prepare(s, people);
      stage.draw(s, people, 0.4, 1, 0, layout.label_vi);
      c.drawImage(stage.canvas, (i % cols) * w, Math.floor(i / cols) * h);
      const before = Buffer.from(stage.canvas.data());
      stage.draw(s, people, 0.7, 1.8, 0, layout.label_vi);
      if (
        ["pond_cross_section", "home_garden", "pig_pen", "rice_field"].includes(
          place,
        )
      )
        assert.ok(!before.equals(stage.canvas.data()), place);
    }
    assert.equal(stage.stats.loads, 15);
    fs.writeFileSync(
      "data/layouts-" + aspect + ".png",
      sheet.toBuffer("image/png"),
    );
  });
