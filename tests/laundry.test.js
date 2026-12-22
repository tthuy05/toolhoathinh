import test from "node:test";
import assert from "node:assert/strict";
import { check, parse } from "./chapters.js";
import { drying } from "../lib/science/laundry.js";
test("the same shirts dry at different rates with and without wind", async () => {
  const rows = await check("laundry", "wet same wind evaporate carry dry");
  assert.deepEqual(drying(rows[0], 0.9, false), drying(rows[0], 0.9, true));
  for (const s of rows.slice(2)) {
    const still = drying(s, 0.5, false),
      windy = drying(s, 0.5, true);
    assert.ok(!still.wind && windy.wind && still.moisture > windy.moisture);
  }
  assert.notEqual(parse("Không phơi áo ướt ở đây.")[0]?.kind, "laundry");
});
