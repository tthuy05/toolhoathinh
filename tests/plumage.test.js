import test from "node:test";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { arrange, prepareLesson } from "../lib/science/lessons.js";
import { detailKinds } from "../lib/science/plumage.js";
import { intersects } from "../lib/science/layout.js";
import { settings, plan } from "../lib/plan.js";
import { resolve } from "../lib/render.js";

test("pond close-ups keep the subject and stone across paragraphs", () => {
  const o = settings.parse({
    preset: "knowledge",
    script:
      "Vịt trắng đang nổi trên ao. Một hòn đá chìm xuống.\n\nThân vịt chiếm chỗ trong nước. Lông tơ giữ không khí. Các sợi nhỏ đan vào nhau. Giọt nước trượt trên lông.",
  });
  const shots = resolve(plan(o), o).map((x) => x.s);
  assert.deepEqual(
    shots.slice(2).map((x) => x.lesson?.kind),
    ["displace", "down", "interlock", "repel"],
  );
  for (const s of shots.slice(2)) {
    assert.equal(s.ducks[0].identity, shots[0].ducks[0].identity);
    assert.equal(s.stone, "rock@1");
  }
});
test("all inset labels fit captions and subject on each aspect", () => {
  for (const kind of detailKinds)
    for (const locale of ["en", "vi"])
      for (const safeBottom of [0, 6, 12])
        for (const size of [
          [1600, 900],
          [900, 1600],
        ]) {
          const { labels, nodes, caption } = arrange(
            { kind, locale, safeBottom },
            ...size,
          ).snapshot();
          assert.equal(nodes[0].id, "duck@1");
          assert.ok(
            labels.length &&
              labels.every((l) => !intersects(l.bounds, caption)),
          );
          assert.equal(
            nodes.length,
            ["displace", "below"].includes(kind) ? 1 : 2,
          );
        }
});
test("render with and without lens and track water drop inside the lens", async () => {
  const ctx = createCanvas(1600, 900).getContext("2d");
  for (const kind of detailKinds) {
    const s = {
      stone: "rock@1",
      lesson: { kind, safeBottom: 0, locale: "vi" },
    };
    const draw = await prepareLesson(s, 1600, 900);
    draw(ctx, 0, 0);
    const first = ctx.getImageData(960, 130, 400, 260).data;
    draw(ctx, 0.72, 1.4);
    for (const label of s.graph.labels)
      assert.equal(intersects(label.bounds, [1098, 654, 86, 62]), false);
    if (kind === "repel") {
      const second = ctx.getImageData(960, 130, 400, 260).data;
      assert.ok(
        first.filter((p, i) => Math.abs(p - second[i]) > 50).length > 3000,
      );
    }
  }
});
