import { panel } from "./panel.js";
import { shape, oval, at, p, bible } from "./style.js";
import { ease } from "./layout.js";
const labels = {
  ear: ["Bông lúa chín", "Ripe panicle"],
  grain: ["Hạt thóc", "Paddy rice"],
  husk: ["Tách vỏ trấu", "Dehusking"],
  brown: ["Gạo lứt", "Brown rice"],
  polish: ["Xát bỏ lớp cám", "Removing bran"],
  white: ["Gạo trắng", "White rice"],
  compare: ["Từ thóc đến gạo", "From paddy to rice"],
};
function read(t, prev) {
  if (
    !/bông lúa|hạt thóc|vỏ trấu|gạo lứt|gạo trắng|brown rice|rice husk|rice grain/.test(
      t,
    ) &&
    !(prev && /trấu|cám|xát|gạo|husk|bran|rice/.test(t))
  )
    return;
  if (/không (?:xay|xát|tách|loại)|chưa xay|unmilled/.test(t)) return;
  const action = /so sánh|compare/.test(t)
    ? "compare"
    : /bông lúa|panicle/.test(t)
      ? "ear"
      : /gạo trắng|white rice/.test(t)
        ? "white"
        : /xát|remov.*bran/.test(t)
          ? "polish"
          : /gạo lứt|brown rice/.test(t)
            ? "brown"
            : /tách|xay|dehusk/.test(t)
              ? "husk"
              : "grain";
  const to = ["polish", "white", "compare"].includes(action)
    ? 2
    : ["husk", "brown"].includes(action)
      ? 1
      : 0;
  const from = ["husk", "polish"].includes(action) ? (prev?.to ?? to - 1) : to;
  return { action, from, to };
}
export function grainStage(s, t) {
  const u = s.from + (s.to - s.from) * ease(t);
  return { hull: ease(u), bran: ease(u - 1) };
}
function grain(c, hull, bran) {
  oval(c, 0, 0, 43, 103, p.cloud, p.wood, 2.5, -0.04);
  shape(c, "M-20 -61Q-32 16 -15 68", null, p.haze, 6);
  if (bran < 1) {
    c.save();
    c.globalAlpha *= 1 - bran;
    oval(c, 0, 0, 47, 107, p.sand, p.wood, 2, -0.04);
    shape(c, "M-18 -87Q-39 8 -16 74M28 -60Q35 0 21 82", null, p.honey, 3);
    oval(c, -15, 74, 10, 17, p.cream, null, 1, -0.27);
    c.restore();
  }
  if (hull < 1)
    for (let side of [-1, 1]) {
      c.save();
      c.globalAlpha *= 1 - ease((hull - 0.73) / 0.27);
      at(
        c,
        side * hull * 99,
        0,
        1,
        () => {
          shape(c, "M0 -146Q99 -18 0 135Z", p.honey, p.wood, 3);
          shape(c, "M4 -121Q68 -15 4 113M4 -89Q42 -15 4 87", null, p.sun, 3);
        },
        side * hull * 0.24,
        side,
      );
      c.restore();
    }
  if (bran > 0 && bran < 1)
    for (let i = 0; i < 38; i++) {
      const dir = i % 2 ? 1 : -1;
      oval(
        c,
        dir * (38 + 94 * bran + 13 * Math.sin(i)),
        (i % 16) * 11 - 102 + 69 * bran,
        2.4,
        5.2,
        p.sand,
        p.wood,
        1,
        Math.sin(i) * bran * 5,
      );
    }
}
function paint(c, s, t, time, g) {
  if (s.action === "ear") {
    at(
      c,
      0,
      149,
      1,
      () => {
        shape(
          c,
          "M0 0Q-10 -210 -106 -240Q-49 -195 0 0M0 0Q41 -132 130 -140Q58 -95 0 0",
          p.green,
          p.reed,
          3,
        );
        shape(
          c,
          "M0 0Q-26 -355 104 -264M12 -245Q53 -300 110 -250",
          null,
          p.reed,
          5,
        );
        for (let i = 0; i < 8; i++) {
          const x = 12 + i * 14,
            y = -245 - 33 * Math.sin(i * 0.421);
          shape(c, `M${x} ${y}q26 23 19 73`, null, p.wood, 2);
          for (let j = 0; j < 3; j++)
            at(
              c,
              x + 6 * j + 8,
              y + 27 + j * 22,
              0.123,
              () => grain(c, 0, 0),
              -0.38 + j * 0.11,
            );
        }
      },
      0.048 * Math.sin(time * 2),
    );
    return;
  }
  if (s.action === "compare") {
    const ids = ["grain", "brown", "white"];
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 192;
      at(c, x, -19, 0.73, () => grain(c, i ? 1 : 0, i === 2 ? 1 : 0));
      c.textAlign = "center";
      c.font = "bold 24px " + bible.type.family;
      c.fillStyle = p.ink;
      c.fillText(labels[ids[i]][s.locale === "en" ? 1 : 0], x, 133);
      if (i < 2)
        shape(c, `M${x + 65} 0h57m-14 -12l14 12l-14 12`, null, p.deep, 3);
    }
    return;
  }
  const { hull, bran } = grainStage(s, t);
  grain(c, hull, bran);
}
export const milling = panel("milling", 1, labels, read, paint, {
  size: (s) => (s.action === "compare" ? [580, 335] : [384, 346]),
});
