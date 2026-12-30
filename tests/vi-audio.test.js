import test from "node:test";
import assert from "node:assert/strict";
import { mix, synthesize, utterance } from "../lib/audio.js";
import { installed, narrators } from "../lib/voice-model.js";
import { releaseVoice } from "../lib/piper.js";
import { normalize } from "../lib/knowledge/speech.js";
import { alignSpeech } from "../lib/story/timing.js";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const opts = {
  preset: "knowledge",
  language: "vi",
  volume: 100,
  voice: true,
  sfx: true,
  fps: 24,
  rate: 129,
};
const sample = {
  text: "Một chú chim đang bay.",
  extra: 0,
  sourceIndex: 2,
  pitch: 50,
  sound: narrators.vi.voice,
};
test("check the dry Vietnamese track before any music or bird effect can hide a failure", () => {
  const quiet = new Int16Array(22050);
  const broken = new Int16Array(60000).fill(2200);
  broken.fill(0, 6000, 54000);
  for (const raw of [quiet, quiet.slice().fill(32767), broken]) {
    assert.throws(
      () => mix(sample, opts, null, { raw, phones: [] }),
      /cảnh 3/i,
    );
  }
  const raw = Int16Array.from(quiet, (_, i) => Math.sin(i / 10) * 2000);
  const ok = mix(sample, opts, null, { raw, phones: [] });
  assert.ok(ok.sync.voiceQuality.peak > 0 && ok.sync.voiceQuality.rmsDb < 0);
  assert.equal(
    mix(sample, { ...opts, preset: "dialogue", voice: false }, null, {
      raw: new Int16Array(),
      phones: [],
    }).frames > 0,
    true,
  );
});
test("a silent word between two audible words is not hidden by the scene average", () => {
  const raw = Int16Array.from({ length: 22050 }, (_, i) =>
    Math.round(Math.sin(i / 10) * 3500),
  );
  raw.fill(0, 7000, 11900);
  const phones = [
    { phone: "b", start: 200, end: 6400 },
    { phone: " ", start: 6400, end: 7000 },
    { phone: "tʃ", start: 7000, end: 7900 },
    { phone: "ˈəɜ", start: 7900, end: 11200 },
    { phone: "m", start: 11200, end: 11900 },
    { phone: " ", start: 11900, end: 12000 },
    { phone: "a", start: 12000, end: 20800 },
  ];
  assert.throws(() => mix(sample, opts, null, { raw, phones }), /âm tiết 2/);
  const quietVowel = raw.slice();
  quietVowel.fill(210, 9200, 10600);
  assert.doesNotThrow(() =>
    mix(sample, opts, null, { raw: quietVowel, phones }),
  );
});
test("a corrupted phone clock fails before export", () => {
  assert.throws(
    () =>
      mix(sample, opts, null, {
        raw: new Int16Array(22050).fill(1400),
        phones: [{ phone: "a", start: 200, end: 22550 }],
      }),
    /âm vị/,
  );
});
test(
  "real Vietnamese preview and export expand thousands and preserve caption positions",
  { skip: !installed() },
  async (t) => {
    const cache = fs.mkdtempSync(path.join(os.tmpdir(), "may-voice-"));
    t.after(async () => {
      await releaseVoice();
      fs.rmSync(cache, { force: true, recursive: true });
    });
    const text = "Đi 1.670 km/h. Nhanh quá!";
    const p = await synthesize(text, sample.sound, 50, 129);
    assert.equal(p.phones.filter((q) => q.phone === ".").length, 1);
    const s = {
      ...sample,
      text,
      spoken: normalize(text),
      beats: [{ text: "Đi 1.670 km/h." }, { text: "Nhanh quá!" }],
    };
    const a = await utterance(s, opts, cache, {});
    const stats = {};
    const b = await utterance(s, opts, cache, stats);
    assert(stats.ttsHit);
    assert.deepEqual(a, b);
    assert.equal(a.phones.filter((q) => q.phone === " ").length, 12);
    const { frames, sync } = mix(s, opts, null, a);
    const cues = s.beats.map((b) => ({ line: b.text }));
    assert.equal(
      alignSpeech(s, cues, a.phones, sync, frames, opts, a.raw),
      "phones",
    );
    assert.equal(cues[0].end, cues[1].from);
    assert.equal(cues[0].line, "Đi 1.670 km/h.");
    assert.ok(cues[0].end > frames * 0.5 && cues[0].end < frames);
  },
);

test("the clock uses each custom reading once, even if it spells another key", () => {
  const s = { spoken: "AI tới", beats: [{ text: "NASA" }, { text: "tới" }] };
  const cues = [{ line: "NASA" }, { line: "tới" }];
  const p = [
    { phone: "a", start: 0 },
    { phone: " ", start: 100 },
    { phone: "t", start: 250 },
  ];
  const mode = alignSpeech(s, cues, p, { lead: 0, sampleRate: 1000 }, 24, {
    ...opts,
    pronunciation: { NASA: "AI" },
  });
  assert.equal(mode, "phones");
  assert.equal(cues[0].end, 6);
});

test(
  "Quang Huy keeps the elided syllable in context without inserting a pause",
  { skip: !installed() },
  async (t) => {
    t.after(releaseVoice);
    const { phones } = await synthesize(
      "Từ bên kia quỹ đạo, chấm đỏ đã quay lưng về phía ánh nắng.",
      sample.sound,
      50,
      129,
    );
    assert.equal(phones.filter((p) => p.phone === ",").length, 1);
    assert.equal(phones.filter((p) => p.phone === " ").length, 13);
    assert.ok(phones.some((p) => p.phone === "ˈəɜɜɜɜ"));
  },
);

test("long reads split near a clause, never in a measurement or a name", async () => {
  const { phrasePlan } = await import("../lib/vi-narration.js");
  const t =
    "Nơi đây là một vùng đất ngập nước rộng lớn, nhưng khi dòng nước chảy chậm lại thì đàn cá ở thành phố Hồ Chí Minh lại có thêm nơi để ẩn náu.";
  const p = phrasePlan(t, 132, 50);
  assert(p.length >= 2);
  assert(p[0].text.endsWith("lớn,"));
  assert.equal(p.map((q) => q.text).join(" "), t);
  assert(p.some((q) => q.text.includes("Hồ Chí Minh")));
  assert(p.every((q) => q.text.split(" ").length <= 24));
  assert(p[0].pause > 0);
  const q = phrasePlan("Vì sao lại như vậy?", 132, 50)[0];
  const d = phrasePlan(
    "Một nghìn sáu trăm bảy mươi ki lô mét trên giờ.",
    132,
    50,
  )[0];
  assert(q.pitch > d.pitch && d.rate < 132);
});
