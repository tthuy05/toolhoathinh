import test from "node:test";
import assert from "node:assert/strict";
import { check, parse } from "./chapters.js";
import { soilParticle, hill } from "../lib/science/forest.js";
import { arrange } from "../lib/science/lessons.js";
test("hypothetical hillside changes cover before showing particle runoff", async () => {
  const rows = await check("forest", "trees canopy roots bare erosion compare");
  assert.deepEqual(
    rows.map((s) => s.to),
    [0, 0, 0, 1, 1, 0],
  );
  for (const s of rows)
    assert.match(arrange(s, 1600, 900).labels[0].rows.join(" "), /Giả định/);
  for (let i = 0; i < 50; i++) {
    const a = soilParticle(0, i / 20),
      b = soilParticle(0, (i + 1) / 20);
    assert.ok(a.x < b.x && Math.abs(a.y - hill(a.x)) < 9);
  }
  assert.ok(hill(-200) < hill(200));
  assert.notEqual(
    parse("Sườn đồi có cây được trồng thêm vào mùa xuân.")[0]?.kind,
    "forest",
  );
});
