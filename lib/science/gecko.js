import { panel } from "./panel.js";
import { p, shape, oval, box, at } from "./style.js";
import { ease } from "./layout.js";
const { sin, cos, PI } = Math;
const labels = {
  climb: ["Bò lên tường", "Climbing"],
  hold: ["Giữ điểm bám", "Holding on"],
  foot: ["Bàn chân tắc kè", "Gecko foot"],
  hairs: ["Cấu trúc dạng lông", "Hair-like structures"],
  contact: ["Điểm tiếp xúc", "Contact points"],
  grip: ["Bám trên bề mặt", "Surface adhesion"],
};
function read(t, prev) {
  if (/không có tắc kè|tắc kè hoa|chameleon|no gecko/.test(t)) return;
  if (
    !/tắc kè|gecko/.test(t) &&
    !(
      prev &&
      /bàn chân|nhấc chân|ngón chân|sợi|bám|tiếp xúc|nó|toes|foot|contact|climb/.test(
        t,
      )
    )
  )
    return;
  const action = /dừng|đứng yên|không bò|stop/.test(t)
    ? "hold"
    : /nhìn gần|bàn chân|foot/.test(t)
      ? "foot"
      : /lông|hair/.test(t)
        ? "hairs"
        : /góp phần|giúp|grip/.test(t)
          ? "grip"
          : /tiếp xúc|contact/.test(t)
            ? "contact"
            : /bò|leo|climb/.test(t)
              ? "climb"
              : "hold";
  const from = prev?.to ?? 0;
  return { action, from, to: action === "climb" ? from + 1 : from };
}
// A diagonal pair swings while its opposite pair is planted in wall coordinates.
export function stance(s, t) {
  const moving = s.action === "climb";
  const progress = moving ? ease(t) : 0,
    step = s.from + progress;
  const offset = 48 + 48 * Math.max(0, s.to - 2);
  const y = offset - 48 * step;
  const feet = [];
  for (let side of [-1, 1])
    for (let end of [-1, 1]) {
      const phase = side === end ? 0 : 1;
      const u = Math.min(1, Math.max(0, progress * 2 - phase)),
        lift = Math.sin(PI * u);
      feet.push({
        side,
        end,
        x: side * (84 - 14 * lift),
        y: offset - 48 * (s.from + ease(u)) + end * 65,
        lift,
        attached: lift < 1e-6,
      });
    }
  return { x: 5 * sin(step * PI * 2), y, feet };
}
function toes(c, k = 1) {
  oval(c, 0, 0, 10, 10, p.green, p.reed, 1.8);
  for (let i = -2; i <= 2; i++) {
    const d = 29 - 3 * Math.abs(i);
    at(
      c,
      0,
      0,
      1,
      () => {
        shape(c, `M0 -6L0 ${-d}`, null, p.reed, 5);
        oval(c, 0, -d, 4.5, 8, p.meadow, p.reed, 1.3);
        if (k > 1)
          for (let j = -2; j <= 2; j++)
            shape(c, `M-3 ${-d + 2 * j}h6`, null, p.reed, 0.45);
      },
      i * 0.61,
    );
  }
}
function lizard(c, s, t, time) {
  const { x, y, feet } = stance(s, t);
  const flex = sin(PI * (s.from + t) * 2) * (s.action === "climb" ? 1 : 0);
  for (const f of feet) {
    const sx = x + f.side * 16,
      sy = y + f.end * 37;
    const joint = f.side * 54;
    shape(
      c,
      `M${sx} ${sy - 8}Q${joint} ${sy - 8 - f.end * 31} ${f.x} ${f.y - 5}L${f.x} ${f.y + 6}Q${joint} ${sy + 13 - f.end * 28} ${sx} ${sy + 10}Z`,
      p.green,
      p.reed,
      2,
    );
    at(
      c,
      f.x,
      f.y,
      0.53 - 0.1 * f.lift,
      () => toes(c),
      f.side * (f.end === 1 ? 1.98 : 0.72),
    );
  }
  at(c, x, y, 1, () => {
    shape(
      c,
      `M-16 32C-18 114 ${73 + flex * 12} 94 ${30 + flex * 15} 161C${105 + flex * 12} 92 9 91 16 33Z`,
      p.green,
      p.reed,
      2.7,
    );
    shape(
      c,
      "M-15 -62C-10 -35 -53 10 -16 49Q0 62 16 49C53 10 10 -35 15 -62Z",
      p.green,
      p.reed,
      3,
    );
    for (let i = 0; i < 8; i++)
      oval(c, (i % 2 ? 1 : -1) * 11, -35 + i * 11, 6, 4, p.honey, p.wood, 1);
    shape(
      c,
      "M-18 -47Q-40 -63 -18 -91Q0 -107 18 -91Q40 -63 18 -47Q0 -39 -18 -47Z",
      p.meadow,
      p.reed,
      3,
    );
    for (let side of [-1, 1]) {
      oval(c, side * 21, -73, 9, 10, p.sun, p.ink, 2);
      oval(c, side * 21, -73, 2, 8, p.ink);
      oval(c, side * 8, -91, 1.7, 1.7, p.ink);
    }
  });
}
function paint(c, s, t, time) {
  if (["climb", "hold", "grip"].includes(s.action))
    return at(c, 0, -30, 1, () => lizard(c, s, t, time));
  if (s.action === "foot") return at(c, 0, 51, 4.5, () => toes(c, 5), -0.22);
  const u = s.action === "hairs" ? 0 : ease(t * 1.5);
  box(c, -189, 103, 378, 56, p.wood, 6);
  box(c, -189, 103, 378, 7, p.ink, 3);
  at(c, 0, -42 * (1 - u), 1, () => {
    box(c, -177, -113, 354, 65, p.green, 21);
    for (let i = -3; i <= 3; i++) {
      const x = i * 47;
      shape(
        c,
        `M${x - 8} -57Q${x - 8} 14 ${x + 7} 62L${x + 16} 62Q${x + 8} 13 ${x + 7} -57Z`,
        p.meadow,
        p.reed,
        2,
      );
      for (let j = -1; j <= 1; j++) {
        const a = x + 10 + j * 12;
        shape(c, `M${x + 11} 49Q${a} 69 ${a} 99`, null, p.reed, 3);
        oval(c, a, 99, 5.7, 4, u === 1 ? p.sun : p.meadow, p.reed, 1.5);
      }
    }
  });
}
export const gecko = panel("gecko", 1, labels, read, paint, {
  size: (s) =>
    ["climb", "hold", "grip"].includes(s.action) ? [352, 375] : [405, 353],
  background(s, g) {
    return (c) => {
      box(c, 0, 0, g.w, g.h, p.sand);
      for (let i = 0; i < g.h / 106; i++)
        for (let j = -1; j < g.w / 230; j++)
          box(c, (j + (i % 2) * 0.5) * 230, i * 106, 224, 100, p.cream, 9);
    };
  },
});
