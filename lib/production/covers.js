import { createCanvas } from "@napi-rs/canvas";
import { vietStage } from "../v2/scene.js";
// Rank representative poses. A second instant is useful for single-shot films.
export function candidates(timeline) {
  const rows = timeline
    .map((s, index) => {
      const action = s.waterAction || s.lesson?.motion?.action || s.action;
      const focal =
        s.ducks?.some((d) => d.focus) ||
        s.lesson ||
        s.exhibit ||
        s.people?.length;
      const score =
        (focal ? 6 : 0) +
        (s.target === "excerpt" ? -24 : 0) +
        (s.warning?.length ? -3 : 0) +
        (s.goal === "object_focus" ? 4 : 0) +
        ([
          "sink",
          "lift",
          "paddle",
          "sprout",
          "flow",
          "give",
          "rise",
          "preen",
        ].includes(action)
          ? 4
          : 0) +
        (s.goal === "environment_wide" ? 1 : 0) -
        Math.min(3, s.graph?.labels?.length || 0) -
        index / timeline.length;
      return {
        index,
        score: +score.toFixed(3),
        pose: [s.goal, s.lesson?.kind, action].join("/"),
        t: 0.5,
      };
    })
    .sort((a, b) => b.score - a.score);
  const sorted = rows.filter(
    (r, i) => rows.findIndex((q) => q.pose === r.pose) === i,
  );
  if (sorted.length < 3)
    sorted.push(...rows.filter((r) => !sorted.includes(r)));
  if (sorted.length === 1) sorted.push({ ...sorted[0], t: 0.76 });
  return sorted.slice(0, 3);
}
export function headline(ctx, text, width, tall) {
  const words = text.trim().replace(/\s+/gu, " ").split(" ");
  let shortened = false;
  for (let end = Math.min(16, words.length); end > 0; end--) {
    shortened = end < words.length;
    const label = words.slice(0, end).join(" ") + (shortened ? "…" : "");
    for (let size = tall ? 69 : 78; size >= (tall ? 46 : 46); size -= 2) {
      ctx.font = "900 " + size + "px Arial";
      const fits = (s) => ctx.measureText(s).width <= width;
      if (fits(label)) return { size, lines: [label], shortened };
      if (!tall && size > 48) continue;
      const pairs = Array.from({ length: end - 1 }, (_, i) => [
        words.slice(0, i + 1).join(" "),
        words.slice(i + 1, end).join(" ") + (shortened ? "…" : ""),
      ]).filter((p) => p.every(fits));
      const delta = (a) =>
        Math.abs(ctx.measureText(a[0]).width - ctx.measureText(a[1]).width);
      if (pairs.length)
        return {
          size,
          lines: pairs.sort((a, b) => delta(a) - delta(b))[0],
          shortened,
        };
    }
  }
  return { size: 0, lines: [], shortened: true };
}
function compose(screen, ctx, s, lettering) {
  const tall = ctx.o.portrait,
    w = tall ? 720 : 1280,
    h = tall ? 1280 : 720;
  const image = createCanvas(w, h),
    c = image.getContext("2d");
  const typ = lettering
    ? headline(c, ctx.title, w * (tall ? 0.84 : 0.91), tall)
    : { size: 0, lines: [], shortened: false };
  const { size, lines } = typ;
  const band = lines.length
    ? Math.ceil(size * lines.length * 1.12 + (tall ? 108 : 46))
    : 0;
  const hero =
    s.target === "pond" &&
    s.ducks?.length === 1 &&
    !s.lesson &&
    !s.people?.length &&
    ["float", "sink", "paddle", "preen", "stop"].includes(s.waterAction);
  const navy = "#112e41";
  c.fillStyle = navy;
  c.fillRect(0, 0, w, h);
  c.imageSmoothingQuality = "high";
  if (hero) {
    const scale = tall ? 1 : 1.27;
    const dx =
      (0.5 - (s.waterAction === "sink" ? 0.5 : s.ducks[0].x) * scale) * w;
    c.drawImage(
      screen.canvas,
      Math.min(0, Math.max((1 - scale) * w, dx)),
      band * 0.64 + (1 - scale) * h * 0.4,
      w * scale,
      h * scale,
    );
  } else {
    const bounds = s.graph
      ? [...s.graph.nodes, ...s.graph.labels]
          .map((n) => n.bounds)
          .filter(Boolean)
      : [];
    const bottom = bounds.length
      ? Math.max(...bounds.map((b) => b[1] + b[3])) / s.graph.canvas[1]
      : 1;
    const used = Math.min(1, Math.max(0.82, bottom + 0.07));
    const scale = Math.min(1, (h - band) / (h * used));
    c.fillStyle = "#cce4de";
    c.fillRect(0, band, w, h - band);
    c.drawImage(screen.canvas, (w - w * scale) / 2, band, w * scale, h * scale);
  }
  if (band) {
    c.fillStyle = navy;
    c.fillRect(0, 0, w, band);
    c.fillStyle = "#f6bd58";
    c.fillRect(0, band - 7, w, 7);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "900 " + size + "px Arial";
    lines.forEach((line, i) => {
      c.fillStyle = i ? "#ffdb87" : "#fff9e6";
      c.fillText(
        line,
        w / 2,
        band / 2 +
          (i - (lines.length - 1) / 2) * size * 1.12 +
          (tall ? 15 : -2),
      );
    });
  }
  return { png: image.toBuffer("image/png"), width: w, height: h, ...typ };
}
export async function covers(ctx, fields) {
  const { timeline, o } = ctx;
  const screen = vietStage(...(o.portrait ? [900, 1600] : [1600, 900]));
  const results = [];
  for (const { index, score, t } of candidates(timeline)) {
    const s = structuredClone(timeline[index]);
    await screen.prepare(s, s.cast);
    screen.draw(
      s,
      s.cast,
      t,
      (t * (s.frames - 1)) / o.fps,
      0,
      "",
      o.style,
      null,
    );
    results.push({
      ...compose(screen, ctx, s, fields.lettering),
      rank: results.length,
      score,
      shot: index + 1,
      frame: Math.round(t * (s.frames - 1)),
    });
  }
  return results;
}
