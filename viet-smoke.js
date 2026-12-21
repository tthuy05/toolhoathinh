import { plan, settings } from "./lib/plan.js";
import { render } from "./lib/render.js";
import fs from "node:fs";
import assert from "node:assert/strict";
import { releaseVoice } from "./lib/piper.js";
const portrait = process.argv.includes("--vertical");
const piper = process.argv.includes("--piper");
const lines = fs
  .readFileSync("fixtures/scripts/viet_v2_day.txt", "utf8")
  .trim()
  .split(/\r?\n/);
const script = portrait
  ? [...lines.slice(0, 6), lines[8], lines[10], lines[16]].join("\n")
  : lines.join("\n");
const o = settings.parse({
  script,
  style: "viet_v2",
  tts: piper ? "piper" : "espeak",
  height: 720,
  portrait,
  title: "Một ngày ở làng",
  rate: 158,
});
const board = plan(o);
console.log(
  board.actors.map((a) => [a.name, a.character_id]),
  board.warning,
);
console.table(
  board.shots.map(({ focus, speaker, people, place, action, prop }) => ({
    focus,
    speaker,
    people: people.join(","),
    place,
    action,
    prop,
  })),
);
if (!process.argv.includes("--plan")) {
  let calls = 0;
  globalThis.fetch = () => {
    calls++;
    throw Error("network");
  };
  const root =
    "data/samples/v2-" +
    (portrait ? "vertical" : "village") +
    (piper ? "-piper" : "");
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(
    root + "/storyboard.json",
    JSON.stringify({ options: o, board }, null, 2),
  );
  const info = await render(o, board, root, root, (p) => {
    if (p.key) console.log("shot", p.index, p.frames, p.elapsed);
  }).finally(releaseVoice);
  const disk = fs.readdirSync(root, { recursive: true }).reduce((n, f) => {
    const st = fs.statSync(root + "/" + f);
    return n + (st.isFile() ? st.size : 0);
  }, 0);
  console.log({ root, info, disk, calls });
  assert.equal(calls, 0);
  assert.equal(board.shots[0].people.length, 4);
  if (!portrait) assert.ok(info.duration >= 60 && info.duration <= 120);
  fs.writeFileSync(
    root + (info.hits ? "/cache-report.json" : "/report.json"),
    JSON.stringify({ info, disk, calls }, null, 2),
  );
}
