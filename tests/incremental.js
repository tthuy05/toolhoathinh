import { plan, settings } from "../lib/plan.js";
import { render } from "../lib/render.js";
import { checksum } from "../lib/knowledge/qa.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const dir = fs.mkdtempSync("data/v4/Thử dựng ");
console.log(dir);
globalThis.fetch = () => {
  throw Error("offline");
};
const script =
  "Vịt nổi trên mặt ao.\n\nĐàn kiến đi theo hàng.\n\nCá thở bằng mang.";
const base = {
  script,
  preset: "knowledge",
  height: 540,
  quality: "fast",
  language: "vi",
  rate: 129,
};
const report = [];
const run = async (name, options, tts, hits) => {
  const out = dir + "/" + name;
  const o = settings.parse({ ...base, ...options }),
    b = plan(o);
  assert.equal(b.shots.length, 3);
  const r = await render(o, b, dir, out);
  const item = {
    name,
    video: r.hits,
    tts: r.qa.metrics.ttsHit,
    mux: r.qa.finalHit,
    seconds: r.seconds,
    encoder: r.encoder.name,
    checksum: r.qa.sha256,
    bytes: r.bytes,
    frames: r.frames,
  };
  console.log(item);
  report.push(item);
  fs.writeFileSync(dir + "/report.json", JSON.stringify(report, null, 2));
  assert.equal(item.tts, tts);
  assert.equal(item.video, hits);
  assert.equal(r.qa.decode, true);
  return item;
};
const cold = await run("cold", {}, 0, 0),
  warm = await run("warm", {}, 3, 3);
assert.equal(warm.mux, true);
assert.equal(warm.checksum, cold.checksum);
const edit = await run(
  "edit",
  { script: script.replace("đi theo hàng", "bò thành một hàng dài") },
  2,
  2,
);
assert.notEqual(edit.checksum, cold.checksum);
const quiet = await run("mix", { volume: 70, music: true }, 3, 3);
assert.notEqual(quiet.checksum, cold.checksum);
assert.equal(quiet.mux, false);
await run("captions", { subs: false }, 3, 0);
await run("tempo", { rate: 150 }, 0, 0);
await run(
  "locale",
  {
    language: "en",
    rate: 152,
    visualSource: script,
    script:
      "The duck floats on the pond.\n\nThe ants walk in a line.\n\nFish breathe through gills.",
  },
  0,
  0,
);
const shot = JSON.parse(fs.readFileSync(dir + "/cold/timeline.json"))[1];
fs.writeFileSync(dir + "/cache/" + shot.key + ".mp4", "corrupt");
const repair = await run("repair", {}, 3, 2);
assert.equal(repair.mux, false);
assert.equal(await checksum(dir + "/cold/film.mp4"), cold.checksum);
console.log("PASS");
