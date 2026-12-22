// Select actual frames by presentation time in an exported movie, not storyboard thumbnails.
import fs from "node:fs";
import path from "node:path";
import { execFileSync as run } from "node:child_process";
import { createCanvas, loadImage } from "@napi-rs/canvas";
const [, , movie, output, ...at] = process.argv;
const info = JSON.parse(
  run("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width,height,duration",
    "-of",
    "json",
    movie,
  ]),
).streams[0];
const { width, height, duration } = info;
const times = at.length
  ? at.map(Number)
  : Array.from({ length: 12 }, (_, i) => (i * (duration - 0.15)) / 11);
const cols = width > height ? 3 : 4;
const w = width > height ? 360 : 214,
  h = Math.round((w * height) / width),
  row = h + 24;
const sheet = createCanvas(cols * w, Math.ceil(times.length / cols) * row),
  c = sheet.getContext("2d");
c.fillStyle = "#11212c";
c.fillRect(0, 0, sheet.width, sheet.height);
c.fillStyle = "#fff";
c.font = "15px monospace";
for (const [i, sec] of times.entries()) {
  if (!Number.isFinite(sec) || sec < 0 || sec >= +duration)
    throw Error("Mốc thời gian không hợp lệ");
  const x = (i % cols) * w,
    y = Math.floor(i / cols) * row;
  const frame = await loadImage(
    run("ffmpeg", [
      "-loglevel",
      "error",
      "-ss",
      sec.toFixed(4),
      "-i",
      movie,
      "-frames:v",
      "1",
      "-vf",
      "scale=" + w + ":" + h,
      "-f",
      "image2pipe",
      "-c:v",
      "png",
      "pipe:1",
    ]),
  );
  c.drawImage(frame, x, y);
  c.fillText(sec.toFixed(2) + " s", x + 10, y + h + 17);
}
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, sheet.toBuffer("image/jpeg", 92));
