import { z } from "zod";
import { p, at, box, shape, oval } from "./style.js";
import { painter } from "./catalog.js";
import { createCanvas } from "@napi-rs/canvas";
import { ease } from "./layout.js";
const { sin, cos, PI } = Math;
const schema = z.object({
  action: z.enum([
    "march",
    "leave",
    "return",
    "carry",
    "rest",
    "macro",
    "trail",
  ]),
  returning: z.boolean(),
  treeBase: z.boolean().optional(),
  carrying: z.boolean(),
  from: z.number().min(-1).max(1),
  to: z.number().min(-1).max(1),
});
function read(t, prev) {
  if (
    /(?:không có|không phải) (?:đàn |con )?kiến|kiến (?:thức|trúc)|không thấy kiến|no ants|termite/.test(
      t,
    )
  )
    return;
  const explicit =
    /(?:con |đàn |tổ |lũ |chú )kiến(?!\p{L})|(?<!\p{L})kiến (?:thợ|bò|đi|nối|tìm|theo|mang|rời|trở|di chuyển)|\bants?\b/iu.test(
      t,
    );
  if (
    !explicit &&
    !(
      prev &&
      /nối tiếp|chúng|con đi|mẩu|đường đi|cửa tổ|về tổ|hòn sỏi|đàn|chiếc râu|dấu mùi|đường cũ|hàng|trail|they|nest/.test(
        t,
      )
    )
  )
    return;
  const returning =
    /trở về|quay về|về tổ|vào tổ|go back|return/.test(t) ||
    !!(prev?.returning && !/rời|ra khỏi|leave/.test(t));
  const carrying =
    returning && (/mang|tha|carry|carries/.test(t) || !!prev?.carrying);
  const action =
    /sáu chân|chiếc râu|râu kiến|cận cảnh|nhìn gần|six legs|antenna/.test(t)
      ? "macro"
      : /đứng yên|ngừng|dừng|không (?:đi|bò)|stop/.test(t)
        ? "rest"
        : returning
          ? carrying
            ? "carry"
            : "return"
          : /rời|ra khỏi|leave/.test(t)
            ? "leave"
            : /đường|vệt|dấu|trail/.test(t)
              ? "trail"
              : "march";
  const from =
    prev?.to ?? (returning ? 0.96 : action === "leave" ? 0.16 : 0.54);
  const to = ["rest", "macro"].includes(action)
    ? from
    : returning
      ? Math.max(-0.7, from - 0.43)
      : Math.min(0.957, from + 0.27);
  const treeBase =
    (prev?.treeBase || /gốc cây|tree trunk|base of a tree/.test(t)) &&
    !/không có (?:gốc )?cây|without a tree/.test(t);
  return {
    from,
    to,
    action,
    returning,
    carrying,
    ...(treeBase ? { treeBase } : {}),
  };
}
export function route(g, t) {
  const {
    w,
    v,
    safe: [x, y, sw, sh],
  } = g;
  const wave = sin(t * PI * 2) * 0.115;
  const cross = cos(t * PI * 2) * 0.115 * PI * 2;
  return v
    ? {
        x: w * (0.5 + wave),
        y: y + sh * (0.856 - 0.68 * t),
        r: Math.atan2(-sh * 0.68, w * cross),
      }
    : {
        x: x + sw * (0.096 + 0.808 * t),
        y: y + sh * (0.516 + wave * 1.29),
        r: Math.atan2(sh * cross * 1.29, sw * 0.808),
      };
}
const subjects = ["ant@1", "ant@2", "ant@3", "ant@4", "ant@5"];
const size = (g) => Math.min(158, g.v ? g.safe[3] * 0.111 : g.safe[2] * 0.099);
function positions(spec, g, t) {
  if (spec.action === "macro") return {};
  const map = {};
  const head = spec.from + (spec.to - spec.from) * (0.7 * t + 0.3 * ease(t));
  for (let [i, id] of subjects.entries()) {
    const spacing = 0.16 * i;
    const distance = head + (spec.returning ? spacing : -spacing);
    const turn = spec.returning ? ease((1.03 - distance) / 0.1) : 0;
    const u = distance > 1 ? 2 - distance : distance;
    const lane = 45 * (turn * 2 - 1) * ease((1 - u) * 8) * ease(u * 7);
    const a = route(g, Math.min(1, Math.max(0, u)));
    map[id] = {
      x: a.x - sin(a.r) * lane,
      y: a.y + cos(a.r) * lane,
      r: a.r + turn * PI,
      k: u <= 0 ? 0.001 : 0.35 + 0.65 * ease(u * 23),
    };
  }
  return map;
}
function layout(g, s) {
  const {
    w,
    v,
    safe: [x, y, sw, sh],
  } = g;
  const en = s.locale === "en";
  if (s.action === "macro") {
    const d = Math.min(sw * 0.83, sh * 0.91);
    g.add("ant@1", "ant", w / 2, y + sh * 0.52, d * 0.86, d * 0.53);
    g.label("legs", en ? "Six legs" : "Sáu chân", w / 2, y + sh * 0.129, sw);
    g.label(
      "antennae",
      en ? "Antennae" : "Đôi râu",
      w * 0.72,
      y + sh * 0.9,
      sw * 0.58,
    );
  } else {
    const pos = positions(s, g, 0);
    for (const id of subjects) {
      const a = pos[id];
      g.add(id, "ant", a.x, a.y, size(g) * 0.85, size(g) * 0.55, {
        r: a.r,
        k: a.k,
      });
    }

    g.label(
      "nest",
      en ? "Nest" : "Tổ kiến",
      v ? w * 0.23 : w * 0.156,
      y + sh * (v ? 0.885 : 0.914),
      sw * 0.34,
    );
    g.label(
      "food",
      en ? "Food" : "Thức ăn",
      v ? w * 0.735 : w * 0.837,
      y + sh * (v ? 0.132 : 0.095),
      sw * 0.38,
    );
  }
  return g;
}
function landscape(g) {
  const c = createCanvas(g.w, g.h),
    ctx = c.getContext("2d"),
    { w, h } = g;
  box(ctx, 0, 0, w, h, "#EFD9A9");
  for (let i = 1; i <= 168; i++)
    oval(
      ctx,
      (i * 421.5) % w,
      (i * i * 38.3) % h,
      3 + (i % 11),
      2 + (i % 5),
      i % 4 ? p.honey + "39" : p.wood + "3b",
    );
  for (const [x, y, rot] of [
    [0, 0, 0.5],
    [w, h, -2.63],
    [w, 0, 2.51],
    [0, h, -0.5],
  ])
    at(
      ctx,
      x,
      y,
      1,
      () => {
        for (let i = -2; i < 3; i++)
          at(
            ctx,
            0,
            0,
            1,
            () => {
              shape(
                ctx,
                "M0 0Q48 -92 212 -26Q110 50 0 0",
                i % 2 ? p.green : p.meadow,
                p.reed,
                4,
              );
              shape(ctx, "M0 0Q70 -23 182 -24", null, p.reed, 3);
            },
            i * 0.47,
          );
      },
      rot,
    );
  return c;
}
async function prepare(s, g) {
  const paint = await painter("ant"),
    bg = landscape(g),
    ctx = bg.getContext("2d");
  const zoom = s.action === "macro";
  if (!zoom) {
    const a = route(g, 0),
      b = route(g, 1);
    // Root flare enters from the edge nearest the nest, outside the ant path.
    if (s.treeBase)
      at(
        ctx,
        a.x,
        a.y,
        1,
        () => {
          shape(
            ctx,
            "M-390 -162 Q-267 -92 -169 -135 Q-130 -157 -42 -155 Q-122 -129 -137 -93 Q-161 -63 -115 -35 Q-160 -31 -150 13 Q-135 52 -173 110 L-179 209 Q-214 159 -209 108 Q-218 71 -276 51 L-390 84Z",
            p.wood,
            p.brown,
            6,
          );
          for (let i = -1; i <= 1; i++)
            at(
              ctx,
              -172,
              -23 + i * 34,
              1,
              () =>
                shape(
                  ctx,
                  "M-171 -13Q-69 -25 -15 -3L1 18Q-32 1 -130 9",
                  p.brown,
                  null,
                ),
              i * -0.24,
            );
        },
        g.v ? -Math.PI / 2 : 0,
      );
    const rock = route(g, 0.32);
    oval(
      ctx,
      rock.x + (g.v ? 132 : 0),
      rock.y - (g.v ? 0 : 160),
      94,
      55,
      p.soil + "88",
    );
    oval(
      ctx,
      rock.x + (g.v ? 132 : 0),
      rock.y - (g.v ? 13 : 173),
      86,
      53,
      p.gray,
      p.ink,
      4,
      -0.2,
    );
    oval(
      ctx,
      rock.x + (g.v ? 112 : -18),
      rock.y - (g.v ? 36 : 189),
      39,
      13,
      p.metal,
      null,
      2,
      -0.26,
    );
    for (let i = 0; i <= 80; i++) {
      const { x, y } = route(g, i / 80);
      oval(ctx, x, y, 6, 6, p.wood + "ac");
    }
    oval(ctx, a.x, a.y, 96, 82, p.soil, p.wood, 4);
    oval(ctx, a.x, a.y, 73, 58, p.ink);
    for (let i = 0; i < 7; i++) {
      const x = b.x + cos(8 * i) * 34,
        y = b.y + sin(8 * i) * 28;
      oval(ctx, x, y, 22, 16, p.honey, p.brown, 3);
      oval(ctx, x - 3, y - 4, 9, 6, p.sand);
    }
  }
  return (c, t, time) => {
    c.drawImage(bg, 0, 0);
    const poses = positions(s, g, t);
    g.draw(
      c,
      t,
      (ctx, n) => {
        const i = subjects.indexOf(n.id);
        if (n.screen.k < 0.05) return;
        const width = n.rect[2] / (zoom ? 0.86 : 0.85);
        const phase = s.action === "rest" ? i : time + i * 1.53;
        paint(ctx, 0, 0, width, phase);
        if (s.carrying && !i && !zoom)
          oval(
            ctx,
            width * 0.35,
            0,
            width * 0.13,
            width * 0.099,
            p.sun,
            p.wood,
            3,
          );
        if (zoom) {
          shape(
            ctx,
            `M${width * 0.286} ${width * 0.155}L${g.w * 0.22} ${g.safe[3] * 0.303}`,
            null,
            p.ink,
            3,
          );
          oval(
            ctx,
            width * 0.298,
            width * 0.157,
            width * 0.064,
            width * 0.061,
            null,
            p.coral,
            5,
          );
        }
      },
      poses,
    );
  };
}
export const colony = {
  kind: "colony",
  version: 2,
  schema,
  subject: () => "ant@1",
  active: (n) => n.asset === "ant",
  read,
  layout,
  prepare,
  poses: positions,
};
