import { execFileSync } from "node:child_process";
import fs from "node:fs";
import assert from "node:assert/strict";
import { probe } from "../lib/render.js";
import { viewFor, perform } from "../lib/v2/motion.js";
import { rig } from "../lib/v2/pack.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { blocking } from "../lib/v2/scene.js";
import { scene } from "../lib/v2/pack.js";

const piper = process.argv.includes("--piper");
for (const portrait of [false, true]) {
  const root =
    "data/samples/v2-" +
    (portrait ? "vertical" : "village") +
    (piper ? "-piper" : "");
  const read = (name) =>
    JSON.parse(fs.readFileSync(root + "/" + name + ".json"));
  const { board, options } = read("storyboard"),
    timeline = read("timeline");
  const file = root + "/film.mp4";
  const { streams, format } = probe(file),
    v = streams.find((s) => s.codec_type === "video"),
    a = streams.find((s) => s.codec_type === "audio");
  assert.equal(v.codec_name, "h264");
  assert.equal(a.codec_name, "aac");
  assert.equal(v.width, portrait ? 720 : 1280);
  assert.equal(v.height, portrait ? 1280 : 720);
  assert.equal(v.r_frame_rate, "24/1");
  assert.equal(options.style, "viet_v2");
  if (!portrait) assert.ok(+format.duration >= 60 && +format.duration <= 120);
  assert.equal(timeline[0].cast.length, 4);
  const views = new Set(),
    dialogues = new Set(),
    frames = [0];
  let count = 0;
  for (const s of timeline) {
    assert.equal(s.start, count);
    count += s.frames;
    const middle = Math.floor(s.frames / 2);
    if (piper) {
      assert.match(s.sound, /^vi-piper-[0-4]$/);
      assert.equal(s.phonemeRate, 22050);
      assert.ok(s.phonemes.length > 0);
      assert.equal(s.visemes.length, s.frames);
      assert.ok(!s.visemes[0] && !s.visemes.at(-1));
      for (const [k, p] of s.phonemes.entries()) {
        assert.ok(p.start < p.end && p.end <= (s.frames / 24) * s.phonemeRate);
        if (k) assert.ok(p.start >= s.phonemes[k - 1].end);
      }
      assert.equal(s.visemes.some(Boolean), !!s.speaker);
    }
    frames.push(s.start + middle);
    const positions = blocking(
      scene(s.place, portrait ? "9x16" : "16x9"),
      s.cast,
      s,
    );
    if (s.speaker) {
      dialogues.add(s.speaker);
      assert.ok(s.cast.some((c) => c.id === s.speaker));
      assert.ok(s.mouth.some((x) => x > 0));
      assert.equal(s.mouth.at(-1), 0);
    }
    for (const [i, actor] of s.cast.entries()) {
      assert.deepEqual(
        actor,
        board.actors.find((a) => a.id === actor.id),
      );
      assert.ok(actor.identity_locked);
      const view = viewFor(actor, s, positions[i].dir, 0.5);
      views.add(view);
      const r = rig(actor.character_id, view);
      for (let f = 0; f < s.frames; f++) {
        const pose = perform(
          r,
          actor,
          s,
          f / (s.frames - 1),
          f / 24,
          s.visemes?.[f] ?? s.mouth[f],
          100,
        );
        if (s.visemes)
          assert.equal(
            pose.mouth || "",
            s.speaker === actor.id && view !== "back" ? s.visemes[f] : "",
          );
        else
          assert.equal(!!pose.mouth, !!(s.speaker === actor.id && s.mouth[f]));
      }
    }
  }
  assert.equal(count, +v.nb_frames);
  assert.ok(views.size >= 2 && dialogues.size >= 2);
  frames.push(count - 1);
  const ff = (args) =>
    execFileSync("ffmpeg", ["-y", "-v", "error", "-i", file, ...args], {
      windowsHide: true,
      timeout: 180000,
    });
  const cols = 3,
    w = portrait ? 340 : 520,
    h = portrait ? 604 : 292;
  const filter =
    "select=" +
    frames.map((f) => "eq(n\\," + f + ")").join("+") +
    ",scale=" +
    w +
    ":" +
    h +
    ",tile=" +
    cols +
    "x" +
    Math.ceil(frames.length / cols);
  ff(["-vf", filter, "-frames:v", "1", root + "/frames.jpg"]);
  const sheet = await loadImage(root + "/frames.jpg");
  const output = createCanvas(sheet.width, sheet.height);
  const c = output.getContext("2d");
  c.drawImage(sheet, 0, 0);
  for (let i = 0; i < frames.length; i++) {
    const x = (i % cols) * w,
      y = Math.floor(i / cols) * h;
    const pixels = c.getImageData(x, y, w, h).data;
    assert.ok(pixels.some((v, j) => j % 4 !== 3 && v > 130));
    const text =
      (i === 0 ? "Mở đầu" : i === frames.length - 1 ? "Cuối" : "Cảnh " + i) +
      " · " +
      (frames[i] / 24).toFixed(1) +
      " s";
    c.fillStyle = "#302922db";
    c.fillRect(x + 8, y + 8, 139, 25);
    c.font = "bold 14px Arial";
    c.fillStyle = "#fff";
    c.fillText(text, x + 15, y + 26);
  }
  const left = (frames.length % cols) * w,
    top = sheet.height - h;
  if (left) {
    c.fillStyle = "#302922";
    c.fillRect(left, top, sheet.width - left, h);
    c.fillStyle = "#f6d56e";
    c.font = "bold 18px Arial";
    c.fillText("VIỆT 2D    /    V2", left + 30, top + h / 2 - 75);
    c.fillStyle = "#f8f4e7";
    c.font = "bold 32px Arial";
    c.fillText(
      options.title,
      left + 30,
      top + h / 2 - 22,
      sheet.width - left - 60,
    );
    c.font = "20px Arial";
    c.fillText(
      timeline.length +
        " cảnh   ·   " +
        (+format.duration).toFixed(2) +
        " giây",
      left + 30,
      top + h / 2 + 28,
    );
    c.fillText(
      v.width + " × " + v.height + "    /    24 fps",
      left + 30,
      top + h / 2 + 66,
    );
  }
  fs.writeFileSync(root + "/storyboard.jpg", output.toBuffer("image/jpeg", 93));
  console.log(root, format.duration, "seconds", views, dialogues, "QA PASS");
}
