import test from "node:test";
import assert from "node:assert/strict";
import { check, parse } from "./chapters.js";
import { handState } from "../lib/science/fingers.js";
test("fingertips wrinkle gradually only after immersion", async () => {
  const rows = await check(
    "fingers",
    "before soak wrinkle detail compare compare",
  );
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i];
    if (i) assert.deepEqual(handState(a, 0), handState(rows[i - 1], 1));
    for (let j = 0; j <= 60; j++) {
      const q = handState(a, j / 60);
      if (i < 2) assert.equal(q.lines, 0);
      if (q.lines > 0) assert.equal(q.immersion, 1);
    }
  }
  assert.equal(handState(rows[2], 0.5).lines, 0.5);
  assert.notEqual(
    parse("Ngón tay không nhăn khi gặp nước.")[0]?.kind,
    "fingers",
  );
});
