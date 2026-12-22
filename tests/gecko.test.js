import test from "node:test";
import assert from "node:assert/strict";
import { check, parse } from "./chapters.js";
import { stance } from "../lib/science/gecko.js";
test("gecko keeps a fixed diagonal pair on the wall and holds between steps", async () => {
  const rows = await check("gecko", "climb hold foot hairs contact grip climb");
  for (const [i, s] of rows.entries()) {
    if (i) assert.equal(s.from, rows[i - 1].to);
    for (let j = 0; j <= 60; j++) {
      const { feet, y } = stance(s, j / 60);
      const anchored = feet.filter((f) => f.attached);
      assert.ok(anchored.length >= 2);
      assert.equal(
        anchored.reduce((a, b) => a + b.side, 0),
        0,
      );
      assert.equal(
        anchored.reduce((a, b) => a + b.end, 0),
        0,
      );
      if (s.action !== "climb")
        assert.deepEqual(stance(s, j / 60), stance(s, 0));
      if (j)
        for (const [k, f] of feet.entries()) {
          const old = stance(s, (j - 1) / 60).feet[k];
          if (old.attached && f.attached)
            assert.ok(Math.hypot(f.x - old.x, f.y - old.y) < 0.00001);
        }
      assert.ok(y >= -48 && y <= 48);
    }
  }
  assert.notEqual(parse("Không có tắc kè trên tường.")[0]?.kind, "gecko");
});
