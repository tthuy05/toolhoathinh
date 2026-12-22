import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
// Always exclude the subtitle band. Sample within the active nodes where possible.
export function region(s, w, h) {
  const g = s.graph,
    actors = new Set(s.events?.map((e) => e.instance));
  const boxes = g?.nodes.filter((n) => actors.has(n.id)).map((n) => n.bounds);
  if (!boxes?.length)
    return [
      Math.round(w * 0.06),
      Math.round(h * 0.12),
      Math.round(w * 0.94),
      Math.round(h * 0.82),
    ];
  const [W, H] = g.canvas;
  return [
    Math.max(
      0,
      Math.floor((Math.min(...boxes.map((b) => b[0])) / W - 0.05) * w),
    ),
    Math.max(
      0,
      Math.floor((Math.min(...boxes.map((b) => b[1])) / H - 0.04) * h),
    ),
    Math.min(
      w,
      Math.ceil((Math.max(...boxes.map((b) => b[0] + b[2])) / W + 0.05) * w),
    ),
    Math.min(
      Math.floor(0.84 * h),
      Math.ceil((Math.max(...boxes.map((b) => b[1] + b[3])) / H + 0.04) * h),
    ),
  ];
}
export function diff(a, b, w, [x, y, r, bottom]) {
  let changed = 0,
    n = 0,
    sum = 0;
  for (let j = y; j < bottom; j++)
    for (let i = x; i < r; i++) {
      const k = (j * w + i) * 4,
        d = Math.max(...[0, 1, 2].map((c) => Math.abs(a[k + c] - b[k + c])));
      n++;
      sum += d;
      if (d >= 18) changed++;
    }
  return {
    pixels: changed,
    ratio: changed / Math.max(1, n),
    mean: sum / Math.max(n, 1),
  };
}
export function checkpoints(s) {
  const times = new Set(
    [0, 0.2, 0.5, 0.8, 1].map((t) => Math.round(t * (s.frames - 1))),
  );
  for (const e of s.events || [])
    for (const n of [e.start, e.end - 1]) {
      if (n > 0 && n < s.frames - 1) times.add(n);
    }
  return [...times].sort((a, b) => a - b);
}
export function movement(s) {
  // The forest cut replaces the scene at its first frame. Only rainfall and erosion move.
  if (s.lesson?.kind === "forest")
    return ["canopy", "erosion", "compare"].includes(s.lesson.action);
  return !!s.events?.some(
    (e) =>
      /^(sink|descend|surface|paddle|swim|enter|align|lift|lower|trail|carry|transport|uptake|infiltrate|preen)$/.test(
        e.action,
      ) ||
      (e.initialState !== undefined && e.initialState !== e.endState),
  );
}
function begin(s, w, h) {
  return {
    samples: checkpoints(s),
    region: region(s, w, h),
    motion: movement(s),
    peakChange: 0,
    peakPixels: 0,
    frames: [],
  };
}
export function assess(data) {
  data.suspect =
    data.motion && (data.peakPixels < 4 || data.peakChange < 0.0008);
  data.frozen = data.motion && data.peakPixels === 0;
  return data;
}
export async function auditMovie(file, rows, o, out) {
  const width = o.quality === "fine" ? 320 : 224;
  const [w, h] = o.portrait
      ? [(width * 9) / 16, width]
      : [width, (width * 9) / 16],
    stride = w * h * 4;
  const metrics = rows.map((s) => begin(s, w, h));
  const decoder = spawn(
    "ffmpeg",
    [
      "-hide_banner",
      "-nostats",
      "-xerror",
      "-i",
      file,
      "-map",
      "0:v:0",
      "-vf",
      "blackframe=98:24,scale=" + w + ":" + h + ":flags=area",
      "-fps_mode",
      "passthrough",
      "-pix_fmt",
      "rgba",
      "-f",
      "rawvideo",
      "pipe:1",
      "-map",
      "0:a:0",
      "-af",
      "ebur128=peak=true:framelog=verbose",
      "-f",
      "null",
      "-",
    ],
    { windowsHide: true, timeout: 600000, stdio: ["ignore", "pipe", "pipe"] },
  );
  let log = "",
    black = false;
  decoder.stderr.on("data", (b) => {
    log = (log + b).slice(-16384);
    if (log.includes("pblack:")) black = true;
  });
  const done = once(decoder, "close");
  const pages = [],
    size = 10;
  const screen = createCanvas(w, h).getContext("2d");
  const thumbnail = screen.createImageData(w, h);
  let page,
    ctx,
    i = 0,
    at = 0,
    cursor = 0,
    buf = Buffer.alloc(stride),
    last;
  function processFrame() {
    const row = rows[i],
      m = metrics[i];
    if (!row) throw Error("Dư khung hình sau giải mã.");
    const f = at - row.start;
    if (m.samples.includes(f)) {
      const j = i % size;
      if (j === 0 && f === 0) {
        page = createCanvas(w * 5, (h + 25) * Math.min(size, rows.length - i));
        ctx = page.getContext("2d");
        ctx.fillStyle = "#203450";
        ctx.fillRect(0, 0, page.width, page.height);
        ctx.font = "14px Arial";
        ctx.fillStyle = "#FFFFFF";
      }
      if (last) {
        const d = diff(last, buf, w, m.region);
        m.frames.push({
          frame: at,
          pixels: d.pixels,
          mean: +d.mean.toFixed(3),
        });
        // Transition fades at the very edges cannot prove subject motion.
        if (f !== row.frames - 1 && last.frame > 0) {
          m.peakChange = Math.max(m.peakChange, d.ratio);
          m.peakPixels = Math.max(m.peakPixels, d.pixels);
        }
      }
      last = Buffer.from(buf);
      last.frame = f;
      const col = [0, 0.2, 0.5, 0.8, 1]
        .map((t) => Math.round(t * (row.frames - 1)))
        .indexOf(f);
      if (col >= 0) {
        thumbnail.data.set(buf);
        screen.putImageData(thumbnail, 0, 0);
        ctx.drawImage(screen.canvas, col * w, j * (h + 25));
        ctx.fillText(
          i + 1 + "  /  " + (at / o.fps).toFixed(2) + " s",
          col * w + 5,
          j * (h + 25) + h + 17,
        );
      }
    }
    if (f === row.frames - 1) {
      last = null;
      assess(m);
      m.sheet = pages.length + 1;
      if (i % size === size - 1 || i === rows.length - 1) {
        const path = "motion-" + m.sheet + ".jpg";
        fs.writeFileSync(out + "/" + path, page.toBuffer("image/jpeg", 90));
        pages.push(path);
      }
      i++;
    }
    at++;
  }
  try {
    for await (const chunk of decoder.stdout) {
      let pos = 0;
      while (pos < chunk.length) {
        const n = Math.min(stride - cursor, chunk.length - pos);
        chunk.copy(buf, cursor, pos, pos + n);
        cursor += n;
        pos += n;
        if (cursor === stride) {
          processFrame();
          cursor = 0;
        }
      }
    }
    const [code] = await done;
    if (code !== 0 || cursor || i !== rows.length)
      throw Error("Giải mã không đủ khung hình. " + log.slice(-280));
    if (black) throw Error("Phát hiện khung hình đen.");
    const integrated = log.match(/\bI:\s+(-?[\d.]+) LUFS/g)?.at(-1);
    const peak = log.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.at(-1);
    if (!integrated || !peak) throw Error("Không đo được mức âm thanh.");
    const audio = {
      lufs: parseFloat(integrated.split(":")[1]),
      truePeakDb: parseFloat(peak.split(":")[1]),
    };
    if (audio.lufs < -60)
      throw Error("Không phát hiện lời đọc có âm lượng sử dụng được.");
    return { metrics, pages, audio, frames: at, sampleSize: [w, h] };
  } finally {
    if (decoder.exitCode === null && decoder.signalCode === null)
      decoder.kill();
  }
}
