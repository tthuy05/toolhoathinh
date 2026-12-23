import test from "node:test";
import { createCanvas } from "@napi-rs/canvas";
import assert from "node:assert/strict";
import { headline, candidates } from "../lib/production/covers.js";
import { slug } from "../lib/production/publish.js";
test("cover fits Vietnamese, English and long unbroken titles", () => {
  for (const tall of [true, false])
    for (const s of [
      "Mặt trời và Trái Đất",
      "Clouds above the green forest",
      "Các dòng nước và vùng đất ".repeat(7),
      "Đ".repeat(200),
    ]) {
      const c = createCanvas(1280, 720).getContext("2d"),
        max = tall ? 604 : 1160;
      const fit = headline(c, s, max, tall);
      assert.ok(fit.lines.length <= 2);
      assert.ok(fit.lines.every((l) => c.measureText(l).width <= max));
      if (!fit.lines.length) assert.ok(fit.shortened);
    }
  assert.equal(slug("../../Đất & Nước"), "dat-nuoc");
});
test("candidate selection favors visible subjects and varies poses", () => {
  const list = candidates([
    { target: "excerpt" },
    { goal: "object_focus", waterAction: "sink", ducks: [{ focus: true }] },
    { lesson: { kind: "forces" } },
  ]);
  assert.equal(list[0].index, 1);
  assert.equal(list[1].index, 2);
  const two = candidates([{ lesson: { kind: "lift" } }]);
  assert.notEqual(two[0].t, two[1].t);
});
