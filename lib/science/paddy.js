import { prepareRig, drawRig, Textures } from "../v2/rig.js";
import { z } from "zod";
import { p, oval, shape, at, box } from "./style.js";
import { sky, backdrop, tag, pathStroke } from "./ground.js";
import { painter } from "./catalog.js";
import { fishPose, fishBody } from "./gills.js";
import { ease } from "./layout.js";
const rice = "plants/rice_clump",
  fish = "animals/fish_carp";
const labels = {
  rice: ["Ruộng lúa", "Rice paddy"],
  ditch: ["Mương sâu", "Deep trench"],
  section: ["Mặt cắt ruộng", "Cross section"],
  swim: ["Cá trong mương", "Fish in the trench"],
  drain: ["Nước rút bớt", "Water recedes"],
  coexist: ["Lúa và cá", "Rice and fish"],
};
function read(t, prev) {
  if (
    !/ruộng lúa|lúa.*nuôi cá|rice paddy|rice field|rice.fish farming/.test(t) &&
    !(
      prev &&
      /ruộng|lúa|mương|nước.*rút|cá bơi|rice|trench|fish|water level/.test(t)
    )
  )
    return;
  if (/khô cạn|cạn sạch|gặt|hạt lúa|hạn hán|harvest/.test(t)) return;
  const hasFish =
    !/không (?:có |nuôi )?cá|no fish|without fish/.test(t) &&
    (/cá(?!\p{L})|fish/u.test(t) || !!prev?.hasFish);
  const action =
    /rút|hạ thấp|recedes|drops/.test(t) && !/không rút|does not drop/.test(t)
      ? "drain"
      : /mặt cắt|rễ lúa|cross.section/.test(t)
        ? "section"
        : hasFish && /nuôi|coexist|together/.test(t)
          ? "coexist"
          : hasFish && /bơi|swim/.test(t)
            ? "swim"
            : /mương|trench/.test(t)
              ? "ditch"
              : "rice";
  const from = prev?.to ?? 0;
  const start = prev?.hasFish ? prev.end : 0;
  const farmer =
    action === "coexist" &&
    /người dân|nông dân|farmers?/.test(t) &&
    !/không (?:có |còn )?(?:người|nông dân)|without farmers?|no farmers?/.test(
      t,
    );
  return {
    action,
    ...(farmer ? { farmer: true } : {}),
    hasFish,
    from,
    to: action === "drain" ? 1 : from,
    start,
    end: hasFish ? Math.min(1, start + (action === "swim" ? 0.51 : 0.16)) : 0,
  };
}
export function field(s, g, t) {
  const [l, y, w, h] = g.safe;
  const zoom = s.action === "swim",
    bed = y + h * (zoom ? 0.454 : 0.556);
  const surface =
    bed -
    Math.min(h, g.v ? w * (zoom ? 0.42 : 0.68) : h) *
      ((zoom ? 0.2 : 0.142) - 0.103 * (s.from + (s.to - s.from) * ease(t)));
  const edge = l + w * (zoom ? 0.192 : 0.487),
    left = edge + 0.103 * w,
    right = l + w,
    depth = y + h * 0.936;
  const count = zoom ? 1 : g.v ? 2 : 3,
    spacing = (edge - l) / count;
  const d = Math.min((right - left) * 0.58, (depth - bed) * 1.29);
  return {
    l,
    y,
    w,
    h,
    edge,
    bed,
    depth,
    left,
    right,
    surface,
    count,
    spacing,
    d,
  };
}
const fid = fish + "@1";
function poses(s, g, t) {
  const { left, right, bed, depth, d } = field(s, g, t);
  const u = s.start + (s.end - s.start) * ease(t);
  return s.hasFish
    ? {
        [fid]: {
          x: left + d / 2 + (right - left - d) * u,
          y: bed + (depth - bed) * (0.48 + 0.06 * Math.sin(6 * u)),
        },
      }
    : {};
}
function layout(g, s) {
  const { l, y, w, h, bed, count, spacing, d, depth, left, right, surface } =
    field(s, g, 1);
  g.mask.water = [left, surface, right - left, depth - surface];
  if (s.hasFish) {
    const pos = poses(s, g, 0.5)[fid];
    g.add(fid, fish, pos.x, pos.y, d, d * 0.63, { mask: "water" });
  }
  for (let i = 0; i < count; i++) {
    const width = Math.min(
      spacing * 1.11,
      h * (s.action === "swim" ? 0.335 : 0.441),
    );
    g.add(
      rice + "@" + (i + 1),
      rice,
      l + spacing * (i + 0.5),
      bed - (width * 64.5) / 160,
      width * 0.77,
      width * 0.92,
    );
  }
  if (s.farmer) {
    const height = Math.min(h * 0.222, w * 0.231);
    g.add(
      "farmer@1",
      "character/farmer",
      l + w * 0.702,
      surface - height / 2,
      height * 0.7,
      height,
    );
  }
  tag(g, s, labels, s.action, g.w / 2, y + h * 0.067);
  return g;
}
async function prepare(s, g) {
  const shoot = await painter(rice);
  const textures = s.farmer ? new Textures() : null;
  const farmer = s.farmer
    ? await prepareRig(textures, "character/farmer", "right", false, 1.5)
    : null;
  const { bed, depth, left, edge } = field(s, g, 0);
  const bg = backdrop(g, bed),
    b = bg.getContext("2d");
  const paint = {
    species: fish,
    action: "swim",
    direction: 1,
    from: s.start,
    to: s.end,
  };
  // The field bed falls away into a trench at the right.
  box(b, edge, bed - 10, g.w - edge, depth - bed + 12, p.soil);
  return (c, t, time) => {
    const { surface } = field(s, g, t);
    c.drawImage(bg, 0, 0);
    sky(c, g, bed, time);
    const grad = c.createLinearGradient(0, surface, 0, depth);
    grad.addColorStop(0, p.shallows);
    grad.addColorStop(1, p.deep);
    shape(
      c,
      `M0 ${surface}H${g.w}V${depth}H${left}L${edge} ${bed}H0Z`,
      grad,
      null,
    );
    pathStroke(
      c,
      [
        [0, bed],
        [edge, bed],
        [left, depth],
        [g.w, depth],
      ],
      p.wood,
      5,
    );
    for (let j = 0; j < 12; j++)
      oval(
        c,
        left + ((g.w - left) * (j + 0.55)) / 12,
        depth - 4,
        8 + (j % 4) * 4,
        4 + (j % 5),
        p.sand,
        p.wood,
        2,
      );
    if (s.action === "ditch" && !s.hasFish) {
      const x = (left + g.w) * 0.5,
        y = surface + 18,
        b = depth - 24;
      shape(
        c,
        `M${x} ${y}V${b}m-14 -19l14 19l14 -19 M${x - 14} ${y + 19}l14 -19l14 19`,
        null,
        p.foam,
        4,
      );
    }
    g.draw(
      c,
      t,
      (ctx, n) => {
        if (n.asset === "character/farmer") {
          const h = n.rect[3];
          // Far bank sits behind the cross section, with the feet on solid ground.
          oval(ctx, 0, h * 0.49, h * 0.64, h * 0.055, p.reed);
          drawRig(
            ctx,
            textures,
            farmer,
            { x: 0, y: h * 0.46, dir: -1, scale: h / 190 },
            {
              angles: {
                head: 7 + 2 * Math.sin(time * 2),
                forearm_r: -20 - 8 * Math.sin(time * 2),
              },
            },
          );
          return;
        }
        if (n.asset === fish) {
          const q = fishPose(paint, t, time);
          at(ctx, 0, 0, n.rect[2] / 172, () => {
            ctx.translate(-84, -53);
            fishBody(ctx, paint, q, t, time);
          });
          return;
        }
        const width = n.rect[2] / 0.77,
          base = bed - n.local.y;
        for (let j = -3; j <= 3; j++)
          pathStroke(
            ctx,
            [
              [0, base],
              [j * width * 0.027, base + width * 0.08],
              [
                j * width * 0.05,
                base + width * (0.17 + 0.047 * Math.cos(j * 4)),
              ],
            ],
            p.cream,
            2.5,
          );
        at(
          ctx,
          0,
          base,
          1,
          () => shoot(ctx, 0, -base, width, time),
          0.025 * Math.sin(time * 2 + n.local.x),
        );
        box(
          ctx,
          -width * 0.37,
          surface - n.local.y,
          width * 0.74,
          bed - surface,
          p.shallows + "52",
        );
      },
      poses(s, g, t),
    );
    for (let j = 0; j < 18; j++) {
      const x = ((j * g.w) / 17 + time * 16) % g.w;
      shape(
        c,
        `M${x} ${surface + 2 + 3 * Math.sin(j + time * 3)}q21 4 47 0`,
        null,
        p.foam,
        3,
      );
    }
  };
}
export const paddy = {
  kind: "paddy",
  version: 1,
  read,
  layout,
  prepare,
  poses,
  schema: z.object({
    action: z.enum(Object.keys(labels)),
    hasFish: z.boolean(),
    farmer: z.boolean().optional(),
    start: z.number().min(0).max(1),
    end: z.number().min(0).max(1),
  }),
  subject: (s) => (s.hasFish ? fid : rice + "@1"),
  assets: (s) => (s.hasFish ? [rice, fish] : [rice]),
  active: () => true,
};
