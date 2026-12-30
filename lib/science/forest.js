import { z } from "zod";
import { panel } from "./panel.js";
import { p, oval, at, shape, box, bible } from "./style.js";
import { pathStroke } from "./ground.js";
import { ease } from "./layout.js";
const { sin, cos } = Math;
const labels = {
  trees: ["Giả định · Có rừng", "Scenario · Forest"],
  canopy: ["Giả định · Tán lá", "Scenario · Canopy"],
  roots: ["Giả định · Rễ giữ đất", "Scenario · Tree roots"],
  bare: ["Giả định · Đất trống", "Scenario · Bare soil"],
  erosion: ["Giả định · Dòng chảy mặt", "Scenario · Runoff"],
  compare: ["Giả định · Cùng trận mưa", "Scenario · Same rainfall"],
};
function read(t, prev, _meaning, continuous) {
  if (/trồng thêm|không (?:bị )?(?:mất rừng|cuốn)|no erosion/.test(t)) return;
  if (
    !continuous &&
    !/khu rừng|rừng.*(?:cây|đồi)|sườn đồi.*cây|đất trống.*mưa|forest.*(?:trees|hill)|bare soil.*rain/.test(
      t,
    ) &&
    !(
      prev &&
      /mưa|rễ cây|đất trống|tán lá|đất bị|soil|rain|roots|canopy/.test(t)
    )
  )
    return;
  const action = /so sánh|hai sườn|compare/.test(t)
    ? "compare"
    : /cuốn|xói mòn|erosion|wash away|chảy xuống dốc/.test(t)
      ? "erosion"
      : /đất trống|không còn cây|mất rừng|bare soil|without trees/.test(t)
        ? "bare"
        : /rễ|roots/.test(t)
          ? "roots"
          : /tán lá|canopy/.test(t)
            ? "canopy"
            : continuous && prev?.to === 1 && !/rừng|forest/.test(t)
              ? "bare"
              : "trees";
  return {
    action,
    ...(continuous && (action === "bare" || /mưa|rain/.test(t))
      ? { rain: true }
      : {}),
    from: prev?.to ?? 0,
    to: ["bare", "erosion"].includes(action) ? 1 : 0,
  };
}
export const hill = (x) => 32 + 0.173 * x + 6 * sin(x * 0.02);
export function soilParticle(j, time) {
  const x = -211 + 420 * ((j * 0.618 + time * 0.204) % 1);
  return { x, y: hill(x) - 6 - 2 * cos(time * 5 + j) };
}
function tree(c, n, time, show) {
  const x = n * 99,
    y = hill(x);
  at(c, x, y, 0.85 + 0.08 * cos(n * 4), () => {
    if (show)
      for (let j = -2; j <= 2; j++) {
        const pos = j * 21;
        pathStroke(
          c,
          [
            [0, -4],
            [j * 8, 18],
            [pos, 31 + pos * 0.19],
            [pos + j * 4, 42 + pos * 0.22],
          ],
          p.wood,
          4,
        );
        pathStroke(
          c,
          [
            [j * 8, 18],
            [pos, 18 + pos * 0.22],
          ],
          p.wood,
          2,
        );
      }
    at(
      c,
      0,
      0,
      1,
      () => {
        shape(
          c,
          "M-11 1L-6 -62L-35 -97L-6 -75L0 -125L6 -89L33 -108L6 -74L12 5Z",
          p.wood,
          p.ink,
          1.7,
        );
        for (let j = -1; j <= 1; j++) {
          const top = j ? -102 : -134;
          oval(
            c,
            j * 29,
            top,
            j ? 34 : 41,
            j ? 39 : 42,
            j < 0 ? p.reed : p.green,
            p.reed,
            2.4,
          );
          oval(c, j * 29 - 10, top - 13, 13, 10, p.meadow);
        }
      },
      0.018 * sin(n + time * 2),
    );
  });
}
function section(c, s, t, time, trees, pair) {
  const rain =
    s.rain || pair || ["canopy", "erosion", "roots"].includes(s.action);
  const points = Array.from({ length: 49 }, (_, i) => [
    i * 10 - 240,
    hill(i * 10 - 240),
  ]);
  shape(
    c,
    "M" + points.map((q) => q.join(" ")).join("L") + "V139H-240Z",
    p.soil,
    p.wood,
    2,
  );
  for (let i = 0; i < 91; i++) {
    const x = 460 * ((i * 0.618) % 1) - 230,
      y = hill(x) + 13;
    oval(
      c,
      x,
      y + (125 - y) * sin(i * 5) ** 2,
      2 + (i % 5),
      2 + (i % 3),
      i % 3 ? p.honey : p.sand,
    );
  }
  if (rain)
    for (let i = 0; i < 84; i++) {
      const x = ((i * 0.618) % 1) * 458 - 229;
      const y =
        -191 +
        (hill(x) + 169) * ((i * 0.17 + time * (1.1 + (i % 7) * 0.1)) % 1);
      pathStroke(
        c,
        [
          [x, y],
          [x - 3, y + 14],
        ],
        p.deep,
        2,
      );
    }
  if (trees) {
    pathStroke(c, points, p.green, 7);
    for (let n = -1.5; n <= 1.5; n++)
      tree(c, n, time, pair || s.action === "roots");
  } else if (rain && s.action === "bare" && !pair) {
    for (let j = 0; j < 10; j++) {
      const x = 400 * ((j * 0.618) % 1) - 190;
      const u = (time * 1.46 + j * 0.21) % 1;
      for (const dir of [-1, 1])
        oval(
          c,
          x + dir * 14 * u,
          hill(x) - 45 * u * (1 - u) - 3,
          3,
          3,
          j % 2 ? p.deep : p.honey,
        );
    }
  } else if (rain) {
    shape(
      c,
      "M" +
        points.map(([x, y]) => x + " " + (y - 16)).join("L") +
        "L" +
        points
          .slice()
          .reverse()
          .map((q) => q.join(" "))
          .join("L") +
        "Z",
      p.shallows,
      null,
    );
    pathStroke(
      c,
      points.map(([x, y]) => [x, y - 16]),
      p.deep,
      6,
    );
    for (let i = 0; i < 28; i++) {
      const { x, y } = soilParticle(i, time);
      oval(c, x, y - 2, 5, 4, p.sand, p.wood, 1.5);
    }
    for (let i = 0; i < 3; i++) {
      const { x, y } = soilParticle(i, time);
      shape(
        c,
        `M${x - 25} ${y - 43}l33 9l-10 -16l10 16l-17 8`,
        null,
        p.abyss,
        4,
      );
    }
  }
  if (pair) {
    box(c, -99, 149, 198, 39, p.ink, 12);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 24px " + bible.type.family;
    c.fillStyle = p.cloud;
    c.fillText(
      s.locale === "en"
        ? trees
          ? "Forest"
          : "Bare soil"
        : trees
          ? "Có cây"
          : "Đất trống",
      0,
      167,
    );
  }
}
function paint(c, s, t, time, g) {
  if (s.action === "compare") {
    for (const dir of [-1, 1])
      at(c, g.v ? 0 : dir * 261, g.v ? dir * 206 : 0, 1, () =>
        section(c, s, t, time, dir < 0, true),
      );
  } else if (s.action === "roots") {
    at(c, 0, 0, 1, () => {
      box(c, -229, -53, 458, 202, p.soil, 12);
      for (let j = 0; j < 60; j++)
        oval(
          c,
          -207 + ((j * 43.12) % 418),
          -29 + 155 * sin(j * 16) ** 2,
          5 + (j % 6),
          4,
          p.sand,
        );
      box(c, -24, -160, 48, 112, p.wood, 6);
      for (let j = -3; j <= 3; j++) {
        const x = 59 * j,
          y = 121 - Math.abs(j) * 26;
        const path = [
          [0, -56],
          [x * 0.29, -11],
          [x * 0.79, y * 0.65],
          [x, y],
        ];
        pathStroke(c, path, p.wood, 7);
        for (let k = 1; k <= 3; k++) {
          const [a, b] = path[k];
          const dx = j < 0 ? -21 : 21;
          pathStroke(
            c,
            [
              [a, b],
              [a + dx, b + 19],
            ],
            p.cream,
            3,
            ease(t * 2),
          );
        }
      }
    });
  } else section(c, s, t, time, !s.to, false);
}
export const forest = panel("forest", 2, labels, read, paint, {
  fields: { rain: z.boolean().optional() },
  size: (s, g) =>
    s.action === "compare" ? (g.v ? [498, 824] : [1032, 400]) : [498, 398],
});
