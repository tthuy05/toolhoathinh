import test from "node:test";
import assert from "node:assert/strict";
import { check, parse } from "./chapters.js";
test("a moon moves on request, stays put while explaining scale, then the hypothetical ends", async () => {
  const rows = await check("orbit", "model orbit orbit assume assume real");
  assert.deepEqual(
    rows.map((s) => s.count),
    [1, 1, 1, 2, 2, 1],
  );
  assert.deepEqual(
    rows.map((s) => s.hypothesis),
    [false, false, false, true, true, false],
  );
  for (const [i, s] of rows.entries()) {
    assert.equal(s.from, rows[i - 1]?.to ?? 0);
    assert.equal(s.to > s.from, i === 1);
  }
});
test("moon counts need an explicit hypothetical and do not replace eclipse diagrams", () => {
  for (const question of [
    "What if Earth had two moons?",
    "Giả sử Trái Đất có 2 Mặt Trăng.",
  ]) {
    const [s] = parse(question);
    assert.equal(s?.action, "assume");
    assert.equal(s.count, 2);
  }
  for (const line of [
    "Earth has two moons.",
    "Earth is in the shadow of the Moon.",
    "Không có Trái Đất và Mặt Trăng.",
    "What if Earth had six moons?",
  ])
    assert.notEqual(parse(line)[0]?.kind, "orbit");
});
