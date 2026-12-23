import { execFileSync } from "node:child_process";
export const software = (reason) => ({ name: "libx264", reason });
export function codecArgs(name, quality) {
  if (name === "h264_nvenc")
    return [
      "-c:v",
      name,
      "-preset",
      quality === "fast" ? "p3" : "p5",
      "-rc",
      "vbr",
      "-cq",
      quality === "fine" ? "16" : "18",
      "-b:v",
      "0",
    ];
  return [
    "-c:v",
    "libx264",
    "-threads",
    "4",
    "-preset",
    quality === "fast" ? "ultrafast" : "veryfast",
    "-crf",
    quality === "fast" ? "19" : quality === "fine" ? "16" : "18",
  ];
}
function ffmpeg(args) {
  return execFileSync("ffmpeg", ["-hide_banner", "-v", "error", ...args], {
    windowsHide: true,
    timeout: 12000,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
  });
}
export function detectEncoder(
  preference = process.env.STUDIO_ENCODER,
  run = ffmpeg,
) {
  let available;
  try {
    available = run(["-encoders"]);
  } catch {
    throw Error("Không chạy được FFmpeg. Kiểm tra PATH rồi chạy doctor.bat.");
  }
  if (!available.includes("libx264") || !available.includes(" aac "))
    throw Error("Cài FFmpeg có bộ mã hóa libx264 và AAC.");
  if (preference === "cpu") return software("Đã chọn CPU");
  if (!available.includes("h264_nvenc")) return software("FFmpeg thiếu NVENC");
  try {
    run([
      "-f",
      "lavfi",
      "-i",
      "testsrc2=size=1280x720:rate=24",
      "-frames:v",
      "12",
      ...codecArgs("h264_nvenc", "standard"),
      "-pix_fmt",
      "yuv420p",
      "-f",
      "null",
      "-",
    ]);
    return { name: "h264_nvenc", reason: "Đã mã hóa thử 12 khung 720p" };
  } catch (e) {
    const version = String(e.stderr || "").match(
      /Required: [\d.]+ Found: [\d.]+/i,
    );
    return software("Thử NVENC thất bại" + (version ? " · " + version[0] : ""));
  }
}
export function requireSpace(disk, estimate) {
  if (!Number.isFinite(estimate) || disk.bavail * disk.bsize < estimate + 300e6)
    throw Error(
      "Dung lượng dự kiến không đủ. Hãy dọn cache hoặc giảm độ phân giải.",
    );
}
