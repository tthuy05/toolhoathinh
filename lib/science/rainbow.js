import { z } from "zod";
import { p, oval, shape, at, box } from "./style.js";
import { panel, halo } from "./panel.js";
import { sky, backdrop, pathStroke, point } from "./ground.js";
import { ease } from "./layout.js";
const { PI, sin, cos, asin } = Math;
const labels = {
  observer: ["Từ giọt nước tới mắt", "Light reaching the eye"],
  arc: ["Cầu vồng", "Rainbow"],
  sunlight: ["Nắng và giọt nước", "Sunlight and drops"],
  drop: ["Trong giọt nước", "Inside a drop"],
  enter: ["Khúc xạ", "Refraction"],
  reflect: ["Phản xạ bên trong", "Internal reflection"],
  split: ["Tách màu", "Dispersion"],
};
const colors = [
  "#E35742",
  "#EF9238",
  "#FCD351",
  "#66AD68",
  "#448CC3",
  "#494F9E",
  "#8A63BC",
];
function read(t, prev, _meaning, continuous) {
  if (/không (?:có|thấy).*cầu vồng|vẽ cầu vồng|no rainbow/.test(t)) return;
  if (
    !/cầu vồng|ánh sáng.*giọt nước|rainbow|sunlight.*drops/.test(t) &&
    !(prev && /giọt nước|ánh sáng|tia sáng|light|drop/.test(t))
  )
    return;
  const action =
    continuous &&
    /mắt|đỏ|tím|eye|violet/.test(t) &&
    /người|phía|chệch khỏi mắt|mắt người|observer|eye/.test(t)
      ? "observer"
      : continuous &&
          /tia sáng tím|đỏ|trở ra|ra không khí|violet/.test(t) &&
          !/cầu vồng/.test(t)
        ? "split"
        : /cầu vồng|rainbow/.test(t)
          ? "arc"
          : /tách|màu|dispers|split/.test(t)
            ? "split"
            : /phản xạ|reflect/.test(t)
              ? "reflect"
              : /đổi hướng|khúc xạ|refract|bend/.test(t)
                ? "enter"
                : /mặt trời|sunlight/.test(t)
                  ? "sunlight"
                  : "drop";
  const to = {
    observer: 0,
    arc: 0,
    sunlight: 0,
    drop: 1,
    enter: 2,
    reflect: 3,
    split: 4,
  }[action];
  const drops =
    action === "arc" &&
    /giọt|drops?/.test(t) &&
    !/không (?:có |còn )?(?:nhiều )?giọt|without (?:water )?drops/.test(t);
  return {
    action,
    to,
    from: Math.min(to, prev?.to || 0),
    ...(drops ? { drops } : {}),
  };
}
// Ray geometry in screen coordinates. The spread is enlarged for legibility.
export function lightPath(k) {
  const i = PI / 3,
    r = asin(sin(i) / (1.331 + 0.012 * k));
  const pos = (a) => [67 + 100 * cos(a), -49 + 100 * sin(a)];
  const enter = pos(PI + i),
    back = pos(i - 2 * r),
    exit = pos(PI + i - 4 * r);
  const out = PI + 2 * i - 4 * r;
  return [
    [-228, enter[1]],
    enter,
    back,
    exit,
    [exit[0] + 208 * cos(out), exit[1] + 208 * sin(out)],
  ];
}
function paint(c, s, t, time) {
  if (s.action === "observer") {
    // A higher drop directs red to the eye. Violet from it passes below the eye.
    const eye = [-160, 120];
    for (const [j, y] of [-120, -63].entries()) {
      halo(c, 118, y, 34);
      const incoming = [
        [-210, y - 14],
        [86, y - 14],
      ];
      pathStroke(c, incoming, p.cloud, 5, ease(t * 4));
      for (const [k, col] of [colors[0], colors.at(-1)].entries()) {
        const ray = [
          [90, y + 13],
          [eye[0], eye[1] + (k - j) * 57],
        ];
        const progress = ease((t - 0.2) * 2);
        pathStroke(c, ray, col, 5, progress);
        const dot = point(ray, Math.min(progress, (time * 0.64) % 1));
        oval(c, dot.x, dot.y, 6, 6, p.cloud);
      }
    }
    shape(
      c,
      "M-204 120Q-160 78 -116 120Q-160 162 -204 120Z",
      p.cloud,
      p.ink,
      4,
    );
    oval(c, ...eye, 16, 16, p.shallows, p.ink, 3);
    oval(c, ...eye, 8, 8, p.ink);
    return;
  }
  if (s.action === "arc") {
    c.save();
    c.globalAlpha = 0.65 + 0.3 * ease(t);
    for (let [i, col] of colors.entries()) {
      const r = 335 - i * 16;
      c.beginPath();
      c.arc(0, 169, r, PI, PI + PI * (0.75 + 0.25 * ease(t * 2)));
      c.lineWidth = 16.8;
      c.strokeStyle = col;
      c.stroke();
    }
    c.restore();
    if (s.drops)
      for (let i = 0; i < 9; i++) {
        const x = ((i % 3) - 1) * 79 + 13 * sin(time + i),
          y = -28 + Math.floor(i / 3) * 66 + 9 * sin(time * 1.6 + i * 0.74);
        halo(c, x, y, 12 + (i % 4));
      }
    for (let j = 0; j < 6; j++)
      oval(
        c,
        (j < 3 ? -1 : 1) * (253 + (j % 3) * 43),
        156 + 10 * sin(j),
        53,
        29,
        p.cloud,
      );
    return;
  }
  if (s.action === "sunlight") {
    oval(c, -189, -92, 42, 42, p.sun);
    for (let i = 0; i < 9; i++) {
      const x = 5 + (i % 3) * 90,
        y = -80 + Math.floor(i / 3) * 105 + 13 * sin(i + time);
      pathStroke(
        c,
        [
          [-189, -92],
          [x, y],
        ],
        p.sun,
        2.8,
      );
      halo(c, x, y, 20);
    }
    return;
  }
  halo(c, 67, -49, 100);
  const stage = s.from + (s.to - s.from) * ease(t * 1.42);
  const rays = colors.map((_, k) => lightPath(k));
  for (let i = 0; i < stage; i++) {
    const f = Math.min(1, stage - i);
    const spectral = i > 0 && s.action === "split";
    const count = spectral ? colors.length : 1;
    for (let k = 0; k < count; k++) {
      const leg = rays[k].slice(i, i + 2);
      pathStroke(c, leg, spectral ? colors[k] : p.ink, spectral ? 4 : 6, f);
      if (!spectral) pathStroke(c, leg, p.sun, 4, f);
    }
    const q = point(rays[0].slice(i, i + 2), (0.28 + time * 0.5) % 1);
    if ((0.28 + time * 0.5) % 1 <= f)
      at(
        c,
        q.x,
        q.y,
        1,
        () => shape(c, "M-8 -6L6 0L-8 6L-4 0Z", p.cloud, p.ink, 1.6),
        q.angle,
      );
  }
}
export const rainbow = panel("rainbow", 2, labels, read, paint, {
  fields: { drops: z.boolean().optional() },
  size: (s) => (s.action === "arc" ? [800, 400] : [480, 400]),
  background(s, g) {
    if (s.action === "arc") {
      const base = g.h,
        b = backdrop(g, base, true);
      return (c, t, time) => {
        c.drawImage(b, 0, 0);
        sky(c, g, base, time);
      };
    }
    return (c) => {
      const gr = c.createLinearGradient(0, 0, 0, g.h);
      gr.addColorStop(0, p.abyss);
      gr.addColorStop(1, p.deep);
      box(c, 0, 0, g.w, g.h, gr);
    };
  },
});
