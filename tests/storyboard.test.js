import test from "node:test";
import assert from "node:assert/strict";
import { loadImage } from "@napi-rs/canvas";
import fs from "node:fs";
import { settings, plan } from "../lib/plan.js";
import { storyboard } from "../lib/production/storyboard.js";
import { seriesCast } from "../lib/v2/director.js";
const example = (name) =>
  fs.readFileSync("fixtures/knowledge/" + name + ".txt", "utf8");
test("preview uses source ranges, cast and six shots at a time", async () => {
  const o = settings.parse({ preset: "knowledge", script: example("A") });
  const previous = seriesCast(plan(o));
  const result = await storyboard({ o, previous });
  assert.equal(result.total, 8);
  assert.equal(result.shots.length, 6);
  const more = await storyboard({ o, previous, index: 7 });
  assert.equal(more.start, 6);
  const all = [...result.shots, ...more.shots];
  assert.deepEqual(
    all.map((s) => s.text),
    plan(o, previous).shots.map((s) => s.text),
  );
  for (const s of all) {
    assert.equal(o.script.slice(s.sourceStart, s.sourceEnd), s.text);
    const img = await loadImage(Buffer.from(s.image, "base64"));
    assert.deepEqual([img.width, img.height], [800, 450]);
  }
  await assert.rejects(storyboard({ o, index: 8 }), /Cảnh/);
});
test("portrait preview reports unresolved illustrations and draws selected captions", async () => {
  const o = settings.parse({
    preset: "knowledge",
    script: example("objects"),
    portrait: true,
  });
  const a = await storyboard({ o });
  assert.ok(a.warnings.length);
  assert.ok(a.shots[a.unresolved[0] - 1].warning);
  const img = await loadImage(Buffer.from(a.shots[0].image, "base64"));
  assert.deepEqual([img.width, img.height], [450, 800]);
  const b = await storyboard({ o: { ...o, subs: false } });
  assert.ok(a.shots[0].image !== b.shots[0].image);
});
test("dialogue preview supports both stages and English narration remains English", async () => {
  for (const style of ["viet_v2", "modern_life"]) {
    const o = settings.parse({ style, script: "An: Xin chào ông!" });
    const { shots } = await storyboard({ o });
    assert.ok(shots[0].image.length > 1000);
    assert.equal(shots[0].text, "Xin chào ông!");
  }
  const o = settings.parse({ preset: "knowledge", script: example("lift.en") });
  assert.equal((await storyboard({ o })).language, "en");
});
