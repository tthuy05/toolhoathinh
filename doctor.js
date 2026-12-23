import { execFileSync } from "node:child_process";
import os from "node:os";
import fs from "node:fs";
import { voices, speech } from "./lib/audio.js";
import { detectEncoder } from "./lib/production/encoder.js";
import { installed, englishFiles } from "./lib/voice-model.js";
export function diagnose() {
  let result = {
    node: process.version,
    cpu: os.cpus()[0]?.model,
    freeGB: Math.round(
      (fs.statfsSync(".").bavail * fs.statfsSync(".").bsize) / 1e9,
    ),
    renderer: "Skia CPU",
    tts: installed() ? "Piper · 5 giọng Việt CPU + eSpeak NG" : "eSpeak NG",
    voices: voices.filter((v) => /\/(vi|en)/.test(v)),
    defaultMode: "local",
    voicesInstalled: { vi: installed(), en: installed(englishFiles) },
    errors: [],
  };
  for (let tool of ["ffmpeg", "ffprobe"])
    try {
      let run = (a) =>
        execFileSync(tool, a, {
          encoding: "utf8",
          windowsHide: true,
          timeout: 8000,
        });
      result[tool] = run(["-version"]).split("\n")[0];
      if (
        tool === "ffmpeg" &&
        !["libx264", " aac "].every((x) =>
          run(["-hide_banner", "-encoders"]).includes(x),
        )
      )
        result.errors.push("Thiếu libx264 hoặc AAC");
    } catch {
      result.errors.push("Kiểm tra PATH cho " + tool);
    }
  if (!result.errors.length)
    try {
      result.encoder = detectEncoder();
    } catch (e) {
      result.errors.push(e.message);
    }
  for (let v of ["vi", "en-us"])
    try {
      speech("An", v, 50, 155);
    } catch {
      result.errors.push("Thiếu " + v);
    }
  return result;
}
if (process.argv[1]?.endsWith("doctor.js")) {
  let result = diagnose();
  console.log(result);
  process.exitCode = result.errors.length ? 1 : 0;
}
