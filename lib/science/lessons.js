import {
  detailKinds,
  detailFor,
  arrangeDetail,
  drawDetail,
} from "./plumage.js";
import {
  nextDiagram,
  progression,
  posesFor,
  light,
  shadow,
  mechanismPose,
} from "./mechanics.js";
import { linkStudies } from "./studies.js";
import {
  storyContext,
  directChapter,
  family,
  prepareChapter,
  poseAt,
} from "./chapters.js";
import { movement, drawDuck, sinking } from "./duck.js";
import { Graph, ease } from "./layout.js";
import { p, box, oval, shape, at, profile } from "./style.js";
import { createCanvas } from "@napi-rs/canvas";
import { painter } from "./catalog.js";
import { lake, ripples, shoreIds } from "./pond.js";

export function conceptFor(s, prior) {
  const t = s.text.toLowerCase();
  if (s.people.length) return;
  const detail = detailFor(s, prior);
  if (detail) return detail;
  const diagram = nextDiagram(t, prior);
  if (diagram) return diagram;
  if (
    (s.pond.duck || /vịt|duck/.test(t)) &&
    /lực đẩy|buoyancy/.test(t) &&
    !/không (?:có )?lực đẩy|lặn/.test(t)
  )
    return /cân bằng|balances?/.test(t) ? "balance" : "buoyancy";
}
export function directLessons(shots, o, concepts = []) {
  const anchor = storyContext(shots, o);
  let prior, chapter;
  for (const s of shots) {
    chapter =
      !anchor?.diagram &&
      directChapter(s, chapter, o, concepts[s.sourceIndex], anchor);
    if (chapter) {
      prior = undefined;
      continue;
    }
    const context = concepts[s.sourceIndex];
    const explicitDuck = context?.entities.find((e) => e.id === "animals/duck");
    const hasDuck =
      !explicitDuck?.absent &&
      (s.pond.duck ||
        !!explicitDuck ||
        context?.reference?.id === "animals/duck" ||
        prior === "duck");
    const waterAction =
      movement(s.text) ||
      (hasDuck &&
      /\bducks?\b.*\b(?:float\w*|swim\w*|pond|afloat)\b/i.test(s.text)
        ? "float"
        : null);
    const stone = waterAction === "sink";
    if (
      !s.people.length &&
      waterAction &&
      (hasDuck || stone) &&
      !/trên bờ/iu.test(s.text)
    ) {
      s.waterAction = waterAction;
      if (
        waterAction === "preen" &&
        context?.entities.some((e) => e.id === "oil" && !e.absent) &&
        !/không (?:bôi|phân bố)|without oil|no oil/iu.test(s.text)
      )
        s.pondCue = /tuyến.*đuôi|gland.*tail/iu.test(s.text) ? "gland" : "oil";
      if (
        waterAction === "float" &&
        context?.scope === "limited" &&
        /vịt|duck/iu.test(s.text)
      )
        s.pondCue = "species";
      s.pond.duck = hasDuck;
      s.place = "pond_cross_section";
      s.target = "pond";
      s.camera = "wide";
      s.warning = "";
      delete s.exhibit;
      s.assets = [
        ...(hasDuck ? ["animals/duck"] : []),
        ...(s.pond.fish ? ["animals/fish_carp"] : []),
      ];
      s.generated = [];
      for (const b of s.beats) {
        b.subject = stone
          ? "rock@1"
          : waterAction === "dive"
            ? "diver@1"
            : "duck@1";
        b.intent = waterAction;
      }
      prior = hasDuck ? "duck" : undefined;
      continue;
    }
    const kind = (!s.people.length && anchor?.diagram) || conceptFor(s, prior);
    if (detailKinds.has(kind)) {
      s.pond.duck = true;
      s.place = "pond_cross_section";
    }
    if (["solar", "pulley"].includes(kind))
      s.pond = { duck: false, fish: false };
    prior = s.pond.duck ? "duck" : kind;
    if (
      !kind &&
      s.target === "pond" &&
      s.pond.duck &&
      /vịt (?:đang |vẫn )?nổi/u.test(s.text.toLowerCase())
    )
      s.waterAction = "float";
    if (!kind) continue;
    delete s.exhibit;
    s.lesson = {
      version: detailKinds.has(kind) ? 4 : 1,
      kind,
      locale: o.language === "en" ? "en" : "vi",
      safeBottom: o.safeBottom || 0,
    };
    if (
      kind === "solar" &&
      /tilt of|flat surface|dips? below|above or below|độ nghiêng|mặt phẳng quỹ đạo/iu.test(
        s.text,
      )
    )
      s.lesson.inclination = true;
    s.target = "lesson";
    s.warning = "";
    s.camera = "wide";
    s.confidence = 0.86;
    s.assets = [];
    s.generated = [];
    s.comparison = null;
    s.goal = detailKinds.has(kind)
      ? kind
      : kind === "solar"
        ? "light_path"
        : kind === "pulley"
          ? "mechanism"
          : "forces";
    s.beats = s.beats.map((b) => ({
      ...b,
      subject:
        kind === "solar" ? "moon" : kind === "pulley" ? "pulley" : "duck@1",
      intent: s.goal,
      target: kind,
    }));
  }
  linkStudies(shots);
  progression(shots);
}
const wording = {
  buoyancy: ["Lực đẩy của nước", "Buoyancy"],
  weight: ["Trọng lực", "Weight"],
  balance: ["Hai lực cân bằng", "Balanced forces"],
  solar: ["Nhật thực", "Solar eclipse"],
  scale: ["Minh họa, không theo tỷ lệ", "Illustration, not to scale"],
  earth: ["Trái Đất", "Earth"],
  moon: ["Mặt Trăng", "Moon"],
  sun: ["Mặt Trời", "Sun"],
  pulley: ["Ròng rọc cố định", "Fixed pulley"],
  pull: ["Kéo xuống", "Pull down"],
  lift: ["Vật đi lên", "Load rises"],
  pivot: ["Trục cố định", "Fixed axle"],
  load: ["Kiện hàng", "Load"],
  rope: ["Dây", "Rope"],
  lower: ["Hạ xuống", "Lower"],
  release: ["Thả dây", "Let out"],
};
export function textFor(key, locale) {
  if (!Object.hasOwn(wording, key)) throw Error("Thiếu nhãn " + key);
  return wording[key][locale === "en" ? 1 : 0];
}
export function arrange(spec, w, h) {
  const { kind, locale, safeBottom } = spec;
  const g = new Graph(w, h, { safeBottom, locale, water: 0.49 });
  if (family(spec)) return family(spec).layout(g, spec);
  if (detailKinds.has(kind)) return arrangeDetail(g, spec);
  const v = g.v,
    mid = w * 0.5,
    base = g.safe[1] + g.safe[3] * 0.5;
  const tag = (key, x, y, width, opts) =>
    g.label(key, textFor(key, locale), x, y, width, opts);
  if (spec.inclination) {
    const [x, y, sw, sh] = g.safe;
    const r = Math.min(sw * 0.39, sh * 0.48);
    g.add("earth", "earth", mid, base, r * 0.46);
    g.add("moon", "moon", mid + r, base, r * 0.19);
    g.label(
      "tilt",
      locale === "en"
        ? "Tilt of the Moon’s orbit"
        : "Độ nghiêng quỹ đạo Mặt Trăng",
      mid,
      y + sh * 0.1,
      sw * 0.95,
    );
    g.label("scale", textFor("scale", locale), mid, y + sh * 0.9, sw * 0.96, {
      size: 30,
    });
    return g;
  }
  if (kind === "solar") {
    const scale = Math.min(w, h);
    const series = ["sun", "moon", "earth"];
    for (let i = 0; i < 3; i++) {
      const size = scale * [0.345, 0.138, 0.27][i];
      const x = v ? w * 0.37 : w * [0.193, 0.505, 0.814][i],
        y = v ? g.safe[1] + g.safe[3] * [0.182, 0.48, 0.765][i] : base - 52;
      g.add(
        series[i],
        i ? ("moon" === series[i] ? "moon" : "earth") : "legacy/effects/sun",
        x,
        y,
        size,
      );
    }
    for (let n of g.nodes)
      tag(
        n.id,
        v ? w * 0.756 : n.local.x,
        v ? n.local.y : base + 163,
        v ? 322 : 376,
      );
    tag("scale", mid, g.safe[1] + g.safe[3] - 41, 0.88 * w, {
      size: v ? 34 : 30,
      color: p.abyss,
    });
  } else if (kind === "pulley") {
    const d = Math.min(v ? w * 0.86 : h * 0.66, g.safe[3] * 0.69);
    const y = base + (v ? 0 : 39);
    g.add("mechanism", "pulley", mid, y, d * 0.64, d * 0.93);
    const action = spec.motion?.action || "lift";
    const moving = ["lift", "lower"].includes(action);
    const keys =
      action === "lower"
        ? ["lower", "release"]
        : moving
          ? ["lift", "pull"]
          : ["load", "rope"];
    if (moving)
      for (const [i, id] of keys.entries()) {
        const side = i ? 1 : -1;
        g.add(id, "arrow", side * d * 0.429, d * 0.13, 52, d * 0.31, {
          parent: "mechanism",
          r: (i === 1) !== (action === "lower") ? Math.PI : 0,
        });
      }
    tag(
      action === "pivot" ? "pivot" : "pulley",
      mid,
      g.safe[1] + (v ? 95 : 40),
      w * 0.74,
    );
    for (const [i, id] of keys.entries())
      tag(
        id,
        mid + (i ? 1 : -1) * (v ? w * 0.245 : d * 0.75),
        y + (v ? d * 0.61 : d * 0.12),
        v ? w * 0.45 : 350,
      );
  } else {
    const size = Math.min(w * 0.548, h * 0.515);
    const y = g.mask.water[1],
      length = v ? 218 : 176;
    g.add("duck@1", "animals/duck", mid, y - size * 0.167, size, size * 0.737);
    for (const [i, key] of (kind === "balance"
      ? ["buoyancy", "weight"]
      : ["buoyancy"]
    ).entries()) {
      const x = mid + (i ? 1 : -1) * (v ? w * 0.357 : w * 0.198);
      g.add(key, "arrow", x, y + (i ? 1 : -1) * length * 0.49, 55, length, {
        r: i ? Math.PI : 0,
      });
    }
    tag("buoyancy", g.nodes[1].local.x, y - length - 68, v ? 360 : 430, {
      color: p.abyss,
    });
    if (kind === "balance") {
      tag("weight", g.nodes[2].local.x, y + length + 63, v ? 350 : 386);
      tag("balance", mid, g.safe[1] + 57, w * 0.75);
    }
  }
  return g;
}

