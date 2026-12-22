import test from "node:test";
import assert from "node:assert/strict";
import { settings, plan } from "../lib/plan.js";
import { preflight } from "../lib/knowledge/qa.js";
import { mix } from "../lib/audio.js";
test("tail-gland and species cues require their own source evidence and travel with a visual master", () => {
  const vi =
    "Vịt rỉa lông. Vịt dùng mỏ chải lông và phân bố dầu từ tuyến gần đuôi. Không phải con vịt nào cũng chỉ bơi trên mặt nước.";
  const en =
    "The duck preens. The duck preens and spreads oil from a gland near its tail. Not every duck stays at the surface.";
  const a = plan({ preset: "knowledge", script: vi });
  const o = settings.parse({
    preset: "knowledge",
    script: en,
    language: "en",
    visualSource: vi,
  });
  const b = plan(o);
  assert.deepEqual(a.master, b.master);
  for (const board of [a, b]) {
    assert.deepEqual(
      board.shots.map((x) => x.pondCue),
      [undefined, "gland", "species"],
    );
  }
  b.shots[0].pondCue = "gland";
  assert.equal(preflight(b, o).fixes.length, 1);
  assert.equal(b.shots[0].pondCue, undefined);
  assert.equal(
    plan({ preset: "knowledge", script: "Vịt rỉa lông nhưng không bôi dầu." })
      .shots[0].pondCue,
    undefined,
  );
});
test("speech mix rolls off large samples, preserves quiet syllables and sample timing", () => {
  const raw = Int16Array.from({ length: 22050 }, (_, i) =>
    i % 25 === 0 ? -32000 : 2000,
  );
  const o = settings.parse({
    preset: "knowledge",
    script: "Thử giọng đọc.",
    volume: 120,
  });
  const { audio, sync } = mix(plan(o).shots[0], o, null, { raw, phones: [] });
  assert.equal(sync.speechSamples, raw.length);
  const samples = new Int16Array(
    audio.buffer,
    audio.byteOffset + 44,
    (audio.length - 44) / 2,
  );
  assert.ok(samples.every((x) => Math.abs(x) <= 23500));
  assert.ok(samples[sync.lead + 5001] > 2000);
  assert.ok(samples[sync.lead + 5000] < -16000);
});
