import { z } from "zod";
import { p, oval, shape, at, box } from "./style.js";
import { backdrop, sky, pathStroke, flow, tag } from "./ground.js";
import { ease } from "./layout.js";
const { sin } = Math;
const keys = {
  plant: ["Cây non", "Young plant"],
  roots: ["Bộ rễ", "Root system"],
  uptake: ["Rễ hút nước", "Water uptake"],
  xylem: ["Mạch gỗ", "Xylem"],
  transport: ["Nước đi lên", "Water moves up"],
  vapor: ["Thoát hơi nước", "Transpiration"],
  seed: ["Hạt hút nước", "Seed absorbs water"],
  radicle: ["Rễ đầu tiên", "First root"],
  branch: ["Rễ phân nhánh", "Branching roots"],
  shoot: ["Chồi non", "Shoot"],
  unfold: ["Lá mở ra", "Leaves open"],
  fast: ["Tua nhanh", "Time-lapse"],
};
const stages = ["seed", "radicle", "branch", "shoot", "unfold"];
const schema = z.object({
  action: z.enum(Object.keys(keys)),
  growth: z.boolean(),
  transpiration: z.boolean().optional(),
  from: z.number().min(0).max(5),
  to: z.number().min(0).max(5),
});
function read(t, prev, _meaning, continuous) {
  if (
    /không (?:có |thể )?nảy mầm|trang (?:giấy|sách)|tranh vẽ|rễ lúa|không có cây/.test(
      t,
    )
  )
    return;
  const seed = /nảy mầm|vỏ hạt|hạt giống|germinat|seed coat/.test(t);
  if (
    !continuous &&
    !seed &&
    !/cây nhỏ.*đất|cây hút nước|mạch gỗ|rễ cây.*hấp thụ|rễ.*hút nước|thoát hơi nước|roots? (?:take up|absorb)|xylem|transpiration/.test(
      t,
    ) &&
    !(
      prev &&
      /rễ|mạch|thân cây|lá|chồi|hạt|gốc cây|root|leaf|leaves|stem|shoot|seed|cây trưởng thành/.test(
        t,
      )
    )
  )
    return;
  const mature =
    /cây nhỏ.*đất|cây (?:đã lớn|trưởng thành)|mạch gỗ|thoát hơi nước|rễ.*(?:hút nước|hấp thụ)|xylem|transpiration|mature plant/.test(
      t,
    );
  if (
    (continuous && !prev) ||
    seed ||
    (prev?.growth && !mature && prev.to < 5)
  ) {
    const from = prev?.growth ? prev.to : 0;
    const i = /lá.*mở|leaves open/.test(t)
      ? 5
      : /chồi|shoot/.test(t)
        ? 4
        : /phân nhánh|branch/.test(t)
          ? 3
          : /rễ|first root/.test(t)
            ? 2
            : 1;
    return {
      action: stages[(continuous ? Math.max(from, i) : i) - 1],
      from,
      to: Math.max(from, i),
      growth: true,
    };
  }
  const action =
    /hơi nước|transpir|water vapou?r/.test(t) && !/kéo nước/.test(t)
      ? "vapor"
      : /lên cao|lên phía|tới.*lá|lên lá|moves? up|travels? up|to the leaves/.test(
            t,
          )
        ? "transport"
        : /mạch|thân cây|xylem/.test(t)
          ? "xylem"
          : /hấp thụ|hút nước|absorb/.test(t)
            ? "uptake"
            : /rễ|roots/.test(t)
              ? "roots"
              : "plant";
  const transpiration =
    action === "transport" &&
    /thoát hơi nước|transpiration/.test(t) &&
    !/không (?:có |còn )?thoát|without transpiration/.test(t);
  return {
    action,
    growth: false,
    from: 5,
    to: 5,
    ...(transpiration ? { transpiration } : {}),
  };
}
function geom(g, s) {
  const [l, y, w, h] = g.safe;
  const detail = s.growth && s.to <= 3;
  const ground = y + h * (detail ? 0.34 : 0.628),
    d = detail
      ? Math.min(w * (s.to < 3 ? 2.1 : 1.34), h * (s.to < 3 ? 2.26 : 1.88))
      : Math.min(w * 1.16, h * 1.09);
  return { ground, d, x: g.w / 2, y, span: h };
}
function layout(g, s) {
  const { ground, d, x, y, span } = geom(g, s);
  const detail = s.growth && s.to <= 3;
  const center = detail ? 0.127 : -0.05;
  g.add(
    "plant@1",
    s.growth ? "seed" : "plant",
    x,
    ground + d * center,
    d * (detail && s.to < 3 ? 0.29 : 0.678),
    d * (detail ? 0.32 : 0.72),
  );
  if (s.action === "xylem") {
    const diam = g.v ? span * 0.19 : span * 0.46;
    g.add(
      "xylem",
      "xylem",
      g.v ? g.w * 0.75 : g.w * 0.778,
      y + span * (g.v ? 0.237 : 0.439),
      diam,
    );
  }
  tag(g, s, keys, s.action, x, y + span * 0.065);
  if (s.growth)
    tag(
      g,
      s,
      keys,
      "fast",
      g.v ? x : g.w * 0.155,
      g.v ? y + span * 0.92 : y + span * 0.79,
    );
  return g;
}
export function growing(s, t) {
  const stage = s.from + (s.to - s.from) * ease(t);
  return {
    soak: ease(stage),
    root: ease(stage - 1),
    branches: ease(stage - 2),
    shoot: ease(stage - 3),
    leaves: ease(stage - 4),
  };
}
function leaf(c, x, y, side, k, angle) {
  if (k <= 0) return;
  at(
    c,
    x,
    y,
    k,
    () => {
      shape(c, "M0 0Q1 -61 124 -44Q91 23 0 0Z", p.green, p.reed, 3);
      shape(
        c,
        "M0 0Q42 -15 113 -40M30 -11l9 -17M47 -17l25 8M63 -24l13 -14M77 -28l13 4",
        null,
        p.reed,
        2.5,
      );
    },
    side * angle,
    side,
  );
}
function plant(c, s, t, time) {
  const state = growing(s, t),
    { soak, root, branches, shoot, leaves } = state;
  const flowIn = ["uptake", "xylem", "transport"].includes(s.action);
  const start = s.growth ? 29 : 0;
  c.save();
  c.globalAlpha *=
    s.action === "plant" ? 0 : s.action === "roots" ? ease(t * 1.5) : 1;
  for (let dir of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const pos = dir * (66 + i * 65),
        end = 130 - i * 28 + start;
      const path = [
        [0, start],
        [dir * 21, start + 34],
        [pos * 0.61, end * 0.74],
        [pos, end],
      ];
      pathStroke(c, path, p.wood, 12, branches);
      pathStroke(c, path, p.cream, 7, branches);
      for (let k = 0; k < 4; k++) {
        const u = 0.65 + 0.112 * k;
        const x = pos * u,
          y = end * (0.74 + (0.26 * (u - 0.61)) / 0.39);
        pathStroke(
          c,
          [
            [x, y],
            [x + dir * 16, y + 17],
            [x + dir * 22, y + 34],
          ],
          p.cream,
          3,
          ease((branches - u + 0.12) / 0.2),
        );
      }
      if (flowIn && i === 1) {
        for (let j = 0; j < 6; j++)
          oval(
            c,
            pos + dir * (14 + 6 * j),
            end + 12 * sin(j * 4) + 6 * j,
            5,
            7,
            p.shallows,
            p.abyss,
            1.6,
          );
        flow(c, path, time, true, 0.82);
      }
    }
  pathStroke(
    c,
    [
      [0, start],
      [4, start + 37],
      [-7, 119],
      [3, 156],
    ],
    p.cream,
    8,
    root,
  );
  c.restore();
  if (s.growth && shoot < 1) {
    c.save();
    c.globalAlpha *= 1 - ease((shoot - 0.76) / 0.24);
    const k = 0.81 + soak * 0.19;
    at(
      c,
      0,
      start,
      k,
      () => {
        for (let side of [-1, 1])
          at(
            c,
            side * root * 13,
            0,
            1,
            () => shape(c, "M0 -20Q42 -28 34 5Q25 29 0 18Z", p.sand, p.wood, 3),
            side * 0.27,
            side,
          );
      },
      0.14,
    );
    if (soak < 0.98)
      for (let i = 0; i < 5; i++)
        oval(
          c,
          (i % 2 ? 1 : -1) * (39 + (1 - soak) * 37),
          i * 17 - 28,
          4,
          6,
          p.shallows,
          p.deep,
          1.6,
        );
    c.restore();
  }
  if (shoot <= 0) return;
  const top = start - (start + 201) * shoot;
  shape(
    c,
    `M-12 ${start}V${top}Q0 ${top - 13} 12 ${top}V${start}`,
    p.green,
    p.reed,
    3,
  );
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    const y = top + (i ? 54 : 24) * leaves;
    const angle = -0.73 * (1 - leaves) + 0.035 * sin(time * 2 + i);
    leaf(c, side * 6, y, side, shoot * (0.18 + 0.82 * leaves), angle);
    if (!s.growth) leaf(c, side * 5, y + 68, side, 0.73 * leaves, angle + 0.23);
    if (["transport", "xylem"].includes(s.action) && leaves === 1) {
      const path = [
        [0, y],
        [side * 12, y],
        [side * 48, y - 13],
        [side * 99, y - 32],
      ];
      if (s.action === "transport") flow(c, path, time, false, 0.69);
    }
    if (s.action === "vapor" || s.transpiration) {
      for (let j = 0; j < 4; j++) {
        const u = (time * 0.48 + j / 4) % 1;
        const px = side * (29 + j * 25) + sin(time * 4 + j) * 7,
          py = y - 32 - 62 * u;
        c.save();
        c.globalAlpha = 1 - u;
        shape(c, `M${px} ${py}q8 -6 0 -13t0 -14`, null, p.abyss, 3);
        c.restore();
      }
    }
  }
  if (s.action === "xylem" || s.action === "transport") flow(c, stemPath, time);
}
export const stemPath = [
  [0, 0],
  [0, -76],
  [0, -136],
  [0, -182],
];
function xylem(c, time) {
  oval(c, 0, 0, 99, 99, p.green, p.ink, 3);
  c.save();
  c.clip();
  for (let i = -2; i <= 2; i++) {
    const x = i * 43;
    box(c, x - 17, -110, 34, 220, p.cream, 6);
    box(c, x - 11, -110, 22, 220, p.shallows, 5);
    for (let j = -1; j <= 1; j++)
      shape(c, `M${x - 18} ${j * 62 + i * 13}q18 10 36 0`, null, p.honey, 3);
    if (Math.abs(i) < 2)
      flow(
        c,
        [
          [x, 85],
          [x, -85],
        ],
        time + 0.19 * i + 1,
      );
  }
  c.restore();
  oval(c, 0, 0, 96, 96, null, p.foam, 3);
}
async function prepare(s, g) {
  const { ground, d } = geom(g, s);
  const bg = backdrop(g, ground);
  return (c, t, time) => {
    c.drawImage(bg, 0, 0);
    sky(c, g, ground, time);
    const lens = g.nodes.find((n) => n.id === "xylem");
    if (lens)
      pathStroke(
        c,
        [
          [g.w / 2, ground - d * 0.08],
          [lens.local.x, lens.local.y],
        ],
        p.ink,
        2,
      );
    g.draw(c, t, (ctx, n) =>
      n.id === "xylem"
        ? at(ctx, 0, 0, n.rect[2] / 200, () => xylem(ctx, time))
        : at(ctx, 0, ground - n.local.y, d / 686, () => plant(ctx, s, t, time)),
    );
  };
}
export const growth = {
  kind: "growth",
  version: 3,
  schema,
  subject: () => "plant@1",
  read,
  layout,
  prepare,
};
