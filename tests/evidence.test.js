import test from "node:test";
import assert from "node:assert/strict";
import { plan, settings } from "../lib/plan.js";
import { evidence } from "../lib/knowledge/evidence.js";
import {
  diff,
  assess,
  movement,
  checkpoints,
} from "../lib/knowledge/decoded.js";
import { preflight } from "../lib/knowledge/qa.js";
import { mentions } from "../lib/knowledge/meaning.js";
test("Vietnamese compounds, movement verbs and time references keep their own roles", () => {
  const read = (text) => mentions({ text, sourceStart: 0 });
  const ids = (text) => read(text).map((x) => x.id);
  assert.deepEqual(ids("Tắc kè bò tiếp."), ["gecko"]);
  assert.ok(ids("Con bò tiếp tục đi.").includes("animals/cow"));
  assert.deepEqual(ids("Mũi tên chỉ hạt đất và mặt vải."), [
    "arrow",
    "props/soil_layer",
    "fabric",
  ]);
  assert.equal(read("Sau cơn mưa.")[0].role, "time");
  assert.equal(read("Mưa rơi.")[0].role, "object");
  assert.equal(read("Người quan sát thấy.")[0].role, "viewpoint");
  assert.equal(read("Người đi bộ.")[0].role, "object");
});
test("evidence follows visible parts as the camera switches to details", () => {
  const o = parse(
    "Trong lọ thủy tinh có dầu ăn và nước. Hãy quan sát những giọt dầu.",
  );
  const [wide, detail] = evidence(plan(o), o).shots;
  assert.ok(
    wide.components.includes("bottle") && !wide.components.includes("drop"),
  );
  assert.ok(
    !detail.components.includes("bottle") && detail.components.includes("drop"),
  );
});
const parse = (script) => settings.parse({ preset: "knowledge", script });
test("source mapping, applicable visuals, unresolved subjects and weak matches are separate", () => {
  const o = parse(
    "Vịt nổi trên mặt ao. Một con ong và một con bướm. Một bộ cộng hưởng.",
  );
  const b = plan(o),
    r = evidence(b, o);
  const q = preflight(b, o);
  assert.equal(q.coverage, 100);
  assert.deepEqual(q.visualPlan, r.summary);
  assert.deepEqual(
    r.shots.map((s) => s.status),
    ["mapped", "review", "unresolved"],
  );
  assert.deepEqual(r.shots[1].missing, ["butterfly"]);
  assert.deepEqual(r.summary.lowConfidence, [2, 3]);
  assert.equal(q.visualPlan.mappedUnits, b.shots[0].text.length);
  assert.ok(r.summary.visualCoverage < 50);
  const [s] = b.shots;
  b.concepts[0].entities[0].absent = true;
  assert.equal(evidence(b, o).shots[0].status, "conflict");
  assert.ok(preflight(b, o).fixes[0].issue.includes("ngữ nghĩa"));
  assert.equal(s.target, "pond");
});
test("master stays identical through draft, standard and high, evidence keeps source ranges", () => {
  const o = parse("Con cá chép bơi trong ao. Nó dừng bơi.");
  assert.equal(o.quality, "standard");
  for (const quality of ["fast", "standard", "fine"]) {
    const b = plan({ ...o, quality });
    assert.deepEqual(b.master, plan(o).master);
    for (const r of evidence(b, o).shots) {
      assert.equal(o.script.slice(...r.range), r.source);
      assert.ok(r.instances.some((a) => a.includes("fish_carp")));
    }
  }
});
test("decoded movement ignores changed captions and does not penalize a static state at a cut", () => {
  const a = Buffer.alloc(100 * 100 * 4),
    b = Buffer.from(a);
  b.fill(255, 80 * 100 * 4);
  const mask = [8, 8, 95, 77];
  const d = diff(a, b, 100, mask);
  assert.equal(d.pixels, 0);
  assert.ok(
    assess({ motion: true, peakPixels: d.pixels, peakChange: d.ratio }).frozen,
  );
  b.fill(240, 30 * 100 * 4, 50 * 100 * 4);
  assert.ok(diff(a, b, 100, mask).ratio > 0.25);
  const s = {
    lesson: { kind: "forest", action: "bare" },
    events: [
      { action: "bare", initialState: 0, endState: 1, start: 3, end: 10 },
    ],
    frames: 55,
  };
  assert.equal(movement(s), false);
  s.lesson.action = "erosion";
  assert.equal(movement(s), true);
  assert.deepEqual(checkpoints(s), [0, 3, 9, 11, 27, 43, 54]);
});