function arrow(c, length, color) {
  const y = length * 0.5;
  shape(
    c,
    `M-11 ${y}V${-y + 39}H-27L0 ${-y}L27 ${-y + 39}H11V${y}Z`,
    color,
    p.ink,
    4,
  );
}
export async function prepareLesson(s, w, h) {
  const spec = s.lesson,
    g = arrange(spec, w, h),
    kind = spec.kind;
  if (family(spec)) {
    const draw = await prepareChapter(spec, g);
    s.graph = g.snapshot(0.5, poseAt(spec, g, 0.5));
    return draw;
  }
  const paints = new Map();
  const ids = new Set(
    g.nodes
      .map((a) => a.asset)
      .filter((id) => id !== "arrow" && !detailKinds.has(id)),
  );
  if (ids.has("animals/duck")) for (let id of shoreIds) ids.add(id);
  for (const id of ids) paints.set(id, await painter(id));
  const bg = createCanvas(w, h),
    ctx = bg.getContext("2d");
  if (kind === "solar") {
    box(ctx, 0, 0, w, h, profile("space").background);
    for (let i = 0; i < 132; i++)
      oval(
        ctx,
        (i * 571.49) % w,
        (i * i * 237.81) % h,
        (i % 3) + 1,
        (i % 3) + 1,
        p.haze + "99",
      );
  } else if (kind === "pulley") {
    box(ctx, 0, 0, w, h, profile("engineering").background);
    for (let i = 0; i < w; i += 54) box(ctx, i, 0, 1, h, p.blue + "30");
    for (let i = 0; i < h; i += 54) box(ctx, 0, i, w, 1, p.blue + "30");
  } else {
    lake(ctx, w, h, g.mask.water[1], (c, id, ...args) =>
      paints.get(id)(c, ...args),
    );
    box(ctx, 0, 0, w, h, p.haze + "6e");
    if (!detailKinds.has(kind)) {
      const x = g.nodes[1].local.x;
      ctx.setLineDash([8, 11]);
      shape(
        ctx,
        `M${x} ${g.mask.water[1]} H${g.nodes[2]?.local.x || w * 0.5}`,
        null,
        p.ink,
        3,
      );
      ctx.setLineDash([]);
    }
  }
  for (const t of [0, 0.5, 1]) g.snapshot(t, posesFor(spec, g, t));
  s.graph = g.snapshot(0.5, posesFor(spec, g, 0.5));
  return (c, t, time) => {
    c.drawImage(bg, 0, 0, w, h);
    if (s.stone) sinking(c, w, h, g.mask.water[1], 1);
    if (detailKinds.has(kind)) return drawDetail(c, g, t, time, kind);
    if (spec.inclination) {
      const { x, y } = g.nodes[0].local,
        r = g.nodes[1].local.x - x;
      c.save();
      c.translate(x, y);
      oval(c, 0, 0, r * 1.12, r * 0.36, p.shallows + "32", p.shallows, 3);
      c.setLineDash([10, 8]);
      shape(c, "M" + -r * 1.13 + " 0H" + r * 1.13, null, p.foam, 2);
      c.rotate(-0.32);
      c.setLineDash([]);
      oval(c, 0, 0, r, r * 0.36, null, p.sun, 5);
      c.restore();
    }
    const target =
      kind === "solar" && !spec.inclination ? light(c, g, spec, t) : 0;
    g.draw(
      c,
      t,
      (ctx, n) => {
        const [, , width, height] = n.rect;
        if (n.asset === "arrow") {
          arrow(
            ctx,
            height,
            n.id === "weight" || n.id === "pull" ? p.coral : p.sun,
          );
          return;
        }
        if (n.id === "mechanism") {
          paints.get(n.asset)(ctx, 0, 0, height / 0.93, 0, 1, 0, {
            progress: mechanismPose(spec, t).progress,
          });
          if (spec.motion?.action === "pivot")
            oval(
              ctx,
              0,
              (-height / 0.93) * 0.195,
              42 + 8 * ease(t * 3),
              42 + 8 * ease(t * 3),
              null,
              p.coral,
              7,
            );
          return;
        }
        if (n.asset === "animals/duck") {
          drawDuck(
            ctx,
            0,
            width * 0.167,
            width,
            {
              from: 0.5,
              x: 0.5,
              zone: "water",
              dir: 1,
              instance_id: "duck@1",
              action: "float",
            },
            t,
            time,
          );
          ripples(ctx, 0, width * 0.167, width, time);
        } else {
          paints.get(n.asset)(
            ctx,
            0,
            0,
            width,
            n.id === "earth" ? ((spec.motion?.sequence || 0) + t) * 0.55 : 0,
          );
          if (n.id === "earth" && !spec.inclination)
            shadow(
              ctx,
              g.v,
              width,
              target,
              spec.motion?.action === "shadow",
              t,
            );
        }
      },
      posesFor(spec, g, t),
    );
  };
}
