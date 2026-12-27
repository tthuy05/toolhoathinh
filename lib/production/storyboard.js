import { loadImage } from "@napi-rs/canvas";
import { localFile } from "./desktop.js";
import { plan } from "../plan.js";
import { captions, layoutShot, resolve } from "../render.js";
import { timedBeats } from "../knowledge/director.js";
import { preflight } from "../knowledge/qa.js";
import { vietStage } from "../v2/scene.js";
import { stage } from "../art.js";

const pageSize = 6;
export async function storyboard({ o, previous, index = 0 }) {
  const board = plan(o, previous);
  if (!Number.isInteger(index) || index < 0 || index >= board.shots.length)
    throw Error("Cảnh không có trong kịch bản.");
  const qa = o.preset === "knowledge" ? preflight(board, o) : null;
  const rows = resolve(board, o);
  const start = Math.floor(index / pageSize) * pageSize;
  const [width, height] = o.portrait ? [450, 800] : [800, 450];
  const screen = board.revision
    ? vietStage(width, height, { cacheRoot: null })
    : stage(width, height);
  const img = o.image
    ? await loadImage(localFile("data/assets", o.image + ".png"))
    : null;
  const shots = [];
  for (const { s, cast } of rows.slice(start, start + pageSize)) {
    // Until the voice track exists, pace the beats by word count.
    const words = s.text.trim().split(/\s+/u).length;
    const frames = Math.max(
      2 * o.fps,
      Math.ceil(((words * 60) / o.rate + s.extra) * o.fps),
    );
    if (qa) {
      s.beats = timedBeats(s, { phones: [] }, frames, o.fps, 0, 1);
      layoutShot(s, cast, o.portrait, frames, qa);
    }
    await screen.prepare?.(s, cast);
    const i = Math.floor(frames / 2);
    const line = o.subs
      ? captions(s.text, frames, o.portrait, !!board.revision).find(
          (c) => i < c.end,
        )?.line
      : "";
    screen.draw(s, cast, i / (frames - 1), i / o.fps, 0, line, o.style, img);
    shots.push({
      image: screen.canvas.toBuffer("image/jpeg", 87).toString("base64"),
      text: s.text,
      goal: s.goal,
      warning:
        s.warning ||
        (s.target === "excerpt"
          ? "Chưa có hình phù hợp. Cảnh này dùng trích đoạn chữ."
          : undefined),
      sourceStart: s.sourceStart,
      sourceEnd: s.sourceEnd,
    });
  }
  return {
    shots,
    start,
    total: rows.length,
    language: board.lang,
    portrait: o.portrait,
    warnings: board.warning || [],
    unresolved: qa?.unresolved || [],
  };
}
