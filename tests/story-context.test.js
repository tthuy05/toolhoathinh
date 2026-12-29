import test from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../lib/story/engine.js";
import { plan } from "../lib/plan.js";
for (const [i, kind] of [
  [3, "solar"],
  [5, "forest"],
  [6, "growth"],
  [7, "laundry"],
])
  test("stay on " + kind + " through implicit references", () => {
    const b = plan({ preset: "knowledge", story: { topic: catalog[i].topic } });
    assert.deepEqual([...new Set(b.shots.map((s) => s.lesson?.kind))], [kind]);
    if (kind === "solar")
      assert.ok(
        b.shots.some(
          (s) => s.text.includes("misses") && s.lesson.motion.to !== 1,
        ),
      );
    if (kind === "forest")
      assert.ok(b.shots.some((s) => s.lesson.action === "erosion"));
    if (kind === "laundry")
      assert.ok(b.shots.some((s) => s.lesson.action === "evaporate"));
  });
test("distinguish rays travelling to the observer from light entering a single drop", () => {
  const b = plan({ preset: "knowledge", story: { topic: catalog[0].topic } });
  assert.ok(b.shots.some((s) => s.lesson.action === "observer"));
});
