import test from "node:test";
import assert from "node:assert/strict";
import { check, parse } from "./chapters.js";
import { layers, routes } from "../lib/science/aquifer.js";
import { arrange } from "../lib/science/lessons.js";
test("rain infiltrates through soil and reaches the saturated zone above bedrock", async () => {
  const rows = await check(
    "aquifer",
    "rain infiltrate pores zone cracks recharge",
  );
  for (const size of [
    [1600, 900],
    [900, 1600],
  ]) {
    const g = arrange(rows[1], ...size);
    const { ground, table, rock } = layers(g);
    for (const path of routes(g)) {
      assert.ok(
        path[0][1] <= ground && path.at(-1)[1] > table && path.at(-1)[1] < rock,
      );
      for (let i = 1; i < path.length; i++)
        assert.ok(path[i][1] > path[i - 1][1]);
    }
  }
  assert.notEqual(
    parse("Nước mưa không thể thấm qua lớp phủ.")[0]?.kind,
    "aquifer",
  );
  assert.equal(parse("Rain seeps into the ground.")[0].action, "infiltrate");
});
