import { z } from "zod";
import { catalog } from "../science/catalog.js";
import { resolveVisual } from "../science/factory.js";
const entries = new Map(catalog.map((a) => [a.id, a]));
// The provider may disambiguate only entities already present in this source span.
export function guideOptions(board, index) {
  const s = board.shots[index],
    m = board.concepts[index];
  const subjects = new Set(["keep"]);
  if (["excerpt", "exhibit"].includes(s.target) && !s.visualText)
    for (const e of m.entities) {
      const a = entries.get(e.id);
      if (
        !e.absent &&
        a &&
        a.alias.vi.length &&
        a.alias.vi[0].length > 1 &&
        resolveVisual({ term: a.alias.vi[0] }).id === a.id
      )
        subjects.add(a.id);
    }
  return {
    intent: [...new Set(["keep", ...m.intents])],
    subject: [...subjects],
    camera:
      s.lesson || s.comparison || s.people.length > 2 || s.visualText
        ? [s.camera]
        : ["wide", "push", "pan", "close"],
  };
}
export function validator(choices) {
  return z.strictObject(
    Object.fromEntries(
      Object.entries(choices).map(([k, values]) => [k, z.enum(values)]),
    ),
  );
}
export function applyGuide(board, index, proposal) {
  const s = board.shots[index],
    guide = validator(guideOptions(board, index)).parse(proposal);
  if (guide.subject !== "keep") {
    const a = entries.get(guide.subject),
      term = a.alias.vi[0];
    const exhibit = resolveVisual({ term });
    if (exhibit.id !== guide.subject) throw Error("Chủ thể không hợp lệ");
    s.exhibit = { term, ...exhibit };
    s.target = "exhibit";
    s.warning = "Chỉ minh họa chủ thể đã chọn, cần kiểm tra cơ chế.";
  }
  s.camera = guide.camera;
  s.guide = guide;
}
