import { createCanvas } from "@napi-rs/canvas";
import { p, box, oval, shape, at, clip } from "./style.js";

const { sin, cos, PI } = Math;
export function backdrop(g, ground, wet = false) {
  const { w, h } = g,
    canvas = createCanvas(w, h),
    c = canvas.getContext("2d");
  const sky = c.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, wet ? p.far : p.sky);
  sky.addColorStop(1, p.haze);
  box(c, 0, 0, w, h, sky);
  if (!wet) oval(c, w * 0.808, ground * 0.41, 59, 59, p.sun);
  for (let k = 0; k < 2; k++) {
    for (let i = -1; i <= 6; i++) {
      const x = (i * 0.226 + k * 0.11) * w,
        y = ground + 18;
      oval(
        c,
        x,
        y,
        w * (0.14 + 0.06 * cos(i * 4) ** 2),
        ground *
          (k ? 0.13 + 0.11 * cos(i) ** 2 : 0.27 + sin(3 * i) ** 2 * 0.13),
        k ? p.meadow : p.far,
      );
    }
  }
  box(c, 0, ground, w, h - ground, p.soil);
  for (let i = 0; i < 560; i++) {
    const x = (i * 527.61) % w,
      y = ground + ((i * i * 51.343) % (h - ground));
    oval(
      c,
      x,
      y,
      3 + (i % 10),
      2 + (i % 5),
      [p.wood, p.honey, p.sand, p.ink][i % 4] + "55",
    );
  }
  box(c, 0, ground - 9, w, 14, p.green);
  box(c, 0, ground + 5, w, 6, p.wood);
  return canvas;
}
export function sky(c, g, ground, time, wet = false) {
  const { w, h } = g;
  clip(c, 0, 0, w, ground, () => {
    for (let i = 0; i < (wet ? 6 : 3); i++) {
      const x = ((w * (i * 0.41 + 0.11) + time * (4 + i * 2)) % (w + 250)) - 60;
      const y =
        ground * (wet ? 0.32 + 0.12 * sin(i * 4) : 0.26 + 0.06 * sin(i * 8));
      at(c, x, y, wet ? 1.7 : 1.1, () => {
        const color = wet ? p.gray : p.cloud;
        box(c, -85, -8, 174, 34, color, 17);
        for (let j = -1; j < 2; j++)
          oval(c, j * 42, j ? 0 : -15, 35, j ? 23 : 34, color);
      });
    }
    if (wet)
      for (let i = 0; i < 65; i++) {
        const f = (time * (1.3 + (i % 8) * 0.1) + i * 0.197) % 1;
        const x = (i * w * 0.618034 + 17 * Math.sin(i * 9)) % w,
          y = ground * (0.39 + 0.61 * f);
        shape(c, `M${x} ${y}l-4 19`, null, p.deep, 3);
      }
  });
}
export function point(path, u) {
  const a = Math.max(0, Math.min(1, u)) * (path.length - 1),
    i = Math.min(path.length - 2, Math.floor(a));
  const [x, y] = path[i],
    [xx, yy] = path[i + 1];
  return {
    x: x + (xx - x) * (a - i),
    y: y + (yy - y) * (a - i),
    angle: Math.atan2(yy - y, xx - x),
  };
}
export function pathStroke(c, path, color, width, u = 1) {
  if (u <= 0) return;
  const n = Math.floor((path.length - 1) * Math.min(1, u));
  const { x, y } = point(path, u);
  shape(
    c,
    "M" +
      path
        .slice(0, n + 1)
        .map((row) => row.join(" "))
        .join("L") +
      "L" +
      x +
      " " +
      y,
    null,
    color,
    width,
  );
}
export function flow(c, path, time, reverse = false, scale = 1) {
  const pts = reverse ? path.slice().reverse() : path;
  pathStroke(c, pts, p.abyss, 6 * scale);
  pathStroke(c, pts, p.shallows, 3 * scale);
  for (let j = 0; j < 3; j++) {
    const u = (j / 3 + time * 0.44) % 1;
    const { x, y, angle } = point(pts, u);
    at(
      c,
      x,
      y,
      scale,
      () => {
        shape(c, "M-12 -10L8 0L-12 10L-7 0Z", p.foam, p.abyss, 2);
      },
      angle,
    );
  }
}
export function tag(g, s, phrases, id, x, y, width) {
  const text = phrases[id][s.locale === "en" ? 1 : 0];
  return g.label(id, text, x, y, width || g.safe[2], { size: g.v ? 39 : 34 });
}
