import { annotations } from "./knowledge/illustrate.js";
import { scene } from "./v2/pack.js";
import { compose } from "./knowledge/composition.js";
import { timedBeats } from "./knowledge/director.js";
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { loadImage } from "@napi-rs/canvas";
import { stage } from "./art.js";
import { hash, settings } from "./plan.js";
import { mix, utterance } from "./audio.js";
import { voiceFor, neuralIds } from "./voice-model.js";
import { resolveViet } from "./v2/director.js";
import { vietStage } from "./v2/scene.js";
const options = { windowsHide: true, timeout: 120000, encoding: "utf8" };
export function probe(f) {
  return JSON.parse(
    execFileSync(
      "ffprobe",
      ["-v", "error", "-show_streams", "-show_format", "-of", "json", f],
      options,
    ),
  );
}
function validate(f, w, h, fps, n, audio = false) {
  let p = probe(f),
    v = p.streams.find((x) => x.codec_type === "video"),
    a = p.streams.find((x) => x.codec_type === "audio");
  if (
    !v ||
    v.width !== w ||
    v.height !== h ||
    v.codec_name !== "h264" ||
    v.pix_fmt !== "yuv420p" ||
    +v.nb_frames !== n ||
    v.r_frame_rate !== fps + "/1" ||
    (audio &&
      (!a || a.codec_name !== "aac" || Math.abs(+a.duration - n / fps) > 0.12))
  )
    throw Error("Sai thông số video hoặc âm thanh.");
  return {
    width: w,
    height: h,
    fps,
    frames: n,
    duration: n / fps,
    bytes: +p.format.size,
    audio: a?.codec_name,
  };
}
export function timestamp(t) {
  let ms = Math.round(t * 1000);
  return new Date(ms).toISOString().slice(11, 23).replace(".", ",");
}
export function resolve(board, o) {
  if (board.revision) return resolveViet(board, o);
  let seats = new Set(),
    prop = "",
    owner = "",
    seen = new Set(),
    previous = "";
  return board.shots.map((source, i) => {
    let s = { ...source },
      actor = board.actors.find((a) => a.id === s.speaker);
    if (!board.actors.some((a) => a.id === s.focus))
      throw Error("Thiếu nhân vật");
    seen.add(s.focus);
    if (/friend|hai |they |gặp /i.test(s.text) || s.action === "give")
      board.actors.slice(0, 2).forEach((a) => seen.add(a.id));
    let other =
      previous && previous !== s.focus
        ? previous
        : [...seen].find((a) => a !== s.focus);
    let cast = board.actors.filter((a) => a.id === s.focus || a.id === other);
    previous = s.focus;
    s.both = /^(hai |they )/i.test(s.text) && s.action === "sit";
    if (["walk", "run", "jump"].includes(s.action)) seats.delete(s.focus);
    s.seats = [...seats];
    s.sitAfter = s.action === "nod" && /ngồi|sit/i.test(s.text);
    if (s.action === "sit" || s.sitAfter)
      for (let a of cast) if (s.both || a.id === s.focus) seats.add(a.id);
    if (
      s.prop ||
      ["read", "write", "drink", "eat", "give", "pick_up"].includes(s.action)
    ) {
      prop =
        s.prop ||
        prop ||
        { drink: "cup", eat: "apple", write: "pencil" }[s.action] ||
        "book";
      owner = s.focus;
    }
    if (cast.some((a) => a.id === owner)) {
      s.prop = prop;
      s.owner = owner;
    }
    if (s.action === "give") owner = other || s.focus;
    if (s.action === "put_down") prop = "";
    s.sound =
      s.voice !== "auto"
        ? s.voice
        : !actor && o.narrator !== "auto"
          ? o.narrator
          : board.lang === "vi"
            ? "vi"
            : "en-us";
    s.sound = voiceFor(
      s.sound,
      o.tts,
      actor?.role === "adult" ? "farmer" : actor?.role,
    );
    s.pitch = actor
      ? { child: 71, elder: 34, woman: 62, adult: 44 }[actor.role] +
        (actor.recipe % 5)
      : 50;
    return { s, cast };
  });
}
export function captions(text, frames, portrait, balance = false) {
  let parts = [""],
    limit = portrait ? 55 : 111;
  for (let word of text.split(/\s+/)) {
    let next = (parts.at(-1) + " " + word).trim();
    if (next.length > limit && parts.at(-1)) parts.push(word);
    else parts[parts.length - 1] = next;
  }
  if (balance) {
    // Redistribute short final fragments without changing source order.
    for (let i = parts.length - 1; i > 0; i--) {
      let words = parts[i - 1].split(" ");
      while (
        words.length > 1 &&
        parts[i].length + words.at(-1).length + 1 < words.join(" ").length
      ) {
        parts[i] = words.pop() + " " + parts[i];
      }
      parts[i - 1] = words.join(" ");
    }
  }
  let from = 0,
    count = 0;
  return parts.map((line) => {
    count += line.length + 1;
    let end = Math.round(
        (count * frames) /
          (balance
            ? text.trim().replace(/\s+/g, " ").length + 1
            : text.length + 1),
      ),
      cue = { line, from, end };
    from = end;
    return cue;
  });
}
async function encode(file, w, h, o, draw, n, check) {
  let child = spawn(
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
      w + "x" + h,
      "-r",
      String(o.fps),
      "-i",
      "-",
      "-c:v",
      "libx264",
      "-threads",
      "4",
      "-preset",
      o.quality === "fast" ? "ultrafast" : "veryfast",
      "-crf",
      o.quality === "fast" ? "19" : "16",
      "-pix_fmt",
      "yuv420p",
      file,
    ],
    { windowsHide: true, stdio: ["pipe", "ignore", "pipe"], timeout: 240000 },
  );
  let err = "";
  child.stderr.on("data", (b) => (err = (err + b).slice(-500)));
  child.stdin.on("error", () => {});
  let done = once(child, "close");
  done.catch(() => {});
  try {
    for (let i = 0; i < n; i++) {
      if (i % 6 === 0) check(i);
      if (child.stdin.destroyed) throw Error(err || "FFmpeg đã dừng");
      if (!child.stdin.write(draw(i))) await once(child.stdin, "drain");
    }
    child.stdin.end();
    if ((await done)[0]) throw Error("FFmpeg " + err);
  } finally {
    if (child.exitCode === null) child.kill();
  }
}
export async function render(input, board, root, out, progress = () => {}) {
  let o = settings.parse(input),
    start = Date.now(),
    w = (o.height * 16) / 9,
    h = o.height;
  if (o.portrait) [w, h] = [h, w];
  let cache = path.resolve(root, "cache");
  for (let dir of [cache, out]) fs.mkdirSync(dir, { recursive: true });
  let img = o.image
    ? await loadImage(path.resolve("data/assets", o.image + ".png"))
    : null;
  const disk = fs.statfsSync(root),
    estimate =
      board.shots.reduce(
        (n, s) => n + Math.max(2, s.text.length / 14 + s.extra),
        0,
      ) *
      w *
      h *
      o.fps *
      0.08;
  if (disk.bavail * disk.bsize < estimate + 300e6)
    throw Error(
      "Dung lượng dự kiến không đủ. Hãy dọn cache hoặc giảm độ phân giải.",
    );
  let rows = resolve(board, o),
    files = [],
    audio = [],
    cues = [],
    offset = 0,
    hits = 0,
    timeline = [];
  const screen = board.revision ? vietStage(w, h) : stage(w, h);
  for (let [j, { s, cast }] of rows.entries()) {
    if (fs.statfsSync(root).bavail * fs.statfsSync(root).bsize < 500e6)
      throw Error("Còn dưới 500 MB trống.");
    const update = (stage, f = 0, frame = 0) =>
      progress({
        stage,
        index: j + 1,
        total: rows.length,
        percent: Math.floor((96 * (j + f)) / rows.length),
        hits,
        fpsMeasured: Math.round(
          (offset + frame) / Math.max(0.001, (Date.now() - start) / 1000),
        ),
        elapsed: (Date.now() - start) / 1000,
      });
    update("Tổng hợp âm thanh");
    const shotStart = performance.now();
    const track = await utterance(s, o, cache);
    const ttsMs = performance.now() - shotStart;
    let drawMs = 0,
      encodeMs = 0;
    let { sourceIndex, sourceStart, sourceEnd, ...visual } = s;
    if (s.beats)
      visual.beats = s.beats.map(
        ({ id, sourceStart, sourceEnd, ...action }) => action,
      );
    let key = hash([
        board.revision
          ? [
              board.revision,
              s.beats ? "knowledge-4" : "director3-phonemes",
              track.phones,
            ]
          : s.place === "lesson" || s.transition === "fade" || o.image
            ? "rig8"
            : "rig7",
        visual,
        neuralIds.includes(s.sound) ? track.digest : null,
        cast,
        { ...o, script: null, title: null },
      ]),
      base = cache + "/" + key,
      file = base + ".mp4";
    let { frames, mouth, sync } = mix(s, o, base, track),
      segments = captions(s.text, frames, o.portrait, !!board.revision);
    if (s.beats)
      s.beats = timedBeats(s, track, frames, o.fps, sync.lead, sync.sampleRate);
    if (s.beats) {
      const layout = scene(s.place, o.portrait ? "9x16" : "16x9");
      s.layout = compose(layout, cast, s);
      s.overlays = annotations(s, layout, frames);
    }
    if (offset + frames > 1800 * o.fps) throw Error("Video dài quá 30 phút.");
    for (let q of segments)
      cues.push(
        cues.length +
          1 +
          "\n" +
          timestamp((offset + q.from) / o.fps) +
          " --> " +
          timestamp((offset + q.end) / o.fps) +
          "\n" +
          q.line,
      );
    let reuse = false;
    if (
      fs.existsSync(file) &&
      fs.existsSync(base + ".jpg") &&
      fs.existsSync(base + ".ok") &&
      fs.readFileSync(base + ".ok", "utf8") ===
        String(fs.statSync(file).mtimeMs)
    ) {
      try {
        validate(file, w, h, o.fps, frames);
        reuse = true;
        hits++;
      } catch {}
    }
    if (!reuse) {
      if (screen.prepare) {
        update("Nạp cảnh Việt 2D");
        await screen.prepare(s, cast);
      }
      let temp = base + ".partial.mp4";
      const encodeStart = performance.now();
      await encode(
        temp,
        w,
        h,
        o,
        (i) => {
          const drawStart = performance.now();
          screen.draw(
            s,
            cast,
            i / (frames - 1),
            i / o.fps,
            sync.visemes?.[i] ?? mouth[i],
            o.subs ? segments.find((q) => i < q.end)?.line : "",
            o.style,
            img,
          );
          if (i === Math.floor(frames / 2))
            fs.writeFileSync(
              base + ".jpg",
              screen.canvas.toBuffer("image/jpeg", 84),
            );
          const pixels = Buffer.from(screen.canvas.data());
          drawMs += performance.now() - drawStart;
          return pixels;
        },
        frames,
        (i) => update("Dựng hình", i / frames, i),
      );
      encodeMs = performance.now() - encodeStart;
      validate(temp, w, h, o.fps, frames);
      fs.renameSync(temp, file);
      fs.writeFileSync(base + ".ok", String(fs.statSync(file).mtimeMs));
    }
    fs.copyFileSync(base + ".jpg", out + "/" + j + ".jpg");
    progress({
      stage: "Lưu cảnh",
      key,
      frames,
      index: j + 1,
      total: rows.length,
      hits,
      elapsed: (Date.now() - start) / 1000,
      percent: Math.floor((96 * (j + 1)) / rows.length),
    });
    if (s.beats)
      s.metrics = {
        ttsMs,
        drawMs,
        encodeMs,
        elapsedMs: performance.now() - shotStart,
        ttsHit: track.cached,
        videoHit: reuse,
        rss: process.memoryUsage().rss,
      };
    timeline.push({ ...s, cast, start: offset, frames, mouth, ...sync, key });
    offset += frames;
    files.push("file '" + key + ".mp4'");
    audio.push("file '" + key + ".wav'");
  }
  progress({ stage: "Ghép và kiểm tra", percent: 97, hits });
  for (let [name, lines] of [
    ["video", files],
    ["audio", audio],
  ])
    fs.writeFileSync(cache + "/" + name + ".txt", lines.join("\n"));
  let target = path.resolve(out, "film.partial.mp4");
  execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-f",
      "concat",
      "-safe",
      "1",
      "-i",
      "video.txt",
      "-f",
      "concat",
      "-safe",
      "1",
      "-i",
      "audio.txt",
      "-map",
      "0:v",
      "-map",
      "1:a",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-ar",
      "48000",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      target,
    ],
    { ...options, cwd: cache, timeout: 600000 },
  );
  let info = validate(target, w, h, o.fps, offset, true);
  let log = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-xerror",
      "-i",
      target,
      "-vf",
      "blackframe=98:24,metadata=print:file=-",
      "-f",
      "null",
      "-",
    ],
    { ...options, timeout: 600000 },
  );
  if (log.includes("pblack")) throw Error("Phát hiện khung hình đen.");
  fs.writeFileSync(out + "/film.srt", cues.join("\n\n"));
  fs.writeFileSync(out + "/timeline.json", JSON.stringify(timeline));
  fs.renameSync(target, path.resolve(out, "film.mp4"));
  return {
    ...info,
    hits,
    seconds: (Date.now() - start) / 1000,
    ...(screen.stats ? { assetStats: screen.stats } : {}),
  };
}
