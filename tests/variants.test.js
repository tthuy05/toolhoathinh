import test from "node:test";
import assert from "node:assert/strict";
import { variants, previewVariants } from "../lib/knowledge/variants.js";
const request = {
  options: {
    preset: "knowledge",
    language: "vi",
    script: "Vịt nổi trên mặt ao. Một viên đá chìm xuống.",
  },
  translation: "A duck floats on the pond while a stone sinks.",
  targets: ["vi-wide", "vi-tall", "en-wide", "en-tall"],
};
test("independent aspect jobs share a master even when translation combines sentences", () => {
  const entries = variants(request);
  assert.deepEqual(
    entries.map((x) => x.o.portrait),
    [false, true, false, true],
  );
  assert.equal(new Set(entries.map((x) => x.board.master.id)).size, 1);
  assert.equal(new Set(entries.map((x) => x.o.title)).size, 4);
  assert.equal(previewVariants(entries).shots[1].en, "while a stone sinks.");
  entries[1].board.shots[0].assets.length = 0;
  assert.ok(entries[0].board.shots[0].assets.length);
});
test("variants cannot infer missing translation or accept payment options", () => {
  for (const changes of [
    { translation: "" },
    { translation: request.options.script },
    { payment: { mode: "openai" } },
    { targets: ["en-tall", "en-tall"] },
    { targets: ["es-wide"] },
  ])
    assert.throws(() => variants({ ...request, ...changes }));
});
