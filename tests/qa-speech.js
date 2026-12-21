import fs from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { pack, scene, rig } from "../lib/v2/pack.js";
import { skeleton } from "../lib/v2/rig.js";
import { perform } from "../lib/v2/motion.js";
import { blocking, camera } from "../lib/v2/scene.js";
import { probe } from "../lib/render.js";

// Compare the final, decoded AAC against the exact PCM that was muxed.
// This checks timestamps and drift, not pronunciation or phonetic accuracy.
function measure(track, decoded, offset, rate, fps) {
  const range = Math.ceil(rate / fps);
  let best = -1,
    delay;
  const n = Math.min(track.length - range, 2 * rate);
  for (let lag = -range; lag <= range; lag++) {
    let dot = 0,
      xx = 0,
      yy = 0;
    for (let k = range; k < n; k += 17) {
      const x = track[k],
        y = decoded[offset + k + lag];
      dot += x * y;
      xx += x * x;
      yy += y * y;
    }
    const score = dot / Math.sqrt(xx * yy);
    if (score > best) {
      best = score;
      delay = lag;
    }
  }
  assert.ok(best > 0.85, "Audio mismatch " + best);
  assert.ok(Math.abs(delay) < rate / fps / 2, "Audio offset " + delay);
  return { delay, correlation: +best.toFixed(5) };
}
async function check(root, cache = root + "/cache") {
  const file = root + "/film.mp4";
  const timeline = JSON.parse(fs.readFileSync(root + "/timeline.json", "utf8"));
  const { width, height, r_frame_rate } = probe(file).streams.find(
    (s) => s.codec_type === "video",
  );
  const fps = Number(r_frame_rate.split("/")[0]);
  const call = (args) =>
    execFileSync("ffmpeg", ["-v", "error", "-i", file, ...args], {
      windowsHide: true,
      maxBuffer: 32 * 1024 * 1024,
      timeout: 90000,
    });
  const rate = 22050;
  const pcm = call([
    "-vn",
    "-ar",
    String(rate),
    "-ac",
    "1",
    "-f",
    "s16le",
    "-",
  ]);
  const decoded = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
  const results = [];
  for (const [i, s] of timeline.entries()) {
    const bytes = fs.readFileSync(cache + "/" + s.key + ".wav");
    const track = new Int16Array(
      bytes.buffer,
      bytes.byteOffset + 44,
      (bytes.length - 44) / 2,
    );
    const offset = Math.round((s.start * rate) / fps);
    assert.equal(s.phonemeRate, rate);
    assert.ok(
      s.phonemes.every((p) => p.end <= track.length && p.start >= rate * 0.1),
    );
    assert.equal(s.visemes.length, s.frames);
    assert.equal(!!s.speaker, s.visemes.some(Boolean));
    results.push({
      shot: i + 1,
      voice: s.sound,
      ...measure(track, decoded, offset, rate, fps),
    });
  }
  const summary = {
    rate,
    maxOffsetSamples: Math.max(...results.map((x) => Math.abs(x.delay))),
    minCorrelation: Math.min(...results.map((x) => x.correlation)),
    shots: results,
  };
  fs.writeFileSync(root + "/sync.json", JSON.stringify(summary, null, 2));
  console.log(
    root,
    results.length,
    "shots",
    summary.maxOffsetSamples,
    "samples",
    summary.minCorrelation,
    "min correlation",
  );
  const shot = timeline.find((s) => s.speaker && s.text.includes("cảm ơn ông"));
  assert.ok(shot);
  const index = shot.cast.findIndex((a) => a.id === shot.speaker);
  const actor = shot.cast[index];
  const layout = scene(shot.place, width > height ? "16x9" : "9x16");
  const positions = blocking(layout, shot.cast, shot).map((p, i) => ({
    ...p,
    id: shot.cast[i].id,
  }));
  const pos = positions[index],
    scale =
      pos.scale * pack.characters[actor.character_id].recommended_scene_scale;
  const r = rig(actor.character_id, "front");
  const samples = [];
  for (const v of ["A", "U", "MBP", "O", "", "I", "FV", "E"]) {
    const spans = [];
    for (let f = 0; f < shot.frames;) {
      let end = f + 1;
      while (end < shot.frames && shot.visemes[end] === shot.visemes[f]) end++;
      if (v === shot.visemes[f] && (v || (f > 0 && end < shot.frames)))
        spans.push({ f, length: end - f });
      f = end;
    }
    const span = spans.sort((a, b) => b.length - a.length)[0];
    if (!span) continue;
    const frame = span.f + Math.floor((span.length - 1) / 2);
    samples.push({ frame, v });
  }
  assert.ok(samples.length >= 6);
  const out = createCanvas(1000, 562),
    ctx = out.getContext("2d");
  ctx.fillStyle = "#2d2722";
  ctx.fillRect(0, 0, 1000, 562);
  ctx.fillStyle = "#ffe3a5";
  ctx.font = "bold 22px Arial";
  ctx.fillText(
    "An    /    Cháu cảm ơn ông! Mình đi thăm vườn trước nhé?",
    18,
    34,
  );
  for (const [i, { frame, v }] of samples
    .sort((a, b) => a.frame - b.frame)
    .entries()) {
    const t = frame / (shot.frames - 1);
    const cam = camera(layout, shot, t, positions);
    const pose = perform(r, actor, shot, t, frame / fps, v, 0);
    const head = skeleton(r, pose).head;
    const factor = width / layout.canvas[0];
    const cx =
      factor * (cam.x + cam.zoom * (pos.x + (head.x - 100) * scale * pos.dir));
    const cy = factor * (cam.y + cam.zoom * (pos.y + (head.y - 190) * scale));
    const side = 2 * Math.round(49 * scale * cam.zoom * factor);
    const at = (shot.start + frame) / fps;
    const bytes = execFileSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-ss",
        String(at - 0.25 / fps),
        "-i",
        file,
        "-vf",
        "crop=" +
          [
            side,
            side,
            Math.round(cx - side / 2),
            Math.round(cy - side / 2),
          ].join(":"),
        "-frames:v",
        "1",
        "-f",
        "image2pipe",
        "-vcodec",
        "png",
        "-",
      ],
      { windowsHide: true },
    );
    const image = await loadImage(bytes);
    const x = (i % 4) * 250,
      y = 54 + Math.floor(i / 4) * 254;
    ctx.drawImage(image, x + 5, y, 240, 240);
    ctx.fillStyle = "#2d2722";
    ctx.fillRect(x, y + 202, 250, 48);
    ctx.fillStyle = "#fff7e5";
    ctx.font = "bold 17px Arial";
    ctx.fillText(
      (v || "Nghỉ") + "    ·    " + at.toFixed(3) + " s",
      x + 18,
      y + 231,
    );
  }
  fs.writeFileSync(root + "/visemes.jpg", out.toBuffer("image/jpeg", 94));
}
if (process.argv[2]) await check(process.argv[2], process.argv[3]);
else
  for (const sample of ["village", "vertical"])
    await check("data/samples/v2-" + sample + "-piper");
