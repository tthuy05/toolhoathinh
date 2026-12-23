import { z } from "zod";
import { p, at, oval, box, shape } from "./style.js";
import { painter } from "./catalog.js";
import { flow, tag, pathStroke } from "./ground.js";
import { fauna } from "./fauna.js";
import { land } from "./land.js";
import { changes } from "./changes.js";
import { workshop } from "./workshop.js";
import { horizons } from "./horizons.js";
const registry = [...horizons, ...workshop, ...changes, ...land, ...fauna];
const bound = (pattern) =>
  new RegExp("(?<![\\p{L}\\p{N}])(?:" + pattern + ")(?![\\p{L}\\p{N}])", "iu");
const entries = new Map();
for (const [
  id,
  assets,
  subject,
  cue,
  vi,
  en,
  paint,
  theme = "day",
] of registry) {
  if (entries.has(id)) throw Error("Trùng cơ chế " + id);
  entries.set(id, {
    id,
    assets: assets.split(" "),
    noun: bound(subject),
    cue: bound(cue),
    vi,
    en,
    paint,
    theme,
  });
}
const negative = bound(
  "không(?! khí)|chưa|đừng|chẳng|ngừng|ngưng|thôi|dừng|never|without|no|not|stop(?:s|ped)?|doesn.t|don.t|isn.t|can.t",
);
function read(t, previous) {
  if (/\?|^(?:vì sao|tại sao|why |how )|chưa rõ|chưa chắc/.test(t)) return;
  const item = [...entries.values()].find(
    (a) => a.noun.test(t) && a.cue.test(t),
  );
  const prior = entries.get(previous?.action);
  const e =
    item ||
    (prior &&
      prior.cue.test(t) &&
      /^(?:nó |chúng |ở đây |phía |khi ấy |it |they |here )/.test(t) &&
      prior);
  if (!e) return;
  const hypothesis = e.theme === "hypothesis";
  if (
    hypothesis
      ? !bound(
          "giả sử|giả định|nếu|hình dung|imagine|suppose|what if|if|hypothetical",
        ).test(t)
      : negative.test(t)
  )
    return;
  const reverse = e.id === "drawWater" && /(thả|hạ|lower)/.test(t);
  return {
    action: e.id,
    components: e.assets,
    hypothesis,
    from: reverse ? 1 : 0,
    to: reverse ? 0 : 1,
  };
}
export function linkStudies(shots) {
  // Consecutive descriptions of the same physical change share one progression.
  for (let i = 0; i < shots.length;) {
    const step = shots[i++].lesson;
    if (
      step?.kind !== "study" ||
      ![
        "dayNight",
        "seasons",
        "moonPhase",
        "sunset",
        "lunarEclipse",
        "tide",
        "freefall",
        "flock",
        "desert",
        "huddle",
        "owlWing",
        "stash",
        "lifespan",
        "quills",
        "stopSpin",
        "leafLitter",
        "drift",
        "iceMelt",
        "sled",
        "darkEarth",
        "shoot",
        "collapse",
        "wormRise",
        "tailRelease",
        "righting",
        "fold",
        "pigment",
        "surface",
        "dissolve",
        "rootCrack",
        "humus",
        "slip",
        "lattice",
        "trapClose",
        "erupt",
        "autumn",
        "storeWater",
        "wallow",
        "verticalSwim",
        "lotusRoll",
        "earthWall",
        "oxidize",
        "shadowLength",
        "fogGlass",
        "rounded",
        "tension",
        "counterweight",
        "bikeRide",
        "paperSheet",
        "evaporateSalt",
        "weave",
        "pencilCore",
        "browning",
        "cookRice",
        "greyHair",
        "blush",
        "yawn",
        "dough",
        "eggSet",
        "freezeFood",
        "goosebumps",
        "condense",
        "scatterSnow",
        "thunder",
      ].includes(step.action)
    )
      continue;
    const span = [step];
    while (
      i < shots.length &&
      shots[i].lesson?.kind === step.kind &&
      shots[i].lesson?.action === step.action
    )
      span.push(shots[i++].lesson);
    span.forEach((s, j) => {
      s.from = j / span.length;
      s.to = (j + 1) / span.length;
    });
  }
}
const key = (s) => s.components[0] + "@1";
export const studies = {
  kind: "study",
  version: 2,
  read,
  schema: z
    .object({
      action: z.enum([...entries.keys()]),
      components: z.array(z.string()).min(1),
      hypothesis: z.boolean(),
    })
    .refine(
      (s) => s.components.join(" ") === entries.get(s.action).assets.join(" "),
    ),
  subject: key,
  layout(g, s) {
    const [l, y, w, h] = g.safe,
      mid = l + w / 2;
    const scale = Math.min(w / 760, (h * 0.78) / 380);
    const item = entries.get(s.action);
    g.add(key(s), item.assets[0], mid, y + h * 0.565, 760 * scale, 380 * scale);
    tag(
      g,
      s,
      {
        name:
          s.from > s.to
            ? ["Thả gầu xuống giếng", "Lowering the bucket"]
            : [item.vi, item.en],
      },
      "name",
      mid,
      y + h * (g.v ? 0.235 : 0.071),
    );
    return g;
  },
  async prepare(s, g) {
    const item = entries.get(s.action),
      paints = await Promise.all(item.assets.map(painter));
    const scale = g.nodes[0].rect[2] / 760;
    return (c, t, time) => {
      const colors = {
        night: [p.night, p.abyss],
        sea: [p.haze, p.shallows],
        land: [p.sky, p.haze],
        hypothesis: [p.far, p.haze],
      }[item.theme] || [p.haze, p.cloud];
      const bg = c.createLinearGradient(0, 0, 0, g.h);
      bg.addColorStop(0, colors[0]);
      bg.addColorStop(1, colors[1]);
      box(c, 0, 0, g.w, g.h, bg);
      g.draw(c, t, (ctx) =>
        at(ctx, 0, 0, scale, () => {
          const u = s.from + (s.to - s.from) * t * t * (3 - 2 * t),
            phase = time * 4;
          const icon = (
            i,
            x,
            y,
            width,
            angle = 0,
            flip = 1,
            opts = {},
            // Planet rotation follows the linked sequence across narration cuts.
            clock = item.assets[i] === "earth" ? 8 * u : time,
          ) => paints[i](ctx, x, y, width, clock, flip, angle, opts);
          const dot = (x, y, r, color, ry = r, stroke = null, angle = 0) =>
            oval(ctx, x, y, r, ry, color, stroke, 2.8, angle);
          const rect = (x, y, w, h, col, r = 0) => box(ctx, x, y, w, h, col, r);
          const line = (points, color = p.ink, width = 4, end = 1) =>
            pathStroke(ctx, points, color, width, end);
          const path = (d, fill = null, stroke = p.ink, width = 3) =>
            shape(ctx, d, fill, stroke, width);
          const route = (...points) => flow(ctx, points, time);
          const draw = (x, y, k, f, a = 0) => at(ctx, x, y, k, f, a);
          const ripple = (x, y, r = 90, col = p.deep) => {
            for (let i = 0; i < 3; i++) {
              const a = (i / 3 + time * 0.6) % 1;
              ctx.save();
              ctx.globalAlpha = 1 - a;
              oval(ctx, x, y, 3 + a * r, 3 + a * r, null, col, 5);
              ctx.restore();
            }
          };
          const cloud = (x, y, r, color = p.cloud) => {
            dot(x, y, r, color, r * 0.42);
            dot(x - r * 0.25, y - r * 0.24, r * 0.51, color);
            dot(x + r * 0.31, y - r * 0.21, r * 0.4, color);
          };
          const bed = (col = p.sand, y = 100) => {
            rect(-380, y, 760, 180 - y, col, 20);
            for (let i = 0; i < 24; i++)
              dot(
                -357 + ((i * 131) % 715),
                y + 14 + ((i * 71) % (160 - y)),
                4 + (i % 10),
                p.ink + "26",
                3 + (i % 4),
              );
          };
          const rays = (x, y, r, n = 10, color = p.honey) => {
            for (let i = 0; i < n; i++)
              draw(
                x,
                y,
                1,
                () =>
                  line(
                    [
                      [r, 0],
                      [r + 14 + 6 * Math.sin(phase), 0],
                    ],
                    color,
                    5,
                  ),
                (i * 2 * Math.PI) / n,
              );
          };
          item.paint({
            c: ctx,
            p,
            t,
            u,
            time,
            b: Math.sin(phase),
            icon,
            dot,
            rect,
            line,
            path,
            route,
            draw,
            ripple,
            cloud,
            bed,
            rays,
          });
        }),
      );
    };
  },
};
