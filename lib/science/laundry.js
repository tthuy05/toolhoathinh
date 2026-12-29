import { panel } from "./panel.js";
import { shape, oval, box, at, p, bible } from "./style.js";
import { backdrop, sky } from "./ground.js";
import { ease } from "./layout.js";
const labels = {
  wet: ["Hai áo cùng độ ướt", "Equally wet shirts"],
  same: ["Nhiệt độ và độ ẩm tương tự", "Similar heat and humidity"],
  wind: ["Gió thổi qua vải", "Airflow across fabric"],
  evaporate: ["Nước bay hơi", "Evaporation"],
  carry: ["Hơi ẩm theo gió", "Air carries moisture"],
  dry: ["Cùng thời gian phơi", "Same drying time"],
};
function read(t, prev, _meaning, continuous) {
  if (
    !continuous &&
    !/áo.*(?:gió|ướt|khô)|quần áo.*phơi|wet shirts|wind.*clothes/.test(t) &&
    !(prev && /gió|độ ẩm|vải|áo|wind|fabric|air|humidity/.test(t))
  )
    return;
  if (/không có gió|không phơi|no wind/.test(t)) return;
  const action =
    continuous &&
    /phân tử|hơi nước|độ ẩm|bề mặt|molecules/.test(t) &&
    !/gió|wind/.test(t)
      ? "evaporate"
      : /nhanh hơn|khô hơn|faster/.test(t) && !(continuous && t.includes("?"))
        ? "dry"
        : /đưa|ra xa|carr/.test(t)
          ? "carry"
          : /bay hơi|evapora/.test(t)
            ? "evaporate"
            : /nhiệt độ|temperature/.test(t)
              ? "same"
              : /gió|wind/.test(t)
                ? "wind"
                : "wet";
  const from = prev?.to ?? 0;
  return {
    action,
    from,
    to: Math.max(
      from,
      { wet: 0, same: 0, wind: 0.1, evaporate: 0.32, carry: 0.54, dry: 1 }[
        action
      ],
    ),
  };
}
export function drying(s, t, windy) {
  const u = s.from + (s.to - s.from) * ease(t);
  return {
    wind: windy && !["wet", "same"].includes(s.action),
    moisture: 1 - (windy ? 0.93 : 0.4) * u,
  };
}
function paint(c, s, t, time, g) {
  const single = ["evaporate", "carry"].includes(s.action);
  for (const side of single ? [0] : [-1, 1]) {
    const { wind, moisture } = drying(s, t, side >= 0);
    at(c, g.v ? 0 : side * 211, g.v ? side * 169 : 0, 1, () => {
      const hue = wind ? p.abyss : p.ink;
      shape(c, "M-186 -94Q0 -81 186 -94", null, p.wood, 4);
      const drift = wind
        ? 19 + 14 * Math.sin(time * 4)
        : 1.8 * Math.sin(time * 2);
      const mid = drift * 0.35;
      const shirt = `M-53 -87L-119 -52L-98 -8L-68 -22Q${mid - 64} 40 ${drift - 67} 119Q${drift} 131 ${drift + 67} 119Q${mid + 64} 40 68 -22L98 -8L119 -52L53 -87H29Q0 -49 -29 -87Z`;
      shape(c, shirt, p.cloud, p.ink, 3);
      c.save();
      c.globalAlpha = moisture;
      shape(c, shirt, p.shallows, null);
      c.restore();
      shape(
        c,
        `M-30 -81Q1 -38 30 -81M${drift - 61} 110Q${drift} 121 ${drift + 61} 110`,
        null,
        p.deep,
        2,
      );
      for (let x of [-47, 47]) box(c, x - 6, -99, 12, 25, p.honey, 3);
      for (let j = 0; j < 6; j++) {
        const u = (time * 0.52 + j * 0.157) % 1;
        const x = -38 + j * 15 + drift * 0.55,
          y = 16 + 34 * Math.sin(j * 8);
        at(c, x, y, moisture, () =>
          shape(c, "M0 -12Q-14 6 0 8Q14 6 0 -12Z", p.deep, null),
        );
        if (!["evaporate", "carry", "dry"].includes(s.action)) continue;
        c.save();
        c.globalAlpha = Math.sqrt(1 - u) * Math.min(1, moisture * 2);
        at(
          c,
          x + u * (wind && s.action !== "evaporate" ? 144 : 10),
          y - 92 * u,
          1,
          () => shape(c, "M0 0q8 -6 0 -13t0 -14", null, p.abyss, 3),
        );
        c.restore();
      }
      if (wind) {
        for (let j = 0; j < 3; j++) {
          let x = -190 + ((time * 115 + j * 81) % 282),
            y = 15 + j * 34;
          shape(
            c,
            `M${x} ${y}q34 -14 79 0m-12 -13l12 13l-18 4`,
            null,
            p.abyss,
            3,
          );
        }
      }
      if (!single && !["wet", "same"].includes(s.action)) {
        box(c, -99, -153, 198, 40, hue, 11);
        c.font = "bold 23px " + bible.type.family;
        c.fillStyle = p.cloud;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(
          s.locale === "en"
            ? wind
              ? "Breezy"
              : "Still air"
            : wind
              ? "Có gió"
              : "Lặng gió",
          0,
          -133,
        );
      }
    });
  }
}
export const laundry = panel("laundry", 1, labels, read, paint, {
  size: (s, g) =>
    ["evaporate", "carry"].includes(s.action)
      ? [430, 328]
      : g.v
        ? [420, 670]
        : [840, 330],
  background(s, g) {
    const y = g.h * 0.988,
      b = backdrop(g, y, true);
    return (c, t, time) => {
      c.drawImage(b, 0, 0);
      sky(c, g, y, time);
    };
  },
});
