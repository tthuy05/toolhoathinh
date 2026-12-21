import fs from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createCanvas } from "@napi-rs/canvas";
import { probe } from "../lib/render.js";

// Extract the same dialogue from both 720p exports, preserving each take's
// natural pace and using the exact shot boundaries recorded by the renderer.
const dest = "data/samples/v2-village-piper";
const versions = ["data/samples/v2-village", dest].map((root) => {
  const timeline = JSON.parse(fs.readFileSync(root + "/timeline.json"));
  const file = root + "/film.mp4";
  const v = probe(file).streams.find((s) => s.codec_type === "video");
  assert.equal(v.r_frame_rate, "24/1");
  assert.equal(v.width, 1280);
  return { timeline, file };
});
const args = ["-v", "error", "-y"],
  filters = [],
  pairs = [];
let frames = 0;
for (const [first, last] of [
  [5, 5],
  [11, 12],
]) {
  for (const [index, { timeline, file }] of versions.entries()) {
    const i = pairs.length;
    const start = timeline[first].start;
    const count = timeline[last].start + timeline[last].frames - start;
    assert.equal(timeline[first].text, versions[0].timeline[first].text);
    args.push("-ss", String(start / 24), "-t", String(count / 24), "-i", file);
    filters.push(
      "[" + i + ":v]setpts=PTS-STARTPTS[v" + i + "]",
      "[" + i + ":a]asetpts=PTS-STARTPTS[a" + i + "]",
    );
    pairs.push({ i, index });
    frames += count;
  }
}
for (const [i, title] of [
  "Bản cũ   /   eSpeak NG",
  "Bản mới   /   Piper",
].entries()) {
  const canvas = createCanvas(316, 56),
    c = canvas.getContext("2d");
  c.fillStyle = "#302922";
  c.beginPath();
  c.roundRect(0, 0, 316, 56, 14);
  c.fill();
  c.fillStyle = i ? "#95e5c0" : "#ffd589";
  c.beginPath();
  c.arc(28, 28, 7, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#fff8ed";
  c.font = "bold 24px Arial";
  c.fillText(title, 49, 36);
  const label = dest + "/label-" + i + ".png";
  fs.writeFileSync(label, canvas.toBuffer("image/png"));
  args.push("-i", label);
  filters.push(
    "[" +
      (pairs.length + i) +
      ":v]split=2[label" +
      i +
      "][label" +
      (i + 2) +
      "]",
  );
}
for (const { i } of pairs)
  filters.push("[v" + i + "][label" + i + "]overlay=24:24[shot" + i + "]");
filters.push(
  pairs.map(({ i }) => "[shot" + i + "][a" + i + "]").join("") +
    "concat=n=4:v=1:a=1[v][a]",
);
const target = dest + "/compare.mp4";
execFileSync(
  "ffmpeg",
  [
    ...args,
    "-filter_complex",
    filters.join(";"),
    "-map",
    "[v]",
    "-map",
    "[a]",
    "-c:v",
    "libx264",
    "-threads",
    "4",
    "-preset",
    "veryfast",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "17",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-movflags",
    "+faststart",
    target,
  ],
  { windowsHide: true, timeout: 120000 },
);
const { streams, format } = probe(target);
assert.equal(+streams.find((s) => s.codec_type === "video").nb_frames, frames);
assert.ok(
  Math.abs(
    +streams.find((s) => s.codec_type === "audio").duration - frames / 24,
  ) < 0.05,
);
console.log(target, format.duration, frames, "frames");
