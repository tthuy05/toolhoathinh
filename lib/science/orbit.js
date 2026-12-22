import { z } from "zod";
import { p, box, oval } from "./style.js";
import { painter } from "./catalog.js";
import { ease } from "./layout.js";
import { tag } from "./ground.js";
const { PI, cos, sin } = Math;
const labels = {
  orbit: ["Quỹ đạo", "Orbit"],
  model: ["Mô hình minh họa", "Illustration"],
  assume: ["Giả định", "What if?"],
  real: ["Thực tế", "In reality"],
  scale: ["Không theo tỷ lệ", "Not to scale"],
};
function read(t, prev, m) {
  if (
    !m ||
    /nhật thực|nguyệt thực|vùng bóng|thẳng hàng|che khuất|eclipse|shadow|alignment|passes between|bài hát|vẽ tranh/.test(
      t,
    )
  )
    return;
  const earth = m.entities.find((e) => e.id === "earth");
  const moon = m.entities.find((e) => e.id === "moon");
  const orbit = /quỹ đạo|quay (?:quanh|xung quanh)|orbit|revolves? around/.test(
    t,
  );
  const real = /trong thực tế|in reality|in fact/.test(t);
  const hypothesis =
    !real &&
    (m.intents.includes("hypothetical") ||
      /giả định|hypothetical/.test(t) ||
      !!prev?.hypothesis);
  if (earth?.absent) return;
  if (!(earth && moon) && !(prev && (orbit || moon || earth))) return;
  if (/mặt trời|sun\b/.test(t)) return;
  const count = moon?.absent
    ? 0
    : (moon?.quantity ?? (real ? 1 : (prev?.count ?? 1)));
  if ((!hypothesis && count !== 1) || count > 4) return;
  const action = real
    ? "real"
    : hypothesis
      ? "assume"
      : orbit
        ? "orbit"
        : "model";
  const from = prev?.to ?? 0;
  const moving = orbit && !/không (?:quay|theo)|not (?:orbit|to scale)/.test(t);
  return { action, from, to: from + (moving ? 0.54 : 0), count, hypothesis };
}
function geom(g) {
  const [l, top, w, h] = g.safe;
  const d = Math.min(w * 0.94, h * 0.67);
  return { x: g.w * 0.5, y: top + h * 0.51, d, top, h };
}
function poses(s, g, t) {
  const { x, y, d } = geom(g);
  return Object.fromEntries(
    Array.from({ length: s.count }, (_, i) => {
      const a = 2 * PI * (i / s.count - s.from - (s.to - s.from) * ease(t));
      return [
        "moon@" + (i + 1),
        { x: x + d * 0.39 * cos(a), y: y + d * 0.39 * sin(a) },
      ];
    }),
  );
}
function layout(g, s) {
  const { x, y, d, top, h } = geom(g);
  g.add("earth@1", "earth", x, y, d * 0.455);
  for (const [key, pos] of Object.entries(poses(s, g, 0.5)))
    g.add(key, "moon", pos.x, pos.y, d * 0.176);
  tag(g, s, labels, s.action, x, top + h * 0.07);
  tag(g, s, labels, "scale", x, top + h * 0.94);
  return g;
}
async function prepare(s, g) {
  const [planet, moon] = await Promise.all([painter("earth"), painter("moon")]);
  const { x, y, d } = geom(g);
  return (c, t, time) => {
    box(c, 0, 0, g.w, g.h, p.night);
    for (let i = 0; i < 65; i++) {
      const a = (i * 197.57) % g.w,
        b = (i * i * 73.4) % g.h;
      oval(c, a, b, 1 + (i % 3), 1 + (i % 3), i % 4 ? p.cloud : p.sun);
    }
    if (s.count && s.action === "orbit") {
      c.save();
      c.setLineDash([10, 16]);
      oval(c, x, y, d * 0.39, d * 0.39, null, p.shallows, 3);
      c.restore();
    }
    g.draw(
      c,
      t,
      (ctx, n) => {
        const width = n.rect[2];
        if (
          n.asset === "moon" &&
          s.count > 1 &&
          Math.floor(t * s.count) + 1 === Number(n.id.split("@")[1])
        )
          oval(ctx, 0, 0, width * 0.58, width * 0.58, null, p.sun, 3);
        (n.asset === "earth" ? planet : moon)(ctx, 0, 0, width, time);
      },
      poses(s, g, t),
    );
  };
}
export const orbit = {
  kind: "orbit",
  version: 1,
  read,
  prepare,
  poses,
  layout,
  schema: z
    .object({
      count: z.number().int().min(0).max(4),
      action: z.enum(["orbit", "model", "assume", "real"]),
      hypothesis: z.boolean(),
    })
    .refine((s) => s.hypothesis || s.count === 1),
  subject: (s) => (s.count ? "moon@1" : "earth@1"),
  active: (n) => n.asset === "moon" || n.asset === "earth",
};
