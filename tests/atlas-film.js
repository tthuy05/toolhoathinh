// Editorial preview of the catalog. This silent clip is not a narrated episode.
import { createCanvas } from "@napi-rs/canvas";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { catalog, painter, libraryEntries } from "../lib/science/catalog.js";
import { box, p } from "../lib/science/style.js";
import fs from "node:fs";
const dst = "data/v4/atlas";
fs.mkdirSync(dst, { recursive: true });
const movie = dst + "/catalog.mp4";
const stage = createCanvas(1280, 720),
  c = stage.getContext("2d");
const encoder = spawn(
  "ffmpeg",
  [
    "-v",
    "error",
    "-y",
    "-f",
    "rawvideo",
    "-pix_fmt",
    "rgba",
    "-s",
    "1280x720",
    "-r",
    "24",
    "-i",
    "pipe:0",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "17",
    "-movflags",
    "+faststart",
    movie,
  ],
  { windowsHide: true, stdio: ["pipe", "ignore", "inherit"] },
);
const done = once(encoder, "close");
try {
  for (let i = 1; i <= 15; i++) {
    const items = catalog.filter((r) => r.domain === i),
      draw = await Promise.all(items.map((r) => painter(r.id)));
    const cols = Math.min(5, Math.ceil(Math.sqrt(items.length * 1.6))),
      rows = Math.ceil(items.length / cols);
    const width = 1170 / cols,
      height = 536 / rows;
    for (let frame = 0; frame < 36; frame++) {
      box(c, 0, 0, 1280, 720, p.cloud);
      c.fillStyle = p.ink;
      c.font = "bold 39px Arial";
      c.textAlign = "left";
      c.fillText(
        "Mây Studio    /    " +
          libraryEntries.find((x) => x.id === items[0].id).group,
        64,
        74,
      );
      for (const [j, r] of items.entries()) {
        const x = 55 + (j % cols) * width,
          y = 112 + Math.floor(j / cols) * height;
        const [, , w, h] = r.viewBox;
        box(c, x + 6, y + 4, width - 12, height - 8, r.style.background, 19);
        draw[j](
          c,
          x + width / 2,
          y + height * 0.405,
          (Math.min(width - 30, height - 46) * w) / Math.max(w, h),
          frame / 24,
        );
        c.font = "bold 21px Arial";
        c.fillStyle = i === 13 ? p.cloud : p.ink;
        c.textAlign = "center";
        c.fillText(r.labels.vi, x + width / 2, y + height - 17, width - 18);
      }
      if (!encoder.stdin.write(Buffer.from(stage.data())))
        await once(encoder.stdin, "drain");
    }
  }
} finally {
  encoder.stdin.end();
}
if ((await done)[0]) throw Error("Không thể mã hoá");
execFileSync(
  "ffmpeg",
  ["-v", "error", "-xerror", "-i", movie, "-f", "null", "-"],
  { windowsHide: true },
);
console.log("OK", movie, "540 frames");
