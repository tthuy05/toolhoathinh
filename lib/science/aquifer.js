import { z } from "zod";
import { p, oval, shape, box, at } from "./style.js";
import { sky, backdrop, tag, point, pathStroke } from "./ground.js";
import { ease } from "./layout.js";

const labels = {
  flow: ["Dòng nước ngầm", "Groundwater flow"],
  rain: ["Mưa", "Rain"],
  infiltrate: ["Thấm vào đất", "Infiltration"],
  pores: ["Nước giữa các hạt", "Water in the pores"],
  zone: ["Vùng bão hòa", "Saturated zone"],
  cracks: ["Khe nứt trong đá", "Rock fractures"],
  recharge: ["Bổ sung nước ngầm", "Groundwater recharge"],
};
function read(t, prev) {
  if (
    /không (?:có |thể )?thấm|không mưa|không có nước ngầm|does not infiltrate/.test(
      t,
    )
  )
    return;
  if (
    !/nước ngầm|tầng chứa nước|nước mưa.*thấm|mưa rơi xuống mặt đất|groundwater|rain.*into the ground|aquifer/.test(
      t,
    ) &&
    !(prev && /mưa|thấm|khoảng trống|bão hòa|khe|saturated|pores|rain/.test(t))
  )
    return;
  const action =
    /nước ngầm.*(?:di chuyển|dịch chuyển|suối|sông|góp mặt)|mạch suối|groundwater flows/.test(
      t,
    )
      ? "flow"
      : /bổ sung|recharg/.test(t)
        ? "recharge"
        : /thấm|infiltrat|seeps/.test(t)
          ? "infiltrate"
          : /khe|fracture|crack/.test(t)
            ? "cracks"
            : /khoảng trống|pores/.test(t)
              ? "pores"
              : /nước ngầm|tầng chứa nước|bão hòa|saturat|groundwater|aquifer/.test(
                    t,
                  )
                ? "zone"
                : "rain";
  const from = prev?.to ?? 0;
  return { action, from, to: action === "rain" ? 0 : 1 };
}
export function layers(g) {
  const [l, y, w, h] = g.safe,
    ground = y + h * 0.351,
    table = y + h * 0.617,
    rock = y + h * 0.817,
    step = Math.min(w * 0.075, (rock - table) * 0.49);
  return { l, y, w, h, ground, table, rock, step };
}
export function routes(g) {
  const { ground, table, step } = layers(g);
  return [-1, 0, 1].map((i) => {
    const x = g.w * (0.5 + 0.231 * i);
    return Array.from({ length: 8 }, (_, j) => [
      x + 0.42 * step * Math.sin(j * 1.63 + i * 5),
      ((table - ground + step * 0.32) * j) / 7 + ground - 5,
    ]);
  });
}
function layout(g, s) {
  const { l, y, w, h, ground, table, rock } = layers(g);
  const detail = ["cracks", "pores"].includes(s.action);
  if (detail) {
    const d = Math.min(w * 0.57, h * 0.598);
    g.add("detail", s.action, g.w * 0.639, y + h * 0.578, d);
  }
  g.add(
    "soil@1",
    "soil",
    l + w * (detail ? 0.167 : 0.5),
    y + h * 0.634,
    w * (detail ? 0.277 : 0.94),
    h * 0.63,
  );
  tag(g, s, labels, s.action, g.w / 2, y + h * 0.072);
  return g;
}
function gravel(c, w, y, h, step) {
  for (let i = 0; i < Math.round((h / step) * 1.82); i++)
    for (let j = -1; j <= Math.ceil(w / step); j++) {
      const x = (j + (i % 2) * 0.5) * step,
        dy = y + (i + 0.5) * step * 0.55;
      oval(
        c,
        x,
        dy,
        step * (0.37 + 0.065 * Math.sin(i + j)),
        step * (0.211 + 0.031 * Math.cos(i * j)),
        [p.sand, p.honey, p.metal, p.soil][(j + 5 * i + 4) % 4],
        p.wood,
        2,
        0.16 * Math.sin(i + j),
      );
    }
}
function fractures(c, w, y, h, d) {
  box(c, 0, y, w, h, p.gray);
  for (let i = 0; i < w / d; i++) {
    const path = Array.from({ length: 10 }, (_, j) => [
      (i + 0.5 + 0.173 * Math.cos(j * 2 + i)) * d,
      y + j * 0.124 * h,
    ]);
    for (const line of [
      path,
      [path[2], [i * d, y + h * 0.38], [(i - 0.19) * d, y + h * 0.64]],
    ]) {
      pathStroke(c, line, p.abyss, 6);
      pathStroke(c, line, p.shallows, 3.5);
    }
  }
}
function magnify(c, s, time) {
  oval(c, 0, 0, 99, 99, p.shallows, p.ink, 4);
  c.save();
  c.clip();
  c.translate(-100, -100);
  if (s.action === "pores") gravel(c, 200, -8, 230, 76);
  else {
    fractures(c, 200, -16, 245, 101);
    for (let i of [0, 1]) {
      const f = (Math.sin(time * 1.6 + i * 2) + 1) * 0.5;
      const pos = point(
        Array.from({ length: 10 }, (_, j) => [
          (i + 0.5 + 0.173 * Math.cos(j * 2 + i)) * 101,
          -16 + j * 0.124 * 245,
        ]),
        0.17 + 0.1 * f,
      );
      oval(c, pos.x, pos.y, 2, 2, p.foam);
    }
  }
  c.restore();
  oval(c, 0, 0, 96, 96, null, p.foam, 3);
}
async function prepare(s, g) {
  const wet = ["rain", "infiltrate", "recharge"].includes(s.action);
  const { ground, table, rock, step } = layers(g);
  const bg = backdrop(g, ground, wet),
    b = bg.getContext("2d");
  const paths = routes(g);
  box(b, 0, table, g.w, rock - table, p.shallows);
  gravel(b, g.w, table, rock - table, step);
  fractures(b, g.w, rock, g.h - rock, step * 1.67);
  const lens = g.nodes.find((n) => n.id === "detail");
  return (c, t, time) => {
    c.drawImage(bg, 0, 0);
    sky(c, g, ground, time, wet);
    if (s.action === "zone" || s.action === "pores") {
      c.save();
      c.globalAlpha = 0.65 + 0.3 * Math.sin(time * 3);
      c.setLineDash([19, 11]);
      shape(c, `M0 ${table}H${g.w}`, null, p.foam, 4);
      c.restore();
    }
    if (["zone", "flow", "pores"].includes(s.action)) {
      // Trace water paths between grains below the water table.
      const path = Array.from({ length: 30 }, (_, i) => [
        g.w * (0.07 + (0.86 * i) / 29),
        table + (rock - table) * (0.45 + 0.12 * Math.sin(i * 1.7)),
      ]);
      pathStroke(c, path, p.deep, 8, ease(t * 2));
      for (let i = 0; i < 5; i++) {
        const u = (time * 0.17 + i / 5) % 1;
        if (u > ease(t * 2)) continue;
        const q = point(path, u);
        at(
          c,
          q.x,
          q.y,
          1,
          () => shape(c, "M-14 -8L9 0L-14 8L-9 0Z", p.foam, p.abyss, 2),
          q.angle,
        );
      }
    }
    if (s.action === "zone") {
      const x = g.w * 0.31;
      const pointer = `M${x} ${ground - 12}V${table + 30}m-18 -20l18 20l18 -20`;
      shape(c, pointer, null, p.ink, 6);
      shape(c, pointer, null, p.foam, 3);
    }
    if (wet && s.action !== "rain")
      for (const [j, path] of paths.entries()) {
        const end = s.from + (s.to - s.from) * ease(t * 1.58);
        pathStroke(c, path, p.abyss, 6, end);
        pathStroke(c, path, p.shallows, 4, end);
        for (let i = 0; i < 3; i++) {
          const u = (time * 0.37 + i / 3 + j * 0.09) % 1;
          if (u > end) continue;
          const q = point(path, u);
          at(
            c,
            q.x,
            q.y,
            1,
            () => shape(c, "M-12 -9L8 0L-12 9L-7 0Z", p.foam, p.abyss, 2),
            q.angle,
          );
        }
      }
    if (lens) {
      const d = step * 1.67,
        i = Math.floor((g.w * 0.232) / d);
      const x =
        s.action === "cracks"
          ? (i + 0.5 + 0.173 * Math.cos(2 + i)) * d
          : g.w * 0.242;
      const y =
        s.action === "cracks" ? rock + (g.h - rock) * 0.124 : table + step;
      pathStroke(
        c,
        [
          [x, y],
          [lens.local.x, lens.local.y],
        ],
        p.ink,
        3,
      );
      oval(c, x, y, step * 0.42, step * 0.42, null, p.foam, 4);
    }
    g.draw(c, t, (ctx, n) => {
      if (n.id !== "detail") return;
      at(ctx, 0, 0, n.rect[2] / 200, () => magnify(ctx, s, time));
    });
  };
}
export const aquifer = {
  kind: "aquifer",
  version: 2,
  read,
  layout,
  prepare,
  schema: z.object({ action: z.enum(Object.keys(labels)) }),
  subject: (s) =>
    ["pores", "cracks"].includes(s.action) ? "detail" : "soil@1",
};
