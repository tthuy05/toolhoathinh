import { panel } from "./panel.js";
import { shape, box, oval, at, p, bible } from "./style.js";
import { ease } from "./layout.js";
const labels = {
  before: ["Trước khi ngâm", "Before soaking"],
  soak: ["Ngâm trong nước", "In water"],
  wrinkle: ["Sau một thời gian", "After some time"],
  detail: ["Đầu ngón tay", "Fingertip"],
  compare: ["Cùng một ngón tay", "Same finger"],
};
function read(t, prev) {
  if (/không (?:hề |bị )?nhăn|no wrinkles/.test(t)) return;
  if (
    !/(ngón tay|fingers?).*(nước|ngâm|nhăn|water|wrinkl|soak)/.test(t) &&
    !(prev && /đầu ngón|ngón tay|ngâm|da|finger|skin/.test(t))
  )
    return;
  const action = /so sánh|trước và sau|bên trái|compare|before and after/.test(
    t,
  )
    ? "compare"
    : /nhìn gần|phóng to|close.up/.test(t)
      ? "detail"
      : /nếp nhăn|nhăn|wrinkl/.test(t)
        ? "wrinkle"
        : /trước|before/.test(t)
          ? "before"
          : "soak";
  return {
    action,
    from: prev?.to || 0,
    to: action === "before" ? 0 : action === "soak" ? 1 : 2,
  };
}
export function handState(s, t) {
  const a = s.from + (s.to - s.from) * ease(t);
  return { immersion: ease(a), lines: ease(a - 1) };
}
function creases(c, x, y, k, amount) {
  if (amount <= 0) return;
  c.save();
  c.globalAlpha *= amount;
  at(c, x, y, k, () => {
    for (const d of [
      "M-6 -13q7 5 3 10t5 10",
      "M3 -15q6 5 3 11t4 9",
      "M-12 -6q4 5 2 9t4 7",
      "M-1 12q4 -4 8 1",
    ]) {
      shape(c, d, null, p.wood, 1.2);
    }
  });
  c.restore();
}
function tip(c, amount) {
  shape(c, "M-17 -32V7C-17 31 17 31 17 7V-32", p.skin, p.ink, 1.3);
  shape(c, "M-14 -15Q0 -11 14 -15M-11 -12Q0 -9 10 -12", null, p.wood, 0.86);
  creases(c, 0, 6, 0.93, amount);
}
function paint(c, s, t, time) {
  const { immersion, lines } = handState(s, t);
  if (s.action === "detail" || s.action === "compare") {
    const pair = s.action === "compare";
    for (const side of pair ? [-1, 1] : [0]) {
      at(c, side * 114, pair ? 17 : 36, pair ? 4.7 : 5.7, () =>
        tip(c, side < 0 ? 0 : lines),
      );
      if (pair) {
        if (side === (t < 0.48 ? -1 : 1))
          box(c, side * 114 - 58, 141, 116, 37, p.shallows, 14);
        c.font = "bold 24px " + bible.type.family;
        c.textAlign = "center";
        c.fillStyle = p.ink;
        c.fillText(
          s.locale === "en"
            ? side < 0
              ? "Before"
              : "After"
            : side < 0
              ? "Trước"
              : "Sau",
          side * 114,
          168,
        );
      }
    }
    return;
  }
  const water = s.action !== "before";
  if (water) {
    box(c, -163, 56, 326, 124, p.abyss, 28);
    box(c, -158, 61, 316, 112, p.shallows, 24);
  }
  at(c, 0, -94 + immersion * 98, 1, () => {
    shape(
      c,
      "M-53 -80L-54 -61Q-82 -21 -78 29L-75 104C-74 126 -47 126 -46 104L-46 50Q-45 47 -42 50L-39 131C-38 155 -9 155 -9 131L-9 52Q-6 47 -4 52L-3 139C-3 164 29 164 29 139L30 49Q32 45 34 49L37 127C38 151 68 151 68 127L68 17Q68 9 75 13L105 47C120 63 142 44 128 25L89 -25Q68 -48 55 -63L54 -80",
      p.skin,
      p.ink,
      3,
    );
    shape(
      c,
      "M-54 6Q-11 28 40 6M13 33Q22 -5 57 -19M-42 -51Q9 -42 44 -54",
      null,
      p.wood,
      2,
    );
    box(c, -60, -91, 120, 22, p.abyss, 6);
    box(c, -57, -87, 114, 11, p.deep, 4);
    for (let [x, y] of [
      [-61, 104],
      [-24, 131],
      [13, 139],
      [52, 127],
    ]) {
      shape(
        c,
        `M${x - 11} ${y - 26}q10 4 22 0M${x - 11} ${y - 50}q10 4 21 0`,
        null,
        p.wood,
        1.7,
      );
      creases(c, x, y, 0.9, lines);
    }
  });
  if (water) {
    box(c, -158, 71, 316, 102, p.shallows + "4D", 22);
    for (let j = 0; j < 7; j++) {
      const x = -140 + j * 40 + 4 * Math.sin(j + time * 3);
      shape(c, `M${x} 74q15 4 32 0`, null, p.cloud, 2.4);
    }
  }
}
export const fingers = panel("fingers", 1, labels, read, paint, {
  size: (s) => [s.action === "compare" ? 442 : 370, 390],
});
