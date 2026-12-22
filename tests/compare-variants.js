// Compare completed exports including actual media, timing, identity and source coverage.
import fs from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { checksum, timelineQA } from "../lib/knowledge/qa.js";
import { narrators } from "../lib/voice-model.js";
import { contains, intersects } from "../lib/science/layout.js";
import { validate } from "../lib/render.js";

const [name1, name2, fixture] = process.argv.slice(2);
const flat = (t) => t.replace(/\s+/gu, " ").trim();
const time = (t) =>
  t.split(/[:,]/).reduce((n, x, i) => n * [1, 60, 60, 1000][i] + Number(x), 0);
const read = async (name, locale) => {
  const dir = "data/v4/" + name + "/",
    file = (f) => fs.readFileSync(dir + f, "utf8"),
    load = (f) => JSON.parse(file(f + ".json"));
  const { options: o, board: b } = load("storyboard"),
    rows = load("timeline"),
    q = load("quality");
  assert.equal(o.language, locale);
  assert.equal(load("benchmark").calls, 0);
  assert.equal(q.decode, true);
  assert.equal(q.unresolved.length, 0);
  assert.equal(q.sha256, await checksum(dir + "film.mp4"));
  assert.equal(timelineQA(rows, o), q.frames);
  assert.equal(q.masterId, b.master.id);
  validate(dir + "film.mp4", q.width, q.height, q.fps, q.frames, true);
  execFileSync(
    "ffmpeg",
    ["-v", "error", "-xerror", "-i", dir + "film.mp4", "-f", "null", "-"],
    { windowsHide: true },
  );
  let end = 0;
  const cues = file("film.srt")
    .trim()
    .split(/\r?\n\r?\n/gu);
  const source = cues
    .map((cue, i) => {
      const [id, line, ...text] = cue.split(/\r?\n/u);
      assert.equal(+id, i + 1);
      const [from, to] = line.split(" --> ").map(time);
      assert.ok(
        from >= end && to > from && to <= Math.round(q.duration * 1000),
      );
      end = to;
      return text.join(" ");
    })
    .join(" ");
  assert.equal(flat(source), flat(o.script));
  for (const s of rows) {
    assert.equal(s.sound, narrators[locale].voice);
    assert.equal(s.mouth.length, 0);
    if (s.lesson) {
      assert.equal(s.lesson.locale, locale);
      const { safe, labels, nodes, caption } = s.graph;
      for (const { bounds, rows } of labels) {
        assert.ok(
          contains(safe, bounds) &&
            !intersects(caption, bounds) &&
            !nodes.some((n) => n.focal && intersects(bounds, n.bounds)),
        );
        if (locale === "en") assert.doesNotMatch(rows.join(" "), /[À-ỹ]/u);
      }
    }
  }
  return { rows, q, script: o.script, master: b.master, cues: cues.length };
};
const first = await read(name1, "vi"),
  second = await read(name2, "en");
assert.deepEqual(first.master, second.master);
assert.notEqual(first.q.duration, second.q.duration);
assert.notEqual(
  first.q.width > first.q.height,
  second.q.width > second.q.height,
);
const paired = first.rows.map((a, i) => {
  const b = second.rows[i];
  for (const key of [
    "ducks",
    "stone",
    "assets",
    "place",
    "action",
    "waterAction",
    "target",
    "people",
  ])
    assert.deepEqual(a[key], b[key], key + " " + i);
  assert.equal(a.lesson?.kind, b.lesson?.kind);
  assert.equal(a.text, b.visualText);
  assert.notEqual(a.speechDigest, b.speechDigest);
  const events = (s) =>
    s.events?.map((e) => [e.instance, e.action, e.endState]);
  assert.deepEqual(events(a), events(b));
  return {
    id: first.master.visuals[i].id,
    index: i,
    scene: a.lesson?.kind || a.waterAction || a.target,
    samples: [a.speechSamples, b.speechSamples],
    frames: [a.frames, b.frames],
  };
});
if (fixture === "pond") {
  for (const kind of [
    "sink",
    "buoyancy",
    "balance",
    "displace",
    "down",
    "volume",
    "interlock",
    "preen",
    "repel",
    "feet",
    "paddle",
    "stop",
    "dive",
    "recap",
  ])
    assert.ok(
      paired.some((s) => s.scene === kind),
      kind,
    );
  for (const { q, rows } of [first, second]) {
    assert.ok(q.duration >= 90 && q.duration <= 150);
    const initial = rows[0].ducks[0].identity;
    for (const row of rows)
      assert.equal(
        row.ducks[0].identity === initial,
        row.waterAction !== "dive",
      );
    assert.equal(
      rows.find((s) => s.waterAction === "stop").events.at(-1).action,
      "float",
    );
    assert.deepEqual(
      rows.find((s) => s.waterAction === "dive").events.map((e) => e.action),
      ["descend", "forage", "surface"],
    );
  }
  assert.equal(second.q.height, 1920);
}
const summary = [first, second].map(({ q, cues }) => ({
  voice: q.voice,
  cues,
  seconds: q.duration,
  resolution: [q.width, q.height],
  frames: q.frames,
  sha256: q.sha256,
  warnings: q.warnings,
}));
fs.writeFileSync(
  "data/v4/" + name2 + "/pair.json",
  JSON.stringify({ master: first.master.id, summary, paired }, null, 2),
);
console.log(summary);
