import { chronology, dateSeries, milestone } from "./chronology.js";
import { studies } from "./studies.js";
import { focus } from "./focus.js";
import { orbit } from "./orbit.js";
import { forest } from "./forest.js";
import { paddy } from "./paddy.js";
import { aquifer } from "./aquifer.js";
import { rainbow } from "./rainbow.js";
import { oil } from "./oil.js";
import { fingers } from "./fingers.js";
import { laundry } from "./laundry.js";
import { milling } from "./milling.js";
import { gecko } from "./gecko.js";
import { z } from "zod";
import { growth } from "./growth.js";
import { gills } from "./gills.js";
import { colony } from "./colony.js";
import { posesFor, motionEvent } from "./mechanics.js";

const families = [
  studies,
  orbit,
  forest,
  gecko,
  milling,
  laundry,
  fingers,
  oil,
  rainbow,
  aquifer,
  paddy,
  colony,
  gills,
  growth,
  focus,
];
const table = new Map([...families, chronology].map((f) => [f.kind, f]));
const common = z.object({
  kind: z.string(),
  version: z.number().int().positive(),
  locale: z.enum(["vi", "en"]),
  safeBottom: z.number().min(0).max(12),
  action: z.string().min(1),
  from: z.number().finite(),
  to: z.number().finite(),
});
export const family = (spec) => table.get(spec?.kind);
// In a single-subject article, carry a supported illustration through ellipsis.
// Never borrow a subject for arbitrary notes, named actors or negated entities.
export function storyContext(shots, o) {
  if (!o.story) return;
  if (o.story.notes) {
    const series = dateSeries(shots, o);
    return series ? { series } : undefined;
  }
  const texts = shots.map((s) => s.text.toLowerCase().normalize());
  const options = families
    .filter((f) => f !== studies && f !== focus)
    .map((f) => ({
      family: f,
      hits:
        texts.filter((t) => f.read(t, null)).length +
        texts.filter((t) => f.read(t, {})).length * 0.4,
    }));
  for (const [pattern, kind] of [
    [/solar eclipse|nhật thực/, "solar"],
    [/fixed pulley|ròng rọc cố định/, "pulley"],
  ])
    if (pattern.test(o.story.topic.toLowerCase())) return { diagram: kind };
  const [first, second] = options.sort((a, b) => b.hits - a.hits);
  if (first.hits >= Math.max(3, texts.length * 0.22, second.hits * 2))
    return first;
}
export function directChapter(s, previous, o, meaning, context) {
  if (s.people.length) return;
  const t = s.text.toLowerCase().normalize();
  // Prefer an explicit change of topic over a reference to the last scene.
  // Reapply context only to the chosen family to preserve its running state.
  const prior = family(previous);
  const dated =
    context?.series && s.target === "excerpt"
      ? milestone(context.series, s.sourceIndex)
      : null;
  const f = dated
    ? chronology
    : (context?.family ??
      (meaning?.scope === "limited"
        ? focus
        : (families.find((item) => item.read(t, null, meaning)) ?? prior)));
  if (!f) return;
  const before = previous?.kind === f.kind ? previous : null;
  const selected = dated || f.read(t, before, meaning, !!context?.family);
  if (!selected) return;
  if (
    meaning?.entities.length &&
    meaning.entities.every((e) => e.absent) &&
    !selected.hypothesis &&
    !(f === forest && selected.action === "bare")
  )
    return;
  const spec = {
    ...selected,
    kind: f.kind,
    version: f.version,
    locale: o.language === "en" ? "en" : "vi",
    safeBottom: o.safeBottom || 0,
  };
  common.parse(spec);
  f.schema.parse(spec);
  const subject = f.subject(spec);
  delete s.exhibit;
  Object.assign(s, {
    place: f.place || "village_yard",
    target: "lesson",
    camera: "wide",
    goal: spec.action,
    lesson: spec,
    pond: { duck: false, fish: false },
    comparison: null,
    assets: f.assets?.(spec) || [],
    generated: [],
    warning: spec.warning || "",
    confidence: 0.88,
  });
  for (const b of s.beats)
    Object.assign(b, {
      subject,
      intent: spec.action,
      target: spec.kind,
      place: s.place,
    });
  return spec;
}
export function poseAt(spec, g, t) {
  return family(spec)?.poses?.(spec, g, t) ?? posesFor(spec, g, t);
}
export function eventsFor(s, frames) {
  const f = family(s.lesson);
  if (!f) return motionEvent(s, frames);
  const m = s.lesson;
  return s.graph.nodes
    .filter((n) => f.active?.(n, m) ?? n.id === f.subject(m))
    .map((n) => ({
      version: m.kind + "-" + m.version,
      instance: n.id,
      action: m.action,
      sourceBeat: s.beats[0].id,
      start: 0,
      end: frames,
      initialState: m.from,
      endState: m.to,
      anchor: n.parent || n.id,
    }));
}
export async function prepareChapter(spec, g) {
  const f = family(spec);
  f.schema.parse(spec);
  for (let i = 0; i <= 8; i++) g.snapshot(i / 8, poseAt(spec, g, i / 8));
  return f.prepare(spec, g);
}
