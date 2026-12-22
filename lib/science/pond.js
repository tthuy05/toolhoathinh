import { ease } from "./layout.js";
import { duckPose, drawDuck, wake, sinking, footDetail } from "./duck.js";
import { createCanvas } from "@napi-rs/canvas";
import { bible, profile, p, oval, shape, box, at, clip } from "./style.js";
const { sin, PI } = Math;
export const shoreIds = [
  "plants/areca_detailed",
  "plants/banana_detailed",
  "buildings/house_detailed",
  "plants/lotus",
];
function reeds(c, x, y, k, flip) {
  at(
    c,
    x,
    y,
    k,
    () => {
      for (let i = 0; i < 6; i++)
        at(
          c,
          0,
          0,
          1 - i * 0.066,
          () =>
            shape(
              c,
              "M0 0 Q-20 -79 0 -132 Q12 -99 0 0",
              i % 2 ? p.green : p.reed,
              p.reed,
              2,
            ),
          -0.96 + 0.36 * i,
        );
      shape(
        c,
        "M0 0Q12 -75 -6 -151 M11 0Q34 -80 33 -109",
        null,
        p.darkgreen,
        4,
      );
      oval(c, -7, -159, 7, 24, p.wood, p.ink, 2, -0.2);
      oval(c, 33, -121, 7, 23, p.ground, p.ink, 2);
    },
    0,
    flip,
  );
}
export function lake(c, w, h, water, paint) {
  const v = h > w,
    unit = Math.min(w, h),
    horizon = water - h * 0.13;
  const sky = profile("nature"),
    aqua = profile("underwater");
  box(c, 0, 0, w, h, sky.background);
  oval(c, 0.76 * w, horizon * 0.33, unit * 0.066, unit * 0.066, sky.accent);
  for (const [x, y, k] of [
    [0.23, 0.28, 1],
    [0.59, 0.47, 0.52],
    [0.9, 0.26, 0.7],
  ])
    at(c, x * w, horizon * y, (k * unit) / 900, () =>
      shape(
        c,
        "M-90 12 Q-105 -16 -66 -15 Q-55 -56 -14 -45 Q16 -76 47 -22 Q94 -39 100 12Z",
        p.cloud,
        null,
      ),
    );
  at(c, 0, horizon, w / 1600, () => {
    shape(
      c,
      "M0 0V-124 Q140 -258 320 -135 T689 -142 Q789 -238 1035 -105 Q1240 -250 1600 -130 V0Z",
      p.far,
      null,
    );
    shape(
      c,
      "M0 0V-94 Q232 -164 510 -72 T937 -62 Q1279 -188 1600 -80 V10Z",
      p.meadow,
      null,
    );
  });
  const size = Math.min(w * 0.225, unit * 0.35),
    x = w * (v ? 0.22 : 0.195);
  c.save();
  c.globalAlpha = bible.depth.distantOpacity;
  paint(
    c,
    "plants/areca_detailed",
    x + size * 0.5,
    horizon - size * 0.42,
    size * 0.4,
  );
  paint(
    c,
    "plants/banana_detailed",
    x - size * 0.51,
    horizon - size * 0.29,
    size * 0.46,
  );
  paint(c, "buildings/house_detailed", x, horizon - size * 0.26, size);
  for (let i = 0; i < 3; i++)
    paint(
      c,
      "plants/banana_detailed",
      w * (0.89 + 0.053 * i),
      horizon - size * (0.28 - 0.07 * i),
      size * (0.44 - 0.055 * i),
    );
  c.restore();
  box(c, 0, horizon - 5, w, h, p.green);
  box(c, 0, horizon + 7, w, h, p.sand);
  box(c, 0, horizon + 15, w, h, aqua.background);
  for (let i = 1; i < 32; i++)
    box(
      c,
      w * ((i * 0.618) % 1),
      horizon + 18 + (water - horizon - 24) * ((i * 0.371) % 1),
      unit * ((i % 3) + 1) * 0.029,
      4,
      i % 3 ? p.water : p.foam,
      2,
    );
  paint(c, "plants/lotus", w * 0.844, water - unit * 0.056, unit * 0.18);
  reeds(c, w * 0.055, water, unit / 820, 1);
  box(c, 0, water, w, h, p.water);
  for (let i = 0; i < 8; i++) {
    const x = w * (i / 7),
      d = (i % 3) * w * 0.036;
    shape(
      c,
      `M${x} ${water} l${unit * 0.08} 0 l${-unit * 0.16 - d} ${h * 0.34} h${-unit * 0.16}Z`,
      p.foam + "21",
      null,
    );
  }
  oval(c, w * 0.36, h * 1.09, w * 1.36, h * 0.31, aqua.mid);
  oval(c, w * 0.88, h * 1.26, w * 0.91, h * 0.5, p.abyss);
  for (let i = 0; i < 25; i++) {
    const k = unit * (0.007 + 0.012 * (i % 4)),
      x = ((i * 0.618) % 1) * w,
      y = (0.84 + 0.16 * ((i * 0.831) % 1)) * h;
    oval(c, x, y, k * 1.5, k, i % 2 ? p.far : p.deep, p.abyss, 3);
  }
  for (const i of [0, 1])
    for (let j = 0; j < 7; j++)
      at(
        c,
        (i ? 1 - j * 0.026 : j * 0.026) * w,
        h * (0.92 - 0.036 * (j % 3)),
        (unit / 925) * (1 + 0.2 * sin(j)),
        () => {
          shape(
            c,
            "M0 0 Q-25 -24 1 -75 T-17 -199 Q53 -160 19 -83 Q-7 -30 26 0Z",
            j % 2 ? p.reed : p.far,
            p.abyss,
            2,
          );
        },
        (i ? -1 : 1) * j * 0.05,
      );
}
export function ripples(c, x, y, size, time) {
  for (let i = 0; i < 3; i++) {
    const u = (time * 0.63 + i / 3) % 1;
    c.save();
    c.globalAlpha = 0.95 * (1 - u);
    oval(
      c,
      x,
      y + u * 6,
      size * (0.29 + 0.41 * u),
      size * (0.018 + 0.048 * u),
      null,
      p.foam,
      4,
    );
    c.restore();
  }
}
export function featherOil(c, x, y, size, dir, t, locate) {
  const k = size / 190;
  at(
    c,
    x,
    y,
    k,
    () => {
      // Illustration over the tail base, then three streaks spreading over the wing.
      c.globalAlpha *= ease((t - 0.22) / 0.12);
      if (locate) {
        oval(c, -39, -22, 10, 10, null, p.ink, 3);
        oval(c, -39, -22, 9, 9, null, p.sun, 2);
      }
      for (let i = 0; i < 3; i++) {
        const f = ease((t - 0.37 - i * 0.064) / 0.33);
        if (!f) continue;
        at(c, -35, -16 + i * 3.6, 1, () => {
          c.scale(f, 1);
          shape(c, "M0 0Q16 5 32 1", null, p.honey, 2.4);
          shape(c, "M3 -0.4Q14 3 28 1", null, p.sun, 1.1);
        });
      }
    },
    0,
    dir,
  );
}
export function pondScene(s, w, h, paint, swim, ring, label) {
  const v = w < h,
    water = h * bible.depth.waterline,
    cache = createCanvas(w, h);
  lake(cache.getContext("2d"), w, h, water, paint);
  return (c, t, time) => {
    c.drawImage(cache, 0, 0, w, h);
    if (s.pond.duck) {
      const ducks = s.ducks || [{ x: 0.5, from: 0.5, zone: "water", dir: 1 }];
      for (const d of ducks) {
        const q = duckPose(d, t, time);
        const size =
          d.action === "dive"
            ? Math.min(w * 0.355, h * 0.32)
            : Math.min(
                w *
                  (ducks.length > 1
                    ? 0.36
                    : s.waterAction === "sink"
                      ? 0.443
                      : 0.555),
                h * (ducks.length > 1 ? 0.38 : 0.47),
              );
        const x = w * q.x,
          y = water + q.depth * (h * 0.252 - size * 0.247);
        if (d.bank)
          oval(
            c,
            w * (d.dir > 0 ? 0.09 : 0.91),
            water + 5,
            w * 0.21,
            23,
            p.sand,
            p.wood,
            3,
          );
        if (d.action === "dive") {
          for (let j of [0, 1, 2])
            oval(
              c,
              w * 0.48 + size * 0.438 + j * 14,
              h * 0.777 + sin(j) * 4,
              10,
              6,
              p.sand,
              p.brown,
              2,
            );
          for (let i = 1; i <= 5 && q.depth > 0.3; i++)
            oval(
              c,
              x - size * 0.19 + 12 * sin(i + time * 3),
              water + (y - water) * ((time * 0.6 + 0.18 * i) % 1),
              i * 2,
              i * 2,
              null,
              p.foam,
              3,
            );
        }
        if (q.depth < 0.15) oval(c, x, water, size * 0.32, 8, p.deep + "55");
        drawDuck(c, x, y, size, d, t, time);
        if (
          d.focus &&
          d.action === "preen" &&
          ["gland", "oil"].includes(s.pondCue)
        ) {
          const gland = s.pondCue === "gland",
            en = s.locale === "en";
          featherOil(c, x, y, size, d.dir, t, gland);
          if (t > 0.25) {
            const a = x - d.dir * size * 0.205,
              b = y - size * 0.116;
            const lx = Math.max(200, Math.min(w - 200, a - d.dir * size * 0.4)),
              ly = h * 0.125;
            c.save();
            c.globalAlpha = ease((t - 0.25) / 0.12);
            if (gland)
              shape(
                c,
                "M" +
                  lx +
                  " " +
                  ly +
                  "L" +
                  (a - d.dir * size * 0.042) +
                  " " +
                  (b - size * 0.04),
                null,
                p.ink,
                3,
              );
            label(
              c,
              lx,
              ly,
              gland
                ? en
                  ? "Oil gland"
                  : "Tuyến dầu"
                : en
                  ? "Preening oil"
                  : "Dầu trên lông",
              365,
              v ? 39 : 34,
            );
            c.restore();
          }
        }
        if (d.focus && s.pondCue === "species")
          label(
            c,
            w * 0.5,
            h * 0.121,
            s.locale === "en" ? "Varies by species" : "Tùy từng loài",
            w * 0.78,
            v ? 43 : 37,
          );
        if (d.action === "feet") footDetail(c, w, h, x, y, size, t);
        if (q.level > 0.45) {
          if (q.depth < 0.08) ripples(c, x, water, size, time);
          if (d.action !== "dive") wake(c, x, y, size, q, time);
        }
      }
    }
    if (s.stone) sinking(c, w, h, water, s.waterAction === "sink" ? t : 1);
    box(c, 0, water - 2, w, 5, p.foam);
    if (s.pond.fish)
      clip(c, 0, water, w, h - water, () => {
        for (let i = 1; i >= 0; i--) {
          const a = swim(w, h, water, t, time, i);
          const size = a.width * (v ? 1.56 : 1.37),
            x = w * 0.5 + (a.x - w * 0.5) * (v ? 1.38 : 2.1),
            y = a.y + (i ? 0.042 : 0.033) * h;
          paint(
            c,
            i ? "animals/fish_silver" : "animals/fish_carp",
            x,
            y,
            size,
            time + i,
            a.facing,
          );
          const tail = /đuôi/iu.test(s.visualText || s.text);
          if (!i && tail)
            ring(c, x - a.facing * size * 0.36, y, size * 0.16, size * 0.19);
          for (let j = 0; j < 3; j++) {
            const u = (time * 0.48 + j / 3) % 1;
            ring(
              c,
              x + a.facing * size * 0.46 + 6 * sin(time + j),
              y - u * (y - water),
              4 + j * 2,
              4 + j * 2,
              p.foam,
              2,
            );
          }
          if (
            !i &&
            !tail &&
            /cá/iu.test(s.visualText || s.text) &&
            !/toàn cảnh/iu.test(s.visualText || s.text)
          )
            label(
              c,
              x - a.facing * (size * 0.57 + 43),
              y,
              s.locale === "en" ? "Fish" : "Cá",
              112,
              v ? 39 : 32,
            );
        }
      });
  };
}
