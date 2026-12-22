import fs from "node:fs";
import assert from "node:assert/strict";
import { plan } from "../lib/plan.js";
import { arrange, prepareLesson } from "../lib/science/lessons.js";
import { poseAt } from "../lib/science/chapters.js";
import { createCanvas } from "@napi-rs/canvas";
export const parse = (script) =>
  plan({ preset: "knowledge", script }).shots.map((s) => s.lesson);
export async function check(name, actions, kind = name) {
  const script = fs.readFileSync("fixtures/knowledge/" + name + ".txt", "utf8");
  const shots = plan({ preset: "knowledge", script }).shots;
  assert.deepEqual(
    shots.map((s) => s.lesson?.action),
    actions.split(" "),
  );
  const canvas = createCanvas(320, 320),
    ctx = canvas.getContext("2d");
  for (const shot of shots) {
    assert.equal(shot.lesson.kind, kind);
    for (const size of [
      [1600, 900],
      [900, 1600],
    ])
      for (const locale of ["vi", "en"]) {
        const s = {
          ...shot.lesson,
          safeBottom: locale === "en" ? 12 : 0,
          locale,
        };
        const g = arrange(s, ...size);
        const frame = await prepareLesson({ ...shot, lesson: s }, ...size);
        for (let j = 0; j <= 36; j++) g.snapshot(j / 36, poseAt(s, g, j / 36));
        ctx.save();
        ctx.scale(0.2, 0.2);
        frame(ctx, 0.6, 1.6);
        ctx.restore();
        assert.equal(
          ctx.getImageData(size[0] / 10, size[1] / 10, 1, 1).data[3],
          255,
        );
      }
  }
  return shots.map((s) => s.lesson);
}
