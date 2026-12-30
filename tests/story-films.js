// Opt-in offline acceptance run. No project database, generated media or API credentials in Git.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { catalog } from "../lib/story/engine.js";
import { settings, plan } from "../lib/plan.js";
import { render, probe } from "../lib/render.js";
import { narrators } from "../lib/voice-model.js";
const run = process.argv[2];
assert.match(run || "", /^[a-zA-Z0-9_-]{1,48}$/);
const root = path.join("data", "story-check");
fs.mkdirSync(root, { recursive: true });
const dest = path.join(root, run);
fs.mkdirSync(dest);
global.fetch = () => {
  throw Error("Kiểm thử ngoại tuyến");
};
const normal = (text) => text.replace(/\s+/gu, " ").trim();
const clock = (text) =>
  text
    .split(/[:,]/u)
    .reduce((n, x, i) => n * (i === 3 ? 1000 : 60) + Number(x), 0);
const records = [];
for (const [i, { topic, language }] of catalog.entries()) {
  const dir = path.join(dest, String(i + 1));
  const o = settings.parse({
    preset: "knowledge",
    story: { topic, language },
    height: i === catalog.length - 1 ? 1080 : 720,
    portrait: i % 2 === 1,
    rate: narrators[language].preset.rate,
    subs: true,
  });
  const board = plan(o);
  assert.ok(board.story.ready);
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, "board.json"), JSON.stringify(board));
  await render(o, board, root, dir, () => {});
  const read = (name) => fs.readFileSync(path.join(dir, name), "utf8");
  const q = JSON.parse(read("quality.json")),
    rows = JSON.parse(read("timeline.json"));
  const movie = probe(path.join(dir, "film.mp4"));
  const v = movie.streams.find((x) => x.codec_type === "video"),
    a = movie.streams.find((x) => x.codec_type === "audio");
  assert.equal(v.codec_name, "h264");
  assert.equal(a.codec_name, "aac");
  assert.equal(Math.min(v.width, v.height), o.height);
  assert.equal(v.height > v.width, o.portrait);
  assert.ok(
    +v.duration >= 90 &&
      +v.duration <= 300 &&
      Math.abs(v.duration - a.duration) < 0.05,
  );
  assert.ok(q.decode && !q.visual.conflict && !q.visual.unresolved);
  assert.ok(q.audioLevels.truePeakDb < 0 && q.audioLevels.lufs > -24);
  let frame = 0,
    end = 0;
  for (const s of rows) {
    assert.equal(s.start, frame);
    assert.ok(s.story.speechStart >= frame / o.fps - 0.001);
    frame += s.frames;
    assert.ok(
      s.story.speechEnd <= frame / o.fps + 0.001 &&
        s.story.speechEnd > s.story.speechStart,
    );
  }
  assert.equal(+v.nb_frames, frame);
  const cues = read("film.srt")
    .trim()
    .split(/\r?\n\r?\n/u)
    .map((c) => c.split(/\r?\n/u));
  for (const c of cues) {
    const [from, to] = c[1].split(" --> ").map(clock);
    assert.ok(from >= end && from - end <= 1 && to > from);
    end = to;
  }
  assert.ok(Math.abs(end / 1000 - v.duration) < 0.002);
  assert.equal(
    normal(cues.map((c) => c.slice(2).join(" ")).join(" ")),
    normal(o.script),
  );
  records.push({
    topic,
    language,
    duration: v.duration,
    score: board.story.score.total,
    review: q.visual.review,
    frames: frame,
    captions: cues.length,
  });
  fs.writeFileSync(
    path.join(dest, "verified.json"),
    JSON.stringify(records, null, 2),
  );
  console.log(i + 1, topic, v.duration, q.status);
}
