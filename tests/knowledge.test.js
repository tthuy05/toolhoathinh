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
