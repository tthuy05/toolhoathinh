import { createCanvas } from "@napi-rs/canvas";
import test from "node:test";
import assert from "node:assert/strict";
import { captionLayout } from "../lib/v2/scene.js";
const line =
  "Hãy nhìn gần những khe nhỏ trong đá, nước ngầm nằm cả trong những khoảng trống này.";
test("burned captions balance across rows without dropping or splitting words", () => {
  const c = createCanvas(1, 1).getContext("2d");
  for (const [limit, h, n] of [
    [1438, 108, 34],
    [738, 192, 40],
  ]) {
    const result = captionLayout(c, line, limit, h, n);
    assert.equal(result.lines.join(" "), line);
    assert.ok(result.lines.length >= 2);
    for (const row of result.lines)
      assert.ok(c.measureText(row).width <= limit && row.includes(" "));
    assert.ok(result.lines.length * result.size * 1.18 + 18 <= h);
    c.font = "11px Arial";
    captionLayout(c, line, limit, h, n);
    assert.equal(c.font, result.font);
  }
});
