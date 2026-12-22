import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { Graph, contains, intersects, wrap } from "../lib/science/layout.js";
import { arrange } from "../lib/science/lessons.js";
import { createCanvas } from "@napi-rs/canvas";
import { plan, settings } from "../lib/plan.js";
import { resolve } from "../lib/render.js";
import { vietStage } from "../lib/v2/scene.js";
test("parent coordinates, masks, motion bounds and label collision", () => {
  const g = new Graph(1600, 900);
  g.add("hinge", "pivot", 670, 560, 8, 8, { r: Math.PI / 2, k: 2 });
  g.add("load", "weight", 55, 0, 30, 52, { parent: "hinge", mask: "water" });
  const b = g.snapshot().nodes[1];
  assert.deepEqual(b.bounds.map(Math.round), [618, 640, 104, 60]);
  assert.throws(() => g.add("hinge", "duplicate", 140, 140, 80));
  assert.throws(() =>
    g.add("invalid", "missing", 180, 160, 20, 20, { parent: "unknown" }),
  );
  assert.throws(() => g.snapshot(0.2, { load: { x: -120 } }), /mặt cắt/);
  assert.throws(() => g.snapshot(0.2, { hinge: { x: NaN } }));
  const a = g.label("weight", "Trọng lực", 670, 665, 400);
  assert.ok(a.adjusted);
  assert.equal(intersects(a.bounds, b.bounds), false);
  assert.throws(() => wrap("a".repeat(1000), 340, 38));
});
test("all lesson geometries fit both languages with custom subtitle margins", () => {
  for (const locale of ["vi", "en"])
    for (const [w, h] of [
      [900, 1600],
      [1600, 900],
    ])
      for (const safeBottom of [0, 6, 12])
        for (const kind of ["solar", "pulley", "balance", "buoyancy"]) {
          const g = arrange({ kind, locale, safeBottom }, w, h);
          const f = g.snapshot();
          for (const n of f.nodes) assert.ok(contains(f.safe, n.bounds));
          for (const [i, l] of f.labels.entries()) {
            assert.ok(contains(f.safe, l.bounds));
            assert.equal(intersects(f.caption, l.bounds), false);
            assert.ok(
              !f.labels.slice(0, i).some((m) => intersects(l.bounds, m.bounds)),
            );
          }
          if (kind === "balance")
            assert.equal(f.nodes[1].rect[3], f.nodes[2].rect[3]);
          if (kind === "solar")
            assert.ok(
              w > h
                ? f.nodes[0].world.x < f.nodes[1].world.x
                : f.nodes[0].world.y < f.nodes[1].world.y,
            );
        }
});
test("production renderer uses landscape and portrait compositions", async () => {
  const sheet = createCanvas(1380, 1092),
    c = sheet.getContext("2d");
  c.fillStyle = "#273845";
  c.fillRect(0, 0, 1380, 1092);
  for (const portrait of [false, true]) {
    const o = settings.parse({
      preset: "knowledge",
      script: fs.readFileSync("fixtures/knowledge/framing.txt", "utf8"),
      portrait,
    });
    const rows = resolve(plan(o), o),
      stage = vietStage(...(portrait ? [720, 1280] : [1280, 720]));
    assert.equal(rows[2].cast.length, 6);
    assert.deepEqual(
      rows.filter((r) => r.s.lesson).map(({ s }) => s.lesson.kind),
      ["balance", "pulley", "solar"],
    );
    for (const [j, { s, cast }] of rows.entries()) {
      s.beats.forEach((b, i) =>
        Object.assign(b, { from: i * 48, end: (i + 1) * 48 }),
      );
      await stage.prepare(s, cast);
      stage.draw(s, cast, 0.6, 1.2, 0, s.text);
      const dir = "data/v4/framing";
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        dir + "/" + (portrait ? "tall" : "wide") + j + ".png",
        stage.canvas.toBuffer("image/png"),
      );
      const col = j % 2,
        row = Math.floor(j / 2),
        x = col * 688,
        y = row * 364;
      if (portrait) c.drawImage(stage.canvas, x + 480, y + 7, 196, 348);
      else c.drawImage(stage.canvas, x + 8, y + 52, 464, 261);
    }
  }
  fs.writeFileSync(
    "data/v4/framing/matrix.jpg",
    sheet.toBuffer("image/jpeg", 92),
  );
});
