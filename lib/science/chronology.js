import { z } from "zod";
import { panel } from "./panel.js";
import { box, oval, p, bible } from "./style.js";
import { ease } from "./layout.js";
const year = (text) =>
  Number(/(?:^|[ ,])(?:năm |in |by )?(\d{3,4})(?:[, .]|$)/iu.exec(text)?.[1]);
// Only use explicit dates, in chronological order. Avoid mistaking quantities for years.
export function dateSeries(shots, o) {
  if (
    o.story.style !== "timeline" &&
    !/lịch sử|history|qua thời gian|over time/iu.test(o.story.topic)
  )
    return;
  const dates = shots.map((s) =>
    /(?:^|[ ,])(?:năm |in |by )\d{3,4}(?:[, .]|$)/iu.test(s.text)
      ? year(s.text)
      : null,
  );
  const list = dates.filter(Boolean);
  if (
    list.length < 3 ||
    list.some((v, i) => v < list[i - 1]) ||
    list[0] === list.at(-1)
  )
    return;
  return { dates, min: list[0], max: list.at(-1) };
}
export function milestone(series, i) {
  const end = series.dates[i];
  if (!end && i !== 0) return;
  const start = series.dates.slice(0, i).filter(Boolean).at(-1) ?? series.min;
  return {
    from: start,
    to: end ?? series.max,
    min: series.min,
    max: series.max,
    action: "year",
  };
}
function paint(c, s, t) {
  const x = (y) => -285 + (570 * (y - s.min)) / (s.max - s.min);
  const at = x(s.from) + (x(s.to) - x(s.from)) * ease(t / 0.8);
  box(c, -285, 22, 570, 8, p.deep, 4);
  box(c, -285, 22, at + 285, 8, p.reed, 4);
  for (let j = 0; j <= 10; j++)
    oval(c, -285 + j * 57, 26, j % 5 ? 5 : 9, j % 5 ? 5 : 9, p.deep);
  oval(c, at, 26, 19, 19, p.sun, p.ink, 4);
  c.font = "bold 32px " + bible.type.family;
  c.textAlign = "center";
  c.fillStyle = p.ink;
  c.fillText(String(s.min), -285, 92);
  c.fillText(String(s.max), 285, 92);
  const label = Math.max(-262, Math.min(262, at));
  box(c, label - 84, -98, 168, 79, p.deep, 20);
  c.fillStyle = p.cloud;
  c.font = "bold 48px " + bible.type.family;
  c.fillText(String(t < 0.4 ? s.from : s.to), label, -44);
}
export const chronology = panel(
  "chronology",
  1,
  { year: ["Dòng thời gian", "Timeline"] },
  () => undefined,
  paint,
  { fields: { min: z.number().int(), max: z.number().int() } },
);
