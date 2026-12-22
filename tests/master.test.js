import test from "node:test";
import assert from "node:assert/strict";
import { plan, settings } from "../lib/plan.js";
import { preflight } from "../lib/knowledge/qa.js";
import { resolve } from "../lib/render.js";
import { align } from "../lib/knowledge/master.js";
const pair = (vi, en, extra = {}) =>
  settings.parse({
    preset: "knowledge",
    language: "en",
    visualSource: vi,
    script: en,
    ...extra,
  });
const vi = "Vịt nổi trên mặt ao. Một viên đá chìm xuống.\n\nChân vịt có màng.";
const en =
  "A duck floats on a pond, while a stone sinks.\n\nLook at its feet. They are webbed.";
test("alignment supports both merge and split without rewriting source or changing animal", () => {
  const o = pair(vi, en, { portrait: true });
  const p = settings.parse({ script: vi, preset: "knowledge" });
  const b = plan(o),
    base = plan(p);
  assert.deepEqual(b.master, base.master);
  assert.deepEqual(
    b.mapping.map((x) => x.peers),
    [[0], [0], [1, 2]],
  );
  assert.ok(b.shots[1].text.startsWith("while"));
  assert.equal(b.shots.map((s) => s.text).join(" "), en.replace(/\s+/g, " "));
  assert.equal(preflight(b, o).coverage, 100);
  const ducks = (board, opts) => resolve(board, opts).map((r) => r.s.ducks);
  assert.deepEqual(ducks(base, p), ducks(b, o));
  b.mapping[1].peers = [2];
  assert.throws(() => preflight(b, o), /liên kết/);
});
test("manual cuts cannot divide words and mismatched numbers or negation require review", () => {
  const translated = "The boat moves. It travels 6 km.";
  const o = pair("Tàu không di chuyển. Tàu đi 5 km.", translated, {
    alignment: [translated.indexOf("It")],
  });
  const { warnings, links } = align(o);
  assert.equal(links[0].method, "manual");
  assert.ok(warnings[0].includes("phủ định"));
  assert.ok(warnings[1].includes("số"));
  for (const alignment of [[1], [], [100], [7, 6]])
    assert.throws(() => align({ ...o, alignment }));
  assert.throws(() => pair(vi, ""));
  assert.throws(() => plan(pair(vi, "Duck.")));
});
test("English paraphrase retains pulley and eclipse label keys and shot ids", () => {
  const o = pair(
    "Dây vắt qua ròng rọc.\n\nKhi nhật thực, Mặt Trăng che Mặt Trời.",
    "The rope runs across a fixed pulley.\n\nThe Moon obscures the Sun during an eclipse.",
  );
  const b = plan(o);
  assert.deepEqual(
    b.shots.map((s) => s.lesson.kind),
    ["pulley", "solar"],
  );
  assert.ok(b.shots.every((s) => s.lesson.locale === "en"));
  const updated = plan({ ...o, script: o.script.replace("runs", "passes") });
  assert.deepEqual(b.master, updated.master);
  assert.equal(b.shots.at(-1).text, updated.shots.at(-1).text);
  assert.equal(
    preflight(updated, { ...o, script: o.script.replace("runs", "passes") })
      .unresolved.length,
    0,
  );
});
