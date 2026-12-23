import test from "node:test";
import assert from "node:assert/strict";
import { check, parse } from "./chapters.js";
import { lightPath } from "../lib/science/rainbow.js";
test("sunlight bends, reflects and leaves the drop on the sun-facing side", async () => {
  const rows = await check(
    "rainbow",
    "arc sunlight drop enter reflect split arc",
  );
  assert.equal(rows[0].drops, undefined);
  assert.equal(rows.at(-1).drops, true);
  assert.deepEqual(
    rows.slice(2, 6).map((s) => s.to),
    [1, 2, 3, 4],
  );
  for (let k = 0; k < 7; k++) {
    const [a, b, c, d, e] = lightPath(k);
    for (const [x, y] of [b, c, d])
      assert.ok(Math.abs(Math.hypot(x - 67, y + 49) - 100) < 1e-5);
    assert.ok(
      a[0] < b[0] && b[0] < c[0] && d[0] < c[0] && e[0] < d[0] && e[1] > d[1],
    );
    const normal = ([x, y]) =>
      (x - c[0]) * (c[0] - 67) + (y - c[1]) * (c[1] + 49);
    assert.ok(Math.abs(normal(b) - normal(d)) < 1e-5);
  }
  assert.notDeepEqual(lightPath(0)[4], lightPath(6)[4]);
  assert.notEqual(parse("Hôm nay không thấy cầu vồng.")[0]?.kind, "rainbow");
});
