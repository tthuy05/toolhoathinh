// Validate the actual film and timeline before visual inspection.
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const summaries = [];
for (const name of process.argv.slice(2)) {
  const match = /^p([45])-(cold|warm)\d*$/.exec(name);
  assert.ok(match);
  const long = match[1] === "5",
    warm = match[2] === "warm",
    dir = "data/v4/" + name + "/";
  const json = (f) => JSON.parse(readFileSync(dir + f + ".json"));
  const b = json("benchmark"),
    rows = json("timeline"),
    { options } = json("storyboard");
  assert.equal(b.calls, 0);
  assert.equal(b.qa.decode, true);
  assert.equal(b.qa.status, "passed");
  assert.equal(b.qa.coverage, 100);
  assert.equal(b.qa.video, "h264");
  assert.equal(b.audio, "aac");
  assert.equal(b.qa.locale, "vi");
  assert.equal(b.qa.voice, "vi-piper-2");
  assert.ok(
    long
      ? b.duration >= 180 && b.duration <= 300
      : b.duration >= 90 && b.duration <= 150,
  );
  assert.equal(b.hits, warm ? rows.length : 0);
  assert.equal(b.qa.finalHit, warm);
  assert.equal(
    createHash("sha256")
      .update(readFileSync(dir + "film.mp4"))
      .digest("hex"),
    b.qa.sha256,
  );
  const compact = (s) => s.replace(/\s+/gu, " ").trim();
  assert.equal(
    compact(rows.map((r) => r.text).join(" ")),
    compact(options.script),
  );
  const kinds = new Set();
  let frames = 0;
  for (const row of rows) {
    assert.equal(row.start, frames);
    assert.ok(row.speechSamples > 0 && row.speechDigest);
    assert.equal(row.metrics.ttsHit, warm);
    assert.equal(row.metrics.videoHit, warm);
    assert.ok(
      row.events.some(
        (e) =>
          e.action === row.lesson.action &&
          e.end <= row.frames &&
          e.start < e.end &&
          row.beats.some((b) => e.sourceBeat === b.id) &&
          row.graph.nodes.some((n) => e.instance === n.id),
      ),
    );
    assert.equal(
      options.script.slice(row.sourceStart, row.sourceEnd),
      row.text,
    );
    kinds.add(row.lesson.kind);
    frames += row.frames;
  }
  assert.ok(kinds.size >= (long ? 3 : 2));
  assert.equal(frames, b.frames);
  // Identify still holds, including deliberate static diagrams, for manual QA.
  const result = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-nostats",
      "-loglevel",
      "info",
      "-i",
      dir + "film.mp4",
      "-vf",
      "freezedetect=n=-56dB:d=2",
      "-f",
      "null",
      "-",
    ],
    { stdio: ["ignore", "ignore", "pipe"], encoding: "utf8" },
  );
  assert.equal(result.status, 0);
  const stills = result.stderr
    .split(/\r?\n/)
    .filter((s) => s.includes("freeze_"));
  writeFileSync(dir + "holds.log", stills.join("\n"));
  // FFmpeg estimates whole-frame change. Check the picture area separately
  // so a localized animation doesn't look like an unintended still.
  if (!warm) {
    const w = 384,
      h = 165;
    const framesData = spawnSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-i",
        dir + "film.mp4",
        "-vf",
        "fps=4,scale=384:216,crop=384:165:0:28,format=gray",
        "-f",
        "rawvideo",
        "pipe:1",
      ],
      { maxBuffer: 80 * 1024 * 1024, windowsHide: true },
    );
    assert.equal(framesData.status, 0);
    const compare = rows.map((r) => {
      const start = Math.ceil((r.start * 4) / b.fps),
        end = Math.floor(((r.start + r.frames - 1) * 4) / b.fps);
      const n = w * h,
        first = framesData.stdout.subarray(start * n, (start + 1) * n);
      let changed = 0;
      for (let f = start + 1; f < end; f++) {
        let count = 0;
        for (let i = 0; i < n; i++)
          if (Math.abs(first[i] - framesData.stdout[f * n + i]) > 20) count++;
        changed = Math.max(changed, count);
      }
      return { shot: r.sourceIndex + 1, action: r.lesson.action, changed };
    });
    writeFileSync(dir + "changes.json", JSON.stringify(compare, null, 2));
    console.log(
      "Still frames",
      compare.filter((r) => r.changed < 12),
    );
  }
  const summary = {
    holds: stills.filter((x) => x.includes("freeze_start")).length,
    name,
    frames,
    seconds: b.duration,
    shots: rows.length,
    kinds: [...kinds],
    wall: b.wall,
    peakMiB: b.peakMiB,
    sha256: b.qa.sha256,
    hits: b.hits,
  };
  writeFileSync(dir + "acceptance.json", JSON.stringify(summary, null, 2));
  summaries.push(summary);
  console.log(summary);
}
for (const s of summaries.filter((s) => s.hits > 0)) {
  const cold = summaries.find((x) => x.name === s.name.replace("warm", "cold"));
  if (cold) assert.equal(s.sha256, cold.sha256);
}
