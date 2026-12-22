import { createCanvas } from "@napi-rs/canvas";
import { z } from "zod";
import { pack, documentOf } from "../v2/pack.js";
import { p, box, oval, at, shape } from "./style.js";
import { ease } from "./layout.js";
const { sin, cos, PI } = Math;
const species = ["animals/fish_carp", "animals/fish_silver"];
const bodies = species.map(
  (id) =>
    documentOf(pack.assets[id].file)
      .getElementById("body")
      .getElementsByTagName("path")[0],
);
const schema = z.object({
  action: z.enum([
    "swim",
    "stop",
    "turn",
    "inspect",
    "flow",
    "oxygen",
    "fins",
    "hold",
  ]),
  species: z.enum(species),
  school: z.boolean(),
  direction: z.literal([1, -1]),
  from: z.number().min(0.1).max(0.9),
  to: z.number().min(0.1).max(0.9),
});
function read(t, prev, meaning) {
  if (meaning?.intents.includes("question")) return;
  if (
    /vịt|cá voi|cá heo|cá mập|cá biển|cá ngựa|cá sấu|không có cá|no fish/.test(
      t,
    )
  )
    return;
  const explicit =
    /cá chép|cá bạc|mang cá|nắp mang|cá (?:thở|hô hấp|đổi hướng|dừng bơi)|đàn cá(?!\p{L})|\bcarp\b|silver fish|fish gills|school of fish/iu.test(
      t,
    );
  if (
    !explicit &&
    !(
      prev &&
      /mang|ô xy|oxy|ô-xi|miệng|cá |đuôi|vây|bơi|chúng|gills|mouth|swim|fins?|oxygen|tail/.test(
        t,
      )
    )
  )
    return;
  const id = /cá bạc|silver fish/.test(t)
    ? species[1]
    : /cá chép|carp/.test(t)
      ? species[0]
      : prev?.species || species[0];
  const action =
    /đổi hướng|quay đầu|turns? around/.test(t) && !/không (?:quay|đổi)/.test(t)
      ? "turn"
      : /ngừng|dừng|không bơi|stop/.test(t)
        ? "stop"
        : /ô xy|ô-xi|oxy|ô xi|oxygen/.test(t)
          ? "oxygen"
          : /đi vào|qua mang|nước thoát|chảy qua|flows?|over the gills/.test(t)
            ? "flow"
            : /nắp mang|mang cá|miệng|thở|hô hấp|gills|mouth/.test(t)
              ? "inspect"
              : /đuôi|vây|fin|tail/.test(t)
                ? "fins"
                : prev?.action === "stop" && !/bơi|swim/.test(t)
                  ? "hold"
                  : "swim";
  const direction =
    prev?.action === "turn" ? -prev.direction : prev?.direction || 1;
  const from = prev?.to ?? 0.29;
  const to = Math.max(
    0.25,
    Math.min(
      0.75,
      from +
        direction *
          ({ swim: 0.255, turn: -0.25, stop: 0.042, fins: 0.055 }[action] || 0),
    ),
  );
  return {
    action,
    species: id,
    school: /đàn cá|school of fish/.test(t) || !!prev?.school,
    direction,
    from,
    to,
  };
}
const id = (s) => s.species + "@1";
const detail = (s) => ["flow", "inspect", "oxygen"].includes(s.action);
const focus = (s) => detail(s) || s.action === "fins";
const count = (s) => (s.school && !focus(s) ? 3 : 1);
const bodySize = (s, g) =>
  s.action === "oxygen"
    ? Math.min(g.safe[2] * 0.477, g.safe[3] * 0.8, g.v ? 390 : 720)
    : Math.min(
        g.safe[2] *
          (detail(s) ? 0.814 : focus(s) ? 0.82 : s.school ? 0.31 : 0.52),
        g.safe[3] *
          (detail(s) ? 0.95 : focus(s) ? 0.93 : s.school ? 0.38 : 0.765),
      );
