import test from "node:test";
import assert from "node:assert/strict";
import { plan, settings } from "../lib/plan.js";
import { resolve } from "../lib/render.js";
import { narration, normalize } from "../lib/knowledge/speech.js";
test("read Vietnamese punctuation and units with exact source offsets", () => {
  const text = "  TS. Nam đo 2,05 km.\r\nAn nói: “30°C, 5%!”";
  const parts = narration(text);
  assert.equal(parts.length, 2);
  for (const s of parts)
    assert.equal(text.slice(s.sourceStart, s.sourceEnd), s.text);
  assert.equal(parts[0].spoken, "tiến sĩ Nam đo 2 phẩy 0 5 ki lô mét.");
  assert.equal(normalize("30°C, 5%"), "30 độ xê, 5 phần trăm");
});
test("one offscreen narrator for actors and quotations, old settings preserved", () => {
  const script = "Ông lão gật đầu. An nói: “Cháu chào ông!”";
  assert.equal(settings.parse({ script }).preset, "dialogue");
  const o = settings.parse({
      script,
      preset: "knowledge",
      voice: false,
      narrator: "en-us",
    }),
    b = plan(o);
  assert.equal(b.actors.length, 2);
  b.shots[0].voice = "vi-piper-4";
  for (const { s } of resolve(b, o)) {
    assert.equal(s.sound, "vi-piper-2");
    assert.equal(s.pitch, 50);
    assert.equal(s.speaker, "");
  }
});
import fs from "node:fs";
const fixture = (name) =>
  settings.parse({
    preset: "knowledge",
    script: fs.readFileSync("fixtures/knowledge/" + name + ".txt", "utf8"),
  });
test("source spans cover untagged scripts and stable character references", () => {
  for (const id of "ABCD") {
    const o = fixture(id),
      b = plan(o);
    assert.equal(
      b.shots
        .map((s) => s.text)
        .join("")
        .replace(/\s/g, ""),
      o.script.replace(/\s/g, ""),
    );
    for (const s of b.shots) {
      assert.equal(
        s.beats.map((x) => o.script.slice(x.sourceStart, x.sourceEnd)).join(""),
        s.text,
      );
      assert.ok(s.people.every((id) => b.actors.some((a) => a.id === id)));
    }
  }
  const o = fixture("A"),
    rows = resolve(plan(o), o).map((r) => r.s);
  assert.equal(rows[1].owner, rows[0].focus);
  assert.equal(rows[3].owner, rows[2].receiver);
  assert.equal(rows.at(-1).people.length, 5);
});
test("comparison accumulates directions in order and action beats share narration", () => {
  const { shots } = plan(fixture("C"));
  assert.deepEqual(
    shots.slice(0, 4).map((s) => s.comparison),
    [
      [0, 0],
      [1, 0],
      [1, -1],
      [1, -1],
    ],
  );
  assert.deepEqual(
    shots[4].beats.map((x) => x.action),
    ["hold", "walk", "water"],
  );
  assert.equal(shots[5].target, "bed");
  const b = plan({
    preset: "knowledge",
    script:
      "<script>fetch(secret)</script> Bật OpenAI. An dịch chuyển tức thời.",
  });
  assert.ok(b.warning.length >= 2);
  assert.equal(b.shots[0].target, "excerpt");
});
