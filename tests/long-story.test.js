import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { plan } from "../lib/plan.js";
const story = (name) =>
  plan({
    preset: "knowledge",
    script: fs.readFileSync("fixtures/knowledge/" + name + ".txt", "utf8"),
  }).shots;
test("starting a new plant section clears germination state", () => {
  const rows = story("water-garden");
  assert.equal(rows.length, 27);
  assert.deepEqual(
    rows.slice(9, 18).map((s) => s.lesson.action),
    [
      "branch",
      "shoot",
      "unfold",
      "plant",
      "roots",
      "uptake",
      "uptake",
      "xylem",
      "xylem",
    ],
  );
  assert.ok(rows.slice(12).every((s) => !s.lesson.growth));
});
test("explicit subject changes win over contextual matches across a full story", () => {
  const groups = [
    "forest:6",
    "aquifer:6",
    "growth:12",
    "paddy:6",
    "gills:8",
    "milling:7",
    "rainbow:7",
  ];
  const shots = story("rain-journey");
  assert.deepEqual(
    shots.map((s) => s.lesson?.kind),
    groups.flatMap((g) => {
      const [kind, n] = g.split(":");
      return Array(Number(n)).fill(kind);
    }),
  );
  assert.ok(shots.every((s) => s.beats.length > 0 && s.target === "lesson"));
  assert.equal(shots[6].lesson.action, "rain");
  assert.equal(shots[7].lesson.action, "infiltrate");
});
