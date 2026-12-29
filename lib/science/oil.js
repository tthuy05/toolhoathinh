import { panel } from "./panel.js";
import { shape, oval, at, box, p, bible, pen } from "./style.js";
import { ease } from "./layout.js";
const labels = {
  jar: ["Dầu ăn và nước", "Oil and water"],
  layers: ["Hai lớp riêng", "Two layers"],
  order: ["Dầu ăn ở trên", "Oil on top"],
  shake: ["Lắc nhẹ", "Gentle shaking"],
  droplets: ["Các giọt dầu", "Oil droplets"],
  rise: ["Để yên", "Settling"],
};
function read(t, prev, _meaning, continuous) {
  if (/dầu khí|dầu mỏ|xà phòng|không (?:có )?dầu|without oil|soap/.test(t))
    return;
  if (
    !continuous &&
    !/dầu ăn|dầu.*nước|nước.*dầu|oil.*water|water.*oil/.test(t) &&
    !(prev && /lọ|hai lớp|lắc|giọt dầu|nổi lên|layers|shake|droplets/.test(t))
  )
    return;
  const action =
    continuous && /phân tử|tản ra|ngay sau khi lắc|chưa lắc/.test(t)
      ? "droplets"
      : /lắc|shak/.test(t) && !/không lắc/.test(t)
        ? "shake"
        : /nổi lên|nhập lại|rise|float/.test(t)
          ? "rise"
          : /giọt|droplet/.test(t)
            ? "droplets"
            : /lớp trên|bên dưới|on top/.test(t)
              ? "order"
              : /hai lớp|layers/.test(t)
                ? "layers"
                : "jar";
  const from = prev?.to ?? 0;
  return { action, from, to: ["shake", "droplets"].includes(action) ? 1 : 0 };
}
export function mixing(s, t) {
  const amount = s.from + (s.to - s.from) * ease(t);
  return {
    amount,
    boundary: -32 - 56 * amount,
    angle:
      s.action === "shake"
        ? 0.108 * Math.sin(t * 23) * Math.sin(Math.PI * t)
        : 0,
  };
}
function paint(c, s, t, time, g) {
  const { amount, boundary: y, angle } = mixing(s, t);
  const water = p.shallows,
    oil = p.sun;
  if (s.action === "droplets") {
    oval(c, 0, 0, 163, 163, water, p.abyss, 3);
    c.save();
    c.clip();
    for (let j = 0; j < 20; j++) {
      const r = Math.sqrt(j) * 43,
        theta = j * 2.399;
      const x = r * Math.cos(theta) + 4 * Math.sin(time + j),
        y = r * Math.sin(theta) + 6 * Math.cos(time + j);
      const size = 16 + (j % 4) * 3;
      oval(c, x, y, size, size, oil, p.honey, 2);
      oval(
        c,
        x - size * 0.36,
        y - size * 0.42,
        size * 0.23,
        size * 0.13,
        p.cream,
        null,
        1,
        -0.64,
      );
    }
    c.restore();
    return;
  }
  oval(c, 0, 170, 148, 14, p.ink + "24");
  at(
    c,
    0,
    0,
    1,
    () => {
      box(c, -118, -135, 236, 300, p.cloud, 27);
      c.save();
      c.clip();
      box(c, -118, -98, 236, 282, water);
      for (let i = 0; i < 47; i++) {
        const x = 95 * Math.sin(i * 4.63),
          u = (i * 0.618) % 1,
          h = y + (16 + 201 * u) * amount;
        if (amount > 0.005)
          oval(
            c,
            x + 3 * Math.cos(i + time),
            h,
            amount * (4 + (i % 7)),
            amount * (4 + (i % 7)),
            oil,
            p.honey,
            1.6,
          );
      }
      const wave = angle * 90;
      shape(
        c,
        `M-119 ${-98 + wave}Q0 ${-98 - wave * 2} 119 ${-98 - wave}V${y - wave}Q0 ${y + 2 * wave} -119 ${y + wave}Z`,
        oil,
        p.honey,
        2,
      );
      box(c, -103, -118, 11, 245, p.cloud + "95", 5);
      c.restore();
      c.beginPath();
      c.roundRect(-118, -135, 236, 300, 27);
      pen(c, 3);
      c.stroke();
      box(c, -95, -162, 190, 31, p.abyss, 8);
      for (let j = -4; j <= 4; j++) box(c, j * 19, -158, 5, 22, p.deep, 2);
    },
    angle,
  );
  if (["layers", "order"].includes(s.action)) {
    c.font = "bold 24px " + bible.type.family;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = p.ink;
    c.fillText(s.locale === "en" ? "Cooking oil" : "Dầu ăn", 0, -65);
    c.fillText(s.locale === "en" ? "Water" : "Nước", 0, 60);
  }
  if (s.action === "order") {
    const x = 125 + 10 * ease(t);
    shape(c, `M${x} -65h36m-23 -10l-13 10l13 10`, null, p.abyss, 4);
  }
  if (s.action === "rise" && amount > 0.2)
    for (const x of [-155, 155])
      shape(c, `M${x} 89V-18m-10 16l10 -16l10 16`, null, p.abyss, 4);
}
export const oil = panel("oil", 1, labels, read, paint, {
  size: () => [365, 390],
});
