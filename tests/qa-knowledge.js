// Independent acceptance check on an existing export. Does not trigger synthesis.
import fs from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { validate, timestamp } from "../lib/render.js";
import { checksum, timelineQA } from "../lib/knowledge/qa.js";
import { narration } from "../lib/knowledge/speech.js";
const runs = process.argv.slice(2);
if (!runs.length)
  runs.push(
    "a-720-wide",
    "b-720-wide",
    "c-720-wide",
    "c-1080-vertical",
    "d-720-wide",
    "debca-720-wide",
  );
for (const run of runs) {
  if (!/^[a-z]+-(540|720|1080)-(wide|vertical)$/.test(run))
    throw Error("Sai tên bản mẫu.");
  const dir = "data/samples/v3-" + run + "/",
    video = dir + "film.mp4",
    load = (name) => JSON.parse(fs.readFileSync(dir + name + ".json", "utf8"));
  const { options: o } = load("storyboard"),
    qa = load("quality"),
    t = load("timeline"),
    source = narration(o.script);
  const total = timelineQA(t, o),
    seconds = total / o.fps;
  const width = (o.height * 16) / 9;
  validate(
    video,
    o.portrait ? o.height : width,
    o.portrait ? width : o.height,
    o.fps,
    total,
    true,
  );
  const sha256 = await checksum(video);
  assert.equal(sha256, qa.sha256);
  assert.ok(qa.decode);
  assert.equal(qa.coverage, 100);
  const srt = fs
    .readFileSync(dir + "film.srt", "utf8")
    .trim()
    .split(/\n\n/);
  assert.equal(srt.at(-1).split("\n")[1].split(" --> ")[1], timestamp(seconds));
  const normalize = (text) => text.replace(/\s+/gu, " ").trim();
  assert.equal(
    normalize(srt.map((x) => x.split("\n").slice(2).join(" ")).join(" ")),
    normalize(o.script),
  );
  const audio = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-xerror",
      "-i",
      video,
      "-vn",
      "-ac",
      "1",
      "-ar",
      "16000",
      "-f",
      "s16le",
      "-",
    ],
    { windowsHide: true, maxBuffer: 70e6, timeout: 120000 },
  );
  const pcm = new Int16Array(audio.buffer, audio.byteOffset, audio.length / 2);
  let peak = 0,
    clips = 0,
    lowest = 1;
  for (const a of pcm) {
    peak = Math.max(peak, Math.abs(a));
    if (Math.abs(a) >= 32767) clips++;
  }
  for (const [i, s] of t.entries()) {
    assert.equal(s.text, source[i].text);
    assert.equal(s.spoken, source[i].spoken);
    const from = Math.round((s.start / o.fps + s.lead / s.sampleRate) * 16000),
      end = from + Math.floor((s.speechSamples * 16000) / s.sampleRate);
    assert.ok(end <= pcm.length);
    const part = pcm.subarray(from, end);
    const rms =
      Math.sqrt(part.reduce((a, b) => a + b * b, 0) / part.length) / 32768;
    lowest = Math.min(lowest, rms);
    assert.ok(rms > 0.004, "silent shot " + (i + 1));
    assert.equal(s.sound, "vi-piper-2");
    assert.ok(s.beats.every((b) => b.from >= 0 && b.end <= s.frames));
    assert.ok(s.overlays.every((a) => a.end <= s.frames && a.start >= 0));
  }
  assert.equal(clips, 0);
  const name = run.split("-")[0];
  if (name === "a") {
    assert.ok(seconds >= 15 && seconds <= 35);
    assert.equal(t[2].receiver, t[3].owner);
    assert.equal(t.at(-1).cast.length, 5);
  }
  if (name === "b") {
    assert.ok(seconds >= 60 && seconds <= 90);
    assert.ok(t.some((s) => s.pond.fish && s.pond.duck));
    assert.ok(t.some((s) => s.target === "soil"));
  }
  if (name === "c") {
    assert.deepEqual(
      t[2].overlays.map((x) => x.direction),
      [1, -1],
    );
    assert.deepEqual(
      t[4].beats.map((b) => b.action),
      ["hold", "walk", "water"],
    );
  }
  if (name === "d") {
    assert.ok(seconds >= 180 && seconds <= 300);
    assert.equal(t[35].cast.length, 1);
    assert.ok(t[35].beats.some((b) => b.action === "water"));
  }
  if (name.length > 1) assert.ok(seconds >= 300 && seconds <= 600);
  const summary = {
    run,
    frames: total,
    seconds,
    shots: t.length,
    beats: qa.beats,
    intents: qa.intents.length,
    hits: qa.hits,
    warnings: qa.warnings,
    peakDb: +(20 * Math.log10(peak / 32768)).toFixed(2),
    lowestRmsDb: +(20 * Math.log10(lowest)).toFixed(2),
    clips,
    sha256,
  };
  fs.writeFileSync(dir + "acceptance.json", JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary));
}
