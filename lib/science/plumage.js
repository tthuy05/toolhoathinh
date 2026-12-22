import { shape, at, oval, p, box, clip } from "./style.js";
import { ease } from "./layout.js";
import { drawDuck } from "./duck.js";
import { ripples } from "./pond.js";

const keys = {
  feather: ["Bộ lông", "Feathers"],
  down: ["Lông tơ", "Down"],
  air: ["Không khí", "Air"],
  water: ["Nước", "Water"],
  layer: ["Lông ngoài", "Outer feathers"],
  interlock: ["Sợi lông đan vào nhau", "Interlocking barbs"],
  repel: ["Giọt nước", "Water droplet"],
  volume: ["Cùng thể tích", "Equal volumes"],
  displace: ["Phần nước bị chiếm chỗ", "Water displaced"],
  below: ["Phần thân dưới nước", "Submerged body"],
  recap: ["Lực đẩy của nước", "Buoyancy"],
};
export const detailKinds = new Set([
  "feather",
  "down",
  "interlock",
  "repel",
  "volume",
  "displace",
  "below",
  "recap",
]);
export function detailFor(s, prior) {
  const t = s.text.toLowerCase();
  if (
    s.people.length ||
    !(s.pond.duck || prior === "duck" || /vịt|duck/.test(t))
  )
    return;
  if (
    /(?:vậy là|tóm lại|so ducks|in summary)/.test(t) &&
    /lực đẩy|buoyancy/.test(t)
  )
    return "recap";
  if (/chiếm chỗ|displaces?/.test(t)) return "displace";
  if (/(?:thân|cơ thể).*?(?:dưới mặt|chìm dưới)|body beneath/.test(t))
    return "below";
  if (
    /cùng (?:một )?thể tích|same volume/.test(t) &&
    /không khí|\bair\b/.test(t)
  )
    return "volume";
  if (/móc vào|đan vào|interlock/.test(t)) return "interlock";
  if (/chống thấm|giọt nước trượt|water-repellent/.test(t)) return "repel";
  if (
    /lông tơ|giữ (?:nhiều )?không khí|thể tích.*vịt|traps? air|feather coat/.test(
      t,
    )
  )
    return "down";
  if (/bộ lông|feathers/.test(t) && !/chải|rỉa|preen/.test(t)) return "feather";
}
export function arrangeDetail(g, spec) {
  const { w, h, v } = g,
    kind = spec.kind;
  const text = (key) => keys[key][spec.locale === "en" ? 1 : 0];
  const side = ["below", "displace"].includes(kind);
  const water = h * (v && !side ? 0.303 : 0.49);
  g.mask.water = [0, water, w, h - water];
  g.mask.air = [0, 0, w, water];
  const d = side ? Math.min(w * 0.72, h * 0.62) : Math.min(w * 0.46, h * 0.536);
  const x = v || side ? w / 2 : w * 0.277;
  g.add("duck@1", "animals/duck", x, water - d * 0.167, d, d * 0.737);
  if (side) {
    const targetY = Math.min(water + 0.257 * h, g.safe[1] + g.safe[3] - 52);
    g.label(kind, text(kind), x, targetY, 0.81 * w);
    return g;
  }
  const cx = v ? w * 0.5 : w * 0.729,
    cy = v ? g.safe[1] + g.safe[3] * 0.71 : g.safe[1] + g.safe[3] * 0.42;
  const r = v
    ? Math.min(w * 0.321, g.safe[3] * 0.203)
    : Math.min(h * 0.228, g.safe[3] * 0.288);
  g.add("inset", kind, cx, cy, 2 * r);
  const tag = (id, label, x, y, limit) =>
    g.label(id, text(label), x, y, limit, { size: v ? 38 : 33 });
  if (kind === "volume") {
    tag("volume", kind, cx, cy - r - 52, w * 0.65);
    tag("air", "air", cx - r * 0.53, cy + r + 52, r * 1.13);
    tag("water", "water", cx + r * 0.53, cy + r + 52, r);
  } else if (kind === "down" || kind === "recap") {
    tag("layer", "layer", cx, cy - r - 51, w * 0.65);
    g.label(
      "down",
      text("down") + " · " + text("air"),
      cx,
      cy + r + 50,
      w * 0.73,
    );
    if (kind === "recap")
      tag(
        "recap",
        "recap",
        x,
        v ? water - d * 0.63 : water + d * 0.38,
        w * 0.52,
      );
  } else tag(kind, kind, cx, cy + r + 51, w * 0.68);
  return g;
}
function feather(c, x, y, k, angle) {
  at(
    c,
    x,
    y,
    k,
    () => {
      shape(
        c,
        "M0 57C-55 3 -19 -33 0 -79Q30 -34 31 0Q32 25 0 57Z",
        p.cloud,
        p.ink,
        2.2,
      );
      shape(c, "M0 78Q-7 8 0 -68", null, p.wood, 2);
      for (let j = 0; j < 8; j++) {
        const y = 40 - j * 11,
          x = 11 + 9 * Math.sin((Math.PI * j) / 8);
        shape(c, `M-2 ${y}l${x} -15M-3 ${y}l${-x + 2} -13`, null, p.sand, 1.45);
      }
    },
    angle,
  );
}
function plumage(c, t, time, kind) {
  const { sin, cos } = Math;
  if (kind === "feather") {
    feather(c, 0, 0, 0.97, 0.54);
    return;
  }
  if (kind === "volume") {
    for (let i = 0; i < 2; i++) {
      const x = i ? 7 : -78;
      box(c, x, -41, 71, 82, i ? p.water : p.foam, 8);
      shape(c, `M${x} -41h71v82h-71Z`, null, p.ink, 2.5);
      if (i) shape(c, "M15 -24q10 -8 21 0t20 0t16 -1", null, p.foam, 3);
      else
        for (let j = -1; j < 2; j++)
          shape(c, `M-67 ${19 * j}h38q12 0 10 -7`, null, p.wind, 2);
    }
    return;
  }
  if (kind === "interlock") {
    for (let j = -4; j <= 4; j++) {
      at(
        c,
        j * 28 - 6,
        0,
        1,
        () => {
          shape(c, "M0 -102V102", null, p.wood, 5);
          for (let n = -5; n <= 5; n++) {
            const y = n * 22;
            shape(c, `M0 ${y}l19 -13q7 -5 5 4`, null, p.brown, 2.4);
            shape(c, `M28 ${y - 5}l-14 -7q-4 -3 0 -5`, null, p.tile, 2.3);
          }
        },
        0.14,
      );
    }
    const u = ease(t * 2);
    oval(c, 19, -12, 21 + 7 * u, 19 + 6 * u, null, p.sun, 4);
    return;
  }
  box(c, -110, -25, 220, 143, p.shallows);
  for (let i = -4; i <= 4; i++)
    at(
      c,
      22 * i,
      74,
      1,
      () => {
        for (let j = -4; j <= 4; j++) {
          const a = j * 0.212 + 0.03 * sin(time + i);
          const x = 43 * sin(a),
            y = -66 * cos(a);
          shape(
            c,
            `M0 0Q${x * 0.8} -27 ${x} ${y}`,
            null,
            j % 3 ? p.foam : p.abyss,
            1.6,
          );
          for (let side of [-1, 1])
            shape(
              c,
              `M${x * 0.68} ${y * 0.59}l${side * 7} -11`,
              null,
              p.foam,
              1,
            );
        }
      },
      i * 0.092,
    );
  shape(c, "M-110 56Q0 88 110 53V120H-110Z", p.cream, p.wood, 2);
  const drop = kind === "repel";
  for (let j = -3; j <= 3; j++)
    feather(c, j * 35, -17 + j * 6 - (drop ? 0 : 10 * ease(t * 2)), 0.76, 1.77);
  if (drop) {
    const u = ease(t),
      x = -58 + 143 * u,
      y = -55 + 0.18 * x + 22 * u ** 6;
    at(
      c,
      x,
      y,
      1,
      () => {
        shape(
          c,
          "M-14 7Q-16 -7 0 -22Q23 1 11 10Q-4 18 -14 7",
          p.water,
          p.abyss,
          2.5,
        );
        oval(c, -5, -3, 3, 6, p.foam);
      },
      0.36,
    );
  } else {
    // A band of air remains enclosed in the barbules, with no rising bubbles.
    for (let i = -2; i <= 2; i++)
      oval(c, 30 * i, 28 + sin(i * 5) * 7, 8, 10, p.sun + "96");
  }
}
export function drawDetail(c, g, t, time, kind) {
  const duck = g.nodes[0],
    w = duck.rect[2],
    x = duck.local.x,
    y = g.mask.water[1];
  const inset = g.nodes[1];
  const focusX = x - w * 0.053,
    focusY = y - 0.075 * w;
  if (inset) {
    const { x: cx, y: cy } = inset.local;
    shape(c, `M${focusX} ${focusY}L${cx} ${cy}`, null, p.ink, 5);
    shape(c, `M${focusX} ${focusY}L${cx} ${cy}`, null, p.cloud, 2);
  }
  g.draw(c, t, (ctx, n) => {
    if (n.id === "duck@1") {
      drawDuck(
        ctx,
        0,
        w * 0.167,
        w,
        {
          action: "float",
          zone: "water",
          instance_id: "duck@1",
          x: 0.5,
          from: 0.5,
          dir: 1,
        },
        t,
        time,
      );
      ripples(ctx, 0, w * 0.167, w, time);
      if (inset)
        oval(ctx, -w * 0.053, w * 0.092, w * 0.088, w * 0.057, null, p.sun, 6);
      else {
        const k = w / 190;
        clip(ctx, -w / 2, w * 0.167, w, w * 0.21, () => {
          at(ctx, -95 * k, -70 * k, k, () => {
            shape(
              ctx,
              "M25 79Q49 97 67 71Q101 58 133 78Q141 110 96 116Q50 113 25 79Z",
              kind === "displace" ? p.sun + "ef" : p.water + "cc",
              p.abyss,
              2,
            );
          });
        });
        const bottom = g.labels[0].bounds[1] - y + 0.167 * w - 6;
        const start = w * 0.232;
        const end = start + (bottom - start) * ease(t * 3);
        if (bottom > start) {
          shape(ctx, `M0 ${start}V${end}`, null, p.abyss, 4);
          oval(
            ctx,
            0,
            start,
            8,
            8,
            kind === "displace" ? p.sun : p.water,
            p.abyss,
            3,
          );
        }
      }
    } else {
      const r = n.rect[2] / 2;
      oval(ctx, 0, 0, r, r, p.haze, p.ink, 6);
      ctx.save();
      ctx.clip();
      at(ctx, 0, 0, r / 100, () => plumage(ctx, t, time, kind));
      ctx.restore();
      oval(ctx, 0, 0, r - 6, r - 6, null, p.cloud, 5);
    }
  });
}
