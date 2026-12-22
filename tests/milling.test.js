import test from "node:test";
import assert from "node:assert/strict";
import { check, parse } from "./chapters.js";
import { grainStage } from "../lib/science/milling.js";
test("hulls separate before the bran is removed", async () => {
  const rows = await check(
    "milling",
    "ear grain husk brown polish white compare",
  );
  assert.deepEqual(
    rows.map((s) => s.to),
    [0, 0, 1, 1, 2, 2, 2],
  );
  for (const [i, s] of rows.entries()) {
    if (i) assert.deepEqual(grainStage(s, 0), grainStage(rows[i - 1], 1));
    for (let j = 0; j < 40; j++) {
      const { hull, bran } = grainStage(s, j / 40);
      if (bran > 0) assert.equal(hull, 1);
    }
  }
  assert.notEqual(parse("Hạt thóc chưa xay.")[0]?.kind, "milling");
});
