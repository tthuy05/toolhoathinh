import { softOnset } from "../lib/story/onset.js";
import test from "node:test";
import assert from "node:assert/strict";
import { settings, plan } from "../lib/plan.js";
import { alignSpeech, spokenNumbers } from "../lib/story/timing.js";
import { preflight } from "../lib/knowledge/qa.js";
const story = { topic: "Vì sao cầu vồng có nhiều màu?" };
test("settings rebuild story and prevent passing a forged script or score", () => {
  const o = settings.parse({ preset: "knowledge", story });
  assert.ok(o.script.startsWith("Vì sao"));
  assert.deepEqual(settings.parse(o), o);
  assert.equal(settings.safeParse({ ...o, script: "Lời khác" }).success, false);
  assert.equal(
    settings.safeParse({
      preset: "knowledge",
      story: { topic: "Lạ quá", score: 100 },
    }).success,
    false,
  );
  assert.equal(settings.safeParse({ story }).success, false);
  assert.equal(settings.safeParse({ preset: "knowledge" }).success, false);
  const b = plan(o);
  assert.ok(b.story.score.total >= 85);
  assert.ok(
    b.shots.every(
      (s) =>
        s.story.role &&
        s.story.evidence.length &&
        s.story.focus &&
        s.story.action,
    ),
  );
  assert.ok(new Set(b.shots.map((s) => s.story.rate)).size > 1);
  assert.equal(preflight(b, o).visualPlan.conflict, 0);
  assert.ok(!plan({ preset: "knowledge", script: o.script }).story);
});
test("sample boundary after a question is shared by caption and action", () => {
  const s = {
    text: "A? B",
    spoken: "A? B",
    beats: [{ text: "A?" }, { text: "B" }],
  };
  const cues = [
    { line: "A?", from: 0, end: 8 },
    { line: "B", from: 8, end: 40 },
  ];
  const phones = [
    { phone: "a", start: 0 },
    { phone: "?", start: 40 },
    { phone: "b", start: 60 },
  ];
  assert.equal(
    alignSpeech(s, cues, phones, { sampleRate: 100, lead: 10 }, 40, {
      fps: 20,
      language: "en",
    }),
    "phones",
  );
  assert.equal(cues[0].end, 14);
  assert.equal(s.beats[1].from, 14);
  assert.equal(
    alignSpeech(s, cues, [], { sampleRate: 100, lead: 10 }, 40, { fps: 20 }),
    "estimated",
  );
});
test("normalize small measurements and acronyms only on the speech track", () => {
  assert.equal(
    spokenNumbers("CO₂ ở 25 độ C", "vi"),
    "xê ô hai ở hai mươi lăm độ C",
  );
  assert.equal(
    spokenNumbers("CO₂ at 25 degrees", "en"),
    "C O two at 25 degrees",
  );
});
test("gentle gain suppresses long breath before voice and leaves consonants alone", () => {
  const raw = new Int16Array(22050);
  raw.fill(155, 500, 6200);
  raw.fill(120, 6800, 8500);
  raw.fill(3200, 8500);
  const end = softOnset(raw, [{ start: 4800 }], 22050);
  assert.ok(end >= 6000 && end < 6800);
  assert.equal(softOnset(raw.subarray(7900), [{ start: 10 }], 22050), 0);
  assert.equal(softOnset(new Int16Array(22050), [{ start: 3000 }], 22050), 0);
});
test("when the narrator has no token timestamps, prefer a measured pause near a cue boundary", () => {
  const raw = new Int16Array(3000).fill(1900);
  raw.fill(0, 1380, 1540);
  const s = {
    text: "Red sky",
    spoken: "Red sky",
    beats: [
      { text: "Red", from: 0, end: 26 },
      { text: "sky", from: 26, end: 60 },
    ],
  };
  const cues = [
    { line: "Red", from: 0, end: 26 },
    { line: "sky", from: 26, end: 60 },
  ];
  assert.equal(
    alignSpeech(
      s,
      cues,
      [],
      { sampleRate: 1000, lead: 0 },
      60,
      { fps: 20 },
      raw,
    ),
    "pauses",
  );
  assert.ok(cues[0].end >= 28 && cues[0].end <= 30);
  assert.equal(cues[1].from, s.beats[0].end);
});