export function fishPose(s, t, time, i = 0) {
  const turning = s.action === "turn",
    stop = s.action === "stop",
    stationary = detail(s) || s.action === "hold";
  const phase = turning ? ease((t - 0.18) / 0.36) : 0;
  const speed = stationary ? 0 : stop ? 1 - ease(t / 0.65) : 1;
  const move = stationary
    ? 0
    : stop
      ? ease(t / 0.61)
      : turning
        ? ease((t - 0.56) / 0.44)
        : ease(t);
  const x = s.from + (s.to - s.from) * move;
  const wave = time * 6.3 + i * 1.93;
  return {
    x,
    speed,
    phase,
    dir: s.direction * cos(PI * phase),
    tail: sin(wave) * 0.29 * speed,
    fin: sin(wave - 0.86) * 0.44 * speed,
    operculum: (1 + sin(time * 4.9)) * 0.5,
  };
}
function poses(s, g, t) {
  const map = {};
  const [l, top, w, h] = g.safe;
  const d = bodySize(s, g);
  for (let i = 0; i < count(s); i++) {
    const q = fishPose(s, t, t, i);
    const range = w - d;
    const x = focus(s)
      ? g.w * 0.5
      : l + d / 2 + range * (0.04 + 0.92 * (q.x - 0.25) * 2);
    const offset = i ? (i === 1 ? 1 : -1) : 0;
    map[s.species + "@" + (i + 1)] = {
      x:
        s.action === "oxygen" && !g.v
          ? g.w * 0.294
          : x + offset * range * 0.032,
      y:
        top +
        h * (s.action === "oxygen" && g.v ? 0.243 : 0.504 + offset * 0.263),
    };
  }
  return map;
}
const labels = {
  inspect: ["Miệng và nắp mang", "Mouth and gill cover"],
  flow: ["Nước đi qua mang", "Water across gills"],
  oxygen: ["Ô xy từ nước vào máu", "Oxygen enters the blood"],
  fins: ["Đuôi và vây", "Tail and fins"],
  stop: ["Dừng bơi", "At rest"],
  turn: ["Đổi hướng", "Turning"],
  water: ["Nước", "Water"],
  blood: ["Máu", "Blood"],
};
function layout(g, s) {
  const d = bodySize(s, g),
    pos = poses(s, g, 0.5);
  g.mask.water = [0, 0, g.w, g.h];
  for (const [key, a] of Object.entries(pos))
    g.add(key, s.species, a.x, a.y, d, d * 0.626, { mask: "water" });
  const [l, y, w, h] = g.safe;
  const tag = (k, x, top) =>
    g.label(k, labels[k][s.locale === "en" ? 1 : 0], x, top, w * 0.86);
  if (s.action === "oxygen") {
    const x = g.v ? g.w * 0.5 : g.w * 0.727,
      mid = y + h * (g.v ? 0.661 : 0.5),
      r = h * (g.v ? 0.187 : 0.29);
    g.add("exchange", "exchange", x, mid, 2 * r);
    tag("oxygen", g.v ? g.w / 2 : g.w * 0.294, y + h * (g.v ? 0.05 : 0.103));
    tag("water", x, mid - r - 51);
    tag("blood", x, mid + r + 51);
  } else if ((labels[s.action] && !s.school) || focus(s))
    tag(s.action, g.w / 2, y + h * 0.089);
  return g;
}
export function underwater(g) {
  const { w, h } = g,
    canvas = createCanvas(w, h),
    c = canvas.getContext("2d");
  const bg = c.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, p.shallows);
  bg.addColorStop(1, p.abyss);
  box(c, 0, 0, w, h, bg);
  for (let j = -1; j < 10; j++)
    at(c, w * j * 0.16, 0, 1, () => {
      shape(
        c,
        `M0 0H63L${h * 0.47} ${h * 0.93}L${h * 0.31} ${h * 0.93}Z`,
        p.foam + "17",
        null,
      );
    });
  shape(
    c,
    `M0 ${h * 0.87}Q${w * 0.65} ${h * 0.99} ${w} ${h * 0.87}V${h}H0Z`,
    p.sand,
    null,
  );
  for (let j = 0; j < 41; j++) {
    const x = (j * 197) % w;
    oval(
      c,
      x,
      h * (0.93 + 0.06 * sin(j) ** 2),
      22 + (j % 12),
      12 + (j % 7),
      [p.far, p.wood, p.honey][j % 3],
      p.abyss,
      3,
    );
  }
  for (let side of [-1, 1])
    for (let j = 0; j < 7; j++)
      at(
        c,
        side < 0 ? w - j * 15 : j * 15,
        h * 0.93,
        0.56 + 0.4 * cos(4 * j) ** 2,
        () => {
          shape(
            c,
            "M0 7Q-24 -68 -6 -135Q29 -219 2 -292Q72 -242 25 -105Q10 -68 32 0Z",
            j % 2 ? p.reed : p.far,
            p.abyss,
            4,
          );
        },
        (j - 2) * 0.095 * side,
      );
  return canvas;
}
export function fishBody(c, s, q, t, time) {
  const carp = s.species === species[0],
    base = bodies[carp ? 0 : 1];
  const fin = carp ? p.honey : p.metal;
  at(
    c,
    34,
    58,
    1,
    () => shape(c, "M1 -6L-28 -29L-23 1L-28 24L2 5Z", fin, p.ink, 2.1),
    q.tail,
  );
  shape(c, "M63 36Q74 18 91 24L101 39Z", fin, p.ink, 2);
  shape(c, base.getAttribute("d"), base.getAttribute("fill"), p.ink, 2);
  for (let j = 0; j < 3; j++)
    at(c, 54 + j * 14, 48, 1, () =>
      shape(c, "M0 0q9 7 0 15", null, p.wood, 1.1),
    );
  at(
    c,
    91,
    75,
    1,
    () => shape(c, "M-10 -1L4 14L10 -2", fin, p.ink, 1.9),
    q.fin * 0.55,
  );
  at(
    c,
    96,
    61,
    1,
    () => shape(c, "M2 0Q-10 -8 -27 6Q-7 18 2 0Z", fin, p.ink, 1.5),
    q.fin,
  );
  const cut = ["flow", "oxygen"].includes(s.action);
  if (cut) {
    shape(c, "M107 43Q87 54 100 73L133 64L137 56Z", p.cream, p.wood, 1.3);
    for (let i = 0; i < 4; i++) {
      const x = 100 + i * 3.85;
      shape(c, `M${x + 5} 47q-12 9 -2 21`, null, p.coral, 2.5);
    }
  } else
    shape(c, `M107 40Q${98 - 7 * q.operculum} 56 107 71`, null, p.ink, 1.7);
  oval(c, 122, 49, 4, 4, p.ink);
  oval(c, 123, 48, 1.25, 1.25, p.foam);
  shape(c, `M130 60Q135 ${61 + q.operculum * 3} 140 59`, null, p.ink, 1.7);
  if (cut) {
    // Flow passes from the open mouth to the gills, then leaves behind the cover.
    const trail = "M163 59L115 59Q98 58 96 72L82 85";
    shape(c, trail, null, p.foam, 5);
    shape(c, trail, null, p.deep, 2.9);
    shape(c, "M88 73L80 87L95 82Z", p.deep, p.foam, 1);
    for (let j = 0; j < 4; j++) {
      const u = (time * 0.45 + j / 4) % 1;
      oval(
        c,
        161 - u * 78,
        59 + 24 * ease((u - 0.66) / 0.36),
        1.85,
        1.85,
        p.foam,
      );
    }
    if (s.action === "oxygen") {
      shape(c, "M74 41Q96 34 110 49", null, p.rose, 6);
      shape(c, "M74 41Q96 34 110 49", null, p.coral, 3);
      for (let j = 0; j < 4; j++) {
        const u = (time * 0.37 + j / 4) % 1;
        oval(c, 119 - 32 * u, 59 - 20 * ease(u), 2, 2, p.sun, p.wood, 0.7);
      }
    }
  } else if (s.action === "inspect") {
    oval(c, 102, 56, 12 + ease(t) * 3, 19, null, p.sun, 2);
    oval(c, 136, 60, 9, 7, null, p.foam, 2);
  } else if (s.action === "fins") {
    oval(c, 20, 56, 19, 31, null, p.sun, 1.8);
    oval(c, 82, 63, 21, 15, null, p.foam, 1.7);
  }
}
async function prepare(s, g) {
  const bg = underwater(g);
  return (c, t, time) => {
    c.drawImage(bg, 0, 0);
    if (s.action === "oxygen") {
      const [fish, lens] = g.nodes;
      shape(
        c,
        `M${fish.local.x + fish.rect[2] * 0.115 * s.direction} ${fish.local.y}L${lens.local.x} ${lens.local.y}`,
        null,
        p.foam,
        4,
      );
    }
    g.draw(
      c,
      t,
      (ctx, n) => {
        if (n.id === "exchange") {
          at(ctx, 0, 0, n.rect[2] / 200, () => {
            oval(ctx, 0, 0, 99, 99, p.shallows, p.ink, 3);
            ctx.save();
            ctx.clip();
            box(ctx, -105, 3, 210, 100, p.rose);
            shape(ctx, "M-105 4H105", null, p.cream, 7);
            shape(ctx, "M-105 -1H105 M-105 9H105", null, p.wood, 1.7);
            for (let i = -3; i <= 3; i++) {
              oval(
                ctx,
                i * 36 - 5,
                56 + 10 * sin(i * 5),
                17,
                10,
                p.coral,
                p.tile,
                2,
                0.16 * i,
              );
              const phase = (time * 0.44 + i * 0.301 + 2) % 1;
              oval(
                ctx,
                i * 26,
                -69 + 116 * phase,
                4.9,
                4.9,
                p.sun,
                p.wood,
                1.6,
              );
            }
            for (let i of [-1, 1])
              shape(ctx, `M${i * 39} -35v58m-8 -10l8 10l8 -10`, null, p.ink, 3);
            ctx.restore();
            oval(ctx, 0, 0, 97, 97, null, p.foam, 2.5);
          });
          return;
        }
        const i = Number(n.id.split("@")[1]) - 1;
        const q = fishPose(s, t, time, i);
        const k = n.rect[2] / 172;
        at(ctx, 0, 0, k, () => {
          if (Math.abs(q.dir) < 0.35) {
            const color = s.species === species[0] ? p.honey : p.metal;
            for (let side of [-1, 1])
              oval(ctx, side * 23, 4, 12, 6, color, p.ink, 2, side * 0.48);
            oval(ctx, 0, 0, 20, 27, color, p.ink, 2);
            for (let side of [-1, 1]) oval(ctx, side * 14, -8, 3, 3, p.ink);
            oval(ctx, 0, 6, 5, 2, p.ink);
            return;
          }
          ctx.scale(q.dir, 1);
          ctx.translate(-84, -53);
          fishBody(ctx, s, q, t, time);
        });
      },
      poses(s, g, t),
    );
  };
}
export const gills = {
  kind: "gills",
  version: 2,
  place: "pond_cross_section",
  schema,
  read,
  layout,
  prepare,
  poses,
  subject: id,
  active: () => true,
  assets: (s) => [s.species],
};
