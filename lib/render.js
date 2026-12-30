import {
  preflight,
  checkLayout,
  timelineQA,
  sheet,
  checksum,
} from "./knowledge/qa.js";
import { auditMovie } from "./knowledge/decoded.js";
import { evidence } from "./knowledge/evidence.js";
import { tracksFor, duckRevision } from "./science/duck.js";
import { eventsFor, poseAt } from "./science/chapters.js";
import { arrange } from "./science/lessons.js";
import { styleId } from "./science/style.js";
import { annotations } from "./knowledge/illustrate.js";
import { scene } from "./v2/pack.js";
import { compose } from "./knowledge/composition.js";
import { fitSpeech, alignSpeech } from "./story/timing.js";
import { timedBeats } from "./knowledge/director.js";
import fs from "node:fs";
import { publishCache, checkDirectory } from "./production/storage.js";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import {
  detectEncoder,
  software,
  codecArgs,
  requireSpace,
} from "./production/encoder.js";
import { randomUUID, createHash } from "node:crypto";
import { once } from "node:events";
import { loadImage } from "@napi-rs/canvas";
import { stage } from "./art.js";
import { hash, settings } from "./plan.js";
import { mix, utterance } from "./audio.js";
import { voiceFor, neuralIds, englishId } from "./voice-model.js";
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
export function validate(f, w, h, fps, n, audio = false) {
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
      (!a ||
        a.codec_name !== "aac" ||
        Number(a.sample_rate) !== 48000 ||
        !Number(a.duration) ||
        Math.abs(+a.duration - n / fps) > 0.1))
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
    ...(a
      ? {
          avDeltaMs: Math.round(1000 * (+a.duration - n / fps)),
          audioRate: +a.sample_rate,
          channels: a.channels,
          pixelFormat: v.pix_fmt,
          timeBase: v.time_base,
        }
      : {}),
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
async function encode(file, w, h, o, draw, n, check, codec) {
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
      ...codecArgs(codec, o.quality),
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
    if (child.exitCode === null) {
      child.kill();
      await done.catch(() => {});
    }
  }
}
// Shared by the timed export and the word-based storyboard preview.
export function layoutShot(s, cast, portrait, frames, qa) {
  const layout = scene(s.place, portrait ? "9x16" : "16x9");
  if (s.ducks) s.events = tracksFor(s, frames);
  if (s.lesson) {
    const graph = arrange(s.lesson, ...layout.canvas);
    s.graph = graph.snapshot(0.5, poseAt(s.lesson, graph, 0.5));
    const chapterEvents = eventsFor(s, frames);
    if (chapterEvents.length) s.events = chapterEvents;
  }
  s.layout = compose(layout, cast, s);
  s.overlays = annotations(s, layout, frames);
  checkLayout(qa, s, cast, layout, frames);
}
export async function render(
  input,
  board,
  root,
  out,
  progress = () => {},
  refresh = [],
) {
  try {
    const encoder = detectEncoder();
    const build = (codec) =>
      pass(input, board, root, out, progress, new Set(refresh), [], codec);
    try {
      return await build(encoder);
    } catch (e) {
      if (encoder.name !== "h264_nvenc" || !e.encoderFailed) throw e;
      progress({ stage: "NVENC lỗi, chuyển toàn bộ sang CPU", percent: 0 });
      return await build(software("NVENC dừng khi mã hóa, dựng lại bằng CPU"));
    }
  } catch (e) {
    if (fs.existsSync(out))
      try {
        fs.writeFileSync(
          out + "/diagnostic.json",
          JSON.stringify({
            status: "failed",
            error: e.message.split("\n").at(-1).slice(-400),
            time: new Date().toISOString(),
          }),
        );
      } catch {}
    throw e;
  }
}
async function pass(
  input,
  board,
  root,
  out,
  progress,
  refresh,
  fixes,
  encoder,
) {
  let o = settings.parse(input),
    start = Date.now(),
    w = (o.height * 16) / 9,
    h = o.height;
  if (o.portrait) [w, h] = [h, w];
  let cache = path.resolve(root, "cache");
  for (let dir of [root, cache, out]) {
    checkDirectory(dir);
    fs.mkdirSync(dir, { recursive: true });
  }
  const references = new Set();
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
  requireSpace(disk, estimate);
  const qa = o.preset === "knowledge" ? preflight(board, o) : null;
  if (qa) progress({ stage: "Kiểm tra nguồn và tài nguyên", percent: 0 });
  let rows = resolve(board, o),
    files = [],
    audio = [],
    cues = [],
    offset = 0,
    hits = 0,
    timeline = [];
  const screen = board.revision ? vietStage(w, h) : stage(w, h);
  if (o.story) {
    if (qa.visualPlan.conflict || qa.visualPlan.unresolved)
      throw Error("Có cảnh chưa khớp lời dẫn.");
    qa.speechPasses = await fitSpeech(rows, o, utterance, cache, progress);
  }
  const useSpeechClock = qa && (o.story || o.language === "vi");
  if (useSpeechClock) qa.wordTiming = "phones";
  if (qa && o.language === "vi")
    qa.voiceQuality = { checked: 0, maxGapMs: 0 };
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
    const stats = {};
    const track = await utterance(
      s, o.story ? { ...o, rate: s.story.actualRate } : o, cache, stats,
    );
    const ttsMs = performance.now() - shotStart;
    let drawMs = 0,
      encodeMs = 0;
    let { sourceIndex, sourceStart, sourceEnd, states, ...visual } = s;
    if (states)
      visual.states = states.map(({ beat, objects, ...state }) => ({
        ...state,
        objects: objects.filter((a) => a.mode !== "hidden"),
      }));
    if (s.beats)
      visual.beats = s.beats.map(
        ({ id, sourceStart, sourceEnd, ...action }) => action,
      );
    const { frames, mouth, sync, audio: mixed } = mix(s, o, null, track);
    if (sync.voiceQuality) {
      const { maxGapMs } = sync.voiceQuality;
      qa.voiceQuality.checked++;
      qa.voiceQuality.maxGapMs = Math.max(qa.voiceQuality.maxGapMs, maxGapMs);
      if (maxGapMs > 950)
        qa.warnings.push("Cảnh " + (j + 1) + " có khoảng nghỉ dài " + maxGapMs + " ms.");
    }
    let segments, timing;
    const timeFile =
      cache +
      "/" +
      hash([
        o.language === "vi" ? "vi-phones-2" : o.story ? "story-pauses-2" : "timing-1",
        track.digest,
        s.text,
        o.fps,
        o.portrait,
        frames,
        visual.beats,
      ]) +
      ".timing.json";
    if (qa && fs.existsSync(timeFile)) {
      try {
        const { data, digest } = JSON.parse(fs.readFileSync(timeFile, "utf8"));
        if (
          digest === hash(data) &&
          data.beats.length === s.beats.length &&
          data.segments.map((q) => q.line).join(" ") ===
            s.text.replace(/\s+/gu, " ")
        ) {
          segments = data.segments;
          timing = data.timing;
          s.beats = s.beats.map((b, i) => ({ ...b, ...data.beats[i] }));
          qa.timingHits = (qa.timingHits || 0) + 1;
        }
      } catch {
        /* interrupted timing write */
      }
    }
    if (!segments) {
      segments = captions(s.text, frames, o.portrait, !!board.revision);
      if (qa) {
        s.beats = timedBeats(
          s,
          track,
          frames,
          o.fps,
          sync.lead,
          sync.sampleRate,
        );
        if (useSpeechClock)
          timing = alignSpeech(s, segments, track.phones, sync, frames, o, track.raw);
        const data = {
          timing,
          segments,
          beats: s.beats.map(({ from, end }) => ({ from, end })),
        };
        publishCache(timeFile, JSON.stringify({ data, digest: hash(data) }));
      }
    }
    if (useSpeechClock && timing !== "phones") qa.wordTiming = "mixed";
    if (o.story) {
      s.story.timing = timing;
      s.story.speechStart = offset / o.fps + sync.lead / sync.sampleRate;
      s.story.speechEnd = s.story.speechStart + sync.speechSamples / sync.sampleRate;
      if (o.language === "en") visual.storyCues = segments;
      delete visual.story;
    }
    if (qa) {
      if (o.language === "vi") {
        visual.speechCues = segments;
        visual.actionFrames = s.beats.map(({ from, end }) => [from, end]);
      }
      layoutShot(s, cast, o.portrait, frames, qa);
      if (s.ducks) {
        visual.duckRig = duckRevision;
        if (o.portrait && s.ducks.some((d) => d.action === "feet"))
          visual.footInset = 2;
      }
      if (s.lesson) {
        visual.sceneGraph = s.graph;
        visual.illustrator = styleId + "-graph2";
      }
      visual.camera = s.camera;
      if (s.layout.some((p) => p.crossing)) visual.path = "crossing-1";

      if (
        qa.fixes.some((f) => f.shot === j + 1 && f.issue.includes("chú thích"))
      )
        visual.overlays = s.overlays;
    }
    let key = hash([
        board.revision
          ? [
              board.revision,
              "caption-wrap-2",
              s.beats
                ? s.target === "excerpt"
                  ? styleId + "-excerpt2"
                  : s.target === "pond"
                    ? styleId + "-pond2"
                    : "knowledge-4"
                : "director3-phonemes",
              track.phones,
            ]
          : s.place === "lesson" || s.transition === "fade" || o.image
            ? "rig8"
            : "rig7",
        visual,
        qa || s.sound === englishId || neuralIds.includes(s.sound)
          ? track.digest
          : null,
        cast,
        {
          ...o,
          story: undefined,
          encoder: encoder.name,
          frames,
          volume: undefined,
          music: undefined,
          sfx: undefined,
          visualSource: undefined,
          alignment: undefined,
          pronunciation: undefined,
          script: null,
          title: null,
        },
      ]),
      base = cache + "/" + key,
      file = base + ".mp4";
    const audioKey = createHash("sha256").update(mixed).digest("hex");
    const mixFile = path.join(cache, audioKey + ".wav");
    if (!fs.existsSync(mixFile) || (await checksum(mixFile)) !== audioKey)
      publishCache(mixFile, mixed);
    for (const k of [
      key,
      stats.speechKey,
      audioKey,
      qa && path.basename(timeFile, ".timing.json"),
    ])
      if (k) references.add(k);
    if (qa) {
      if (
        segments.at(-1).end !== frames ||
        segments.some((q) => q.from < 0 || q.end <= q.from || q.end > frames)
      )
        throw Error("Khoảng phụ đề không hợp lệ.");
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
      !refresh.has(j) &&
      fs.existsSync(file) &&
      fs.existsSync(base + ".jpg") &&
      fs.existsSync(base + ".ok") &&
      fs.readFileSync(base + ".ok", "utf8") ===
        String(fs.statSync(file).mtimeMs)
    ) {
      try {
        validate(file, w, h, o.fps, frames);
        if (qa) {
          const sig =
            (await checksum(file)) + ":" + (await checksum(base + ".jpg"));
          const metadata = base + ".sha256";
          if (
            fs.existsSync(metadata) &&
            fs.readFileSync(metadata, "utf8") !== sig
          )
            throw Error("Sai checksum");
          if (!fs.existsSync(metadata)) {
            await loadImage(base + ".jpg");
            fs.writeFileSync(metadata, sig);
          }
        }
        reuse = true;
        hits++;
      } catch {}
    }
    if (!reuse) {
      if (qa && !refresh.has(j) && fs.existsSync(file))
        qa.fixes.push({
          shot: j + 1,
          issue: "Cache video hoặc ảnh hỏng, dựng lại cảnh",
          attempt: 1,
        });
      if (screen.prepare) {
        update("Nạp cảnh Việt 2D");
        await screen.prepare(s, cast);
      }
      let temp = base + "." + randomUUID() + ".partial.mp4";
      const encodeStart = performance.now();
      try {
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
              publishCache(
                base + ".jpg",
                screen.canvas.toBuffer("image/jpeg", 84),
              );
            const pixels = Buffer.from(screen.canvas.data());
            if (qa && i % 12 === 0) {
              let min = 255,
                max = 0;
              for (let k = 0; k < pixels.length; k += 4 * 613) {
                min = Math.min(min, pixels[k]);
                max = Math.max(max, pixels[k]);
                if (pixels[k + 3] !== 255)
                  throw Error("Khung hình bị trong suốt.");
              }
              if (max - min < 10)
                throw Error("Khung hình trống ở cảnh " + (j + 1));
            }
            drawMs += performance.now() - drawStart;
            return pixels;
          },
          frames,
          (i) => update("Dựng hình", i / frames, i),
          encoder.name,
        ).catch((e) => {
          if (/nvenc|FFmpeg |EPIPE|stream was destroyed/i.test(e.message))
            e.encoderFailed = true;
          throw e;
        });
        encodeMs = performance.now() - encodeStart;
        validate(temp, w, h, o.fps, frames);
        fs.renameSync(temp, file);
      } finally {
        if (fs.existsSync(temp))
          fs.rmSync(temp, { force: true, maxRetries: 2 });
      }
      if (qa)
        publishCache(
          base + ".sha256",
          (await checksum(file)) + ":" + (await checksum(base + ".jpg")),
        );
      publishCache(base + ".ok", String(fs.statSync(file).mtimeMs));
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
        ttsHit: stats.ttsHit,
        videoHit: reuse,
        rss: process.memoryUsage().rss,
      };
    timeline.push({ ...s, cast, start: offset, frames, mouth, ...sync, key });
    offset += frames;
    files.push("file '" + key + ".mp4'");
    audio.push("file '" + audioKey + ".wav'");
  }
  if (qa) {
    if (o.story && (offset < 90 * o.fps || offset > 300 * o.fps))
      throw Error("Thời lượng sau đồng bộ nằm ngoài 90–300 giây.");
    if (timelineQA(timeline, o) !== offset)
      throw Error("Thiếu lời thuyết minh.");
    progress({ stage: "Kiểm tra hình và thời lượng", percent: 96, hits });
    await sheet(out, timeline, o.portrait);
  }
  progress({ stage: "Ghép và kiểm tra", percent: 97, hits });
  const prefix = randomUUID() + "-";
  for (let [name, lines] of [
    ["video", files],
    ["audio", audio],
  ])
    fs.writeFileSync(cache + "/" + prefix + name + ".txt", lines.join("\n"));
  let target = path.resolve(out, prefix + "film.partial.mp4");
  const finalBase =
    cache + "/final-" + hash([qa ? "mux-speech-6" : "mux-2", files, audio]);
  const finalHit = !!(
    qa &&
    hits === rows.length &&
    fs.existsSync(finalBase + ".mp4") &&
    fs.existsSync(finalBase + ".sha256") &&
    (await checksum(finalBase + ".mp4")) ===
      fs.readFileSync(finalBase + ".sha256", "utf8")
  );
  if (finalHit) fs.copyFileSync(finalBase + ".mp4", target);
  else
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
        prefix + "video.txt",
        "-f",
        "concat",
        "-safe",
        "1",
        "-i",
        prefix + "audio.txt",
        "-map",
        "0:v",
        "-map",
        "1:a",
        "-c:v",
        "copy",
        // Limit intersample peaks before AAC and compensate the lookahead delay.
        ...(qa
          ? [
              "-af",
              "aresample=192000,alimiter=limit=0.69:attack=5:release=60:level=false:latency=true,aresample=48000",
            ]
          : []),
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
  for (const name of ["audio", "video"])
    fs.rmSync(cache + "/" + prefix + name + ".txt", { force: true });
  progress({ stage: "Giải mã kiểm tra MP4", percent: 98, hits });
  let info = validate(target, w, h, o.fps, offset, true);
  let report;
  if (!qa) {
    const log = execFileSync(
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
  } else {
    const audited = await auditMovie(target, timeline, o, out);
    const frozen = audited.metrics.flatMap((m, i) => (m.frozen ? [i] : []));
    if (frozen.length) {
      if (fixes.length)
        throw Error(
          "Không có chuyển động sau khi dựng lại cảnh " +
            frozen.map((i) => i + 1).join(", "),
        );
      const repair = frozen.map((i) => ({
        shot: i + 1,
        issue: "Dựng lại chuyển động không đổi",
        attempt: 1,
        before: audited.metrics[i],
      }));
      fs.writeFileSync(out + "/motion-before.json", JSON.stringify(repair));
      for (const page of audited.pages)
        fs.copyFileSync(out + "/" + page, out + "/before-" + page);
      return pass(
        input,
        board,
        root,
        out,
        progress,
        new Set(frozen),
        repair,
        encoder,
      );
    }
    qa.fixes.push(...fixes);
    report = evidence(board, o, timeline, audited.metrics);
    const { audio, pages, sampleSize } = audited;
    Object.assign(qa, {
      illustrator: styleId,
      profile: o.quality,
      visual: report.summary,
      motionSheets: pages,
      sampleSize,
      audioLevels: audio,
    });
    if (report.issues.length)
      qa.warnings.push(
        "Có " +
          report.issues.length +
          " cảnh cần xem lại đối chiếu hình với lời.",
      );
    if (audio.truePeakDb > -1 || audio.lufs < -22 || audio.lufs > -13)
      qa.warnings.push("Kiểm tra âm lượng hoặc đỉnh âm thanh.");
    fs.writeFileSync(out + "/evidence.json", JSON.stringify(report, null, 2));
    const sha256 = await checksum(target);
    Object.assign(qa, {
      sha256,
      finalHit,
      decode: true,
      vtt: true,
      video: "h264",
      ...info,
      hits,
      beats: timeline.reduce((sum, s) => sum + s.beats.length, 0),
      intents: [...new Set(timeline.map((s) => s.goal))],
      status: qa.warnings.length ? "warning" : "passed",
    });
    const sums = {};
    for (const k of ["ttsMs", "drawMs", "encodeMs", "elapsedMs", "ttsHit"])
      sums[k] = Math.round(
        timeline.reduce((n, s) => n + Number(s.metrics[k]), 0),
      );
    qa.metrics = {
      ...sums,
      encoder,
      diskEstimate: Math.ceil(estimate),
      encodedFps: sums.encodeMs
        ? Math.round(
            (timeline
              .filter((s) => !s.metrics.videoHit)
              .reduce((n, s) => n + s.frames, 0) *
              1000) /
              sums.encodeMs,
          )
        : null,
      maxRSS: Math.max(...timeline.map((s) => s.metrics.rss)),
      totalSeconds: (Date.now() - start) / 1000,
    };
    fs.writeFileSync(
      out + "/quality.json",
      JSON.stringify(
        {
          ...qa,
          issues: report.issues,
          log: timeline.map((s, i) => ({
            evidence: report.shots[i],
            shot: i + 1,
            target: s.target,
            frames: s.frames,
            ...s.metrics,
          })),
        },
        null,
        2,
      ),
    );
    if (!finalHit) {
      try {
        publishCache(finalBase + ".mp4", target, true);
        publishCache(finalBase + ".sha256", sha256);
      } catch {
        /* Cache optional on a full disk */
      }
    }
    progress({ stage: "Lưu báo cáo", percent: 99, hits });
  }
  fs.writeFileSync(out + "/film.srt", cues.join("\n\n"));
  if (qa) {
    const vtt = cues
      .map((cue) => {
        const [i, range, ...words] = cue.split("\n");
        return (
          i +
          "\n" +
          range.replaceAll(",", ".") +
          "\n" +
          words
            .join("\n")
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
        );
      })
      .join("\n\n");
    fs.writeFileSync(out + "/film.vtt", "WEBVTT\n\n" + vtt + "\n");
  }
  fs.writeFileSync(out + "/timeline.json", JSON.stringify(timeline));
  references.add(path.basename(finalBase));
  publishCache(
    path.join(cache, "current.json"),
    JSON.stringify([...references]),
  );
  fs.renameSync(target, path.resolve(out, "film.mp4"));
  return {
    ...info,
    encoder,
    ...(qa ? { qa } : {}),
    hits,
    seconds: (Date.now() - start) / 1000,
    ...(screen.stats ? { assetStats: screen.stats } : {}),
  };
}
