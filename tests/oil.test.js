import test from "node:test";
import assert from "node:assert/strict";
import { check, parse } from "./chapters.js";
import { mixing } from "../lib/science/oil.js";
test("cooking oil forms droplets while shaken and settles back on top", async () => {
  const rows = await check(
    "oil",
    "jar layers order shake droplets rise layers",
  );
  for (const [i, s] of rows.entries()) {
    if (i) assert.equal(s.from, rows[i - 1].to);
    for (let j = 0; j < 20; j++) {
      const a = mixing(s, j / 20),
        b = mixing(s, (j + 1) / 20);
      assert.ok(b.boundary >= -90 && b.boundary < 0);
      if (i === 3) assert.ok(a.amount < b.amount);
      else if (i === 5) assert.ok(b.amount < a.amount);
      else assert.equal(a.angle, 0);
    }
  }
  assert.equal(rows.at(-1).to, 0);
  assert.notEqual(parse("Lọ nước này không có dầu ăn.")[0]?.kind, "oil");
});
