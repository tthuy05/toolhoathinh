import { plan } from "../lib/plan.js";
import { arrange } from "../lib/science/lessons.js";
import { poseAt, eventsFor } from "../lib/science/chapters.js";
import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
const shots = plan({
  preset: "knowledge",
  script: fs.readFileSync("fixtures/knowledge/ants.txt", "utf8"),
}).shots;
test("ants turn individually and step behind the nest rim on their way home", () => {
  assert.deepEqual(
    shots.map((s) => s.lesson.action),
    ["leave", "trail", "macro", "trail", "carry", "carry", "carry"],
  );
  assert.ok(shots.every((s) => s.lesson.treeBase));
  assert.equal(
    plan({ preset: "knowledge", script: "Đàn kiến đi thành hàng." }).shots[0]
      .lesson.treeBase,
    undefined,
  );
  for (let i = 1; i < shots.length; i++)
    assert.equal(shots[i].lesson.from, shots[i - 1].lesson.to);
  for (const size of [
    [900, 1600],
    [1600, 900],
  ])
    for (const safeBottom of [0, 12])
      for (const shot of shots) {
        const spec = { ...shot.lesson, safeBottom };
        const g = arrange(spec, ...size);
        for (let i = 0; i <= 60; i++) {
          const poses = poseAt(spec, g, i / 60);
          const graph = g.snapshot(i / 60, poses);
          if (shot === shots[4] && i === 18) {
            assert.ok(graph.nodes.every((n) => n.screen.k > 0.9));
            assert.ok(Math.abs(poses["ant@1"].r - poses["ant@5"].r) > 1);
            assert.equal(eventsFor({ ...shot, graph }, 100).length, 5);
          }
          if (shot === shots.at(-1) && i === 60) {
            assert.ok(poses["ant@1"].k < 0.05);
            assert.ok(poses["ant@5"].k > 0.95);
          }
        }
      }
});
test("negation, unrelated phrases and explicit pause are distinct", () => {
  const run = (script) => plan({ preset: "knowledge", script }).shots;
  for (const s of run("Đây là kiến thức về cây. Không có đàn kiến ở đây."))
    assert.notEqual(s.lesson?.kind, "colony");
  const [, s] = run("Đàn kiến đi thành hàng. Chúng dừng lại.");
  assert.equal(s.lesson.from, s.lesson.to);
});
