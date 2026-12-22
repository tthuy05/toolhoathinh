import assert from "node:assert/strict";
import fs from "node:fs";
import { plan, settings } from "../lib/plan.js";
import { render, validate } from "../lib/render.js";
import { checksum } from "../lib/knowledge/qa.js";
global.fetch = () => {
  throw Error("Unexpected network request");
};
const root = fs.mkdtempSync("data/qa-knowledge-");
const o = settings.parse({
  script: "An gật đầu. Ông lão vẫy tay.",
  preset: "knowledge",
  height: 540,
  subs: false,
});
const b = plan(o),
  build = (rev) => render(o, structuredClone(b), root, root + "/" + rev);
try {
  const a = await build(1);
  assert.equal(a.qa.coverage, 100);
  assert.equal(a.hits, 0);
  const timeline = JSON.parse(fs.readFileSync(root + "/1/timeline.json"));
  const bad = root + "/cache/" + timeline[0].key + ".mp4";
  assert.throws(() => validate(bad, 960, 540, 24, timeline[0].frames, true));
  assert.ok(fs.readFileSync(root + "/1/film.srt", "utf8").includes("vẫy tay"));
  const again = await build(2);
  assert.equal(again.hits, 2);
  assert.ok(again.qa.finalHit);
  assert.equal(again.qa.timingHits, 2);
  fs.writeFileSync(bad, "invalid");
  const repaired = await build(3);
  assert.equal(repaired.hits, 1);
  assert.equal(repaired.qa.fixes[0].shot, 1);
  b.shots[1].camera = "wide";
  const edit = await build(4);
  assert.equal(edit.hits, 1);
  assert.equal(edit.qa.metrics.ttsHit, 2);
  assert.equal(await checksum(root + "/1/film.mp4"), a.qa.sha256);
  assert.ok(!edit.qa.finalHit);
  console.log(
    "PASS offline, AAC, no burn-in, cache, repair, one-shot edit and preserved first export",
    edit.qa.metrics,
  );
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
