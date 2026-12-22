import { z } from "zod";
import { plan, settings } from "../plan.js";
import { narrators } from "../voice-model.js";
const script = z.string().max(30000);
const schema = z
  .object({
    options: z.record(z.string(), z.unknown()),
    translation: script.default(""),
    targets: z
      .array(z.enum(["vi-wide", "vi-tall", "en-wide", "en-tall"]))
      .min(1)
      .max(4),
    englishRate: z
      .number()
      .int()
      .min(100)
      .max(240)
      .default(narrators.en.preset.rate),
    englishPronunciation: settings.shape.pronunciation,
    alignment: settings.shape.alignment,
  })
  .strict();

export function variants(body, previous = []) {
  const {
    options,
    targets,
    translation,
    alignment,
    englishRate,
    englishPronunciation,
  } = schema.parse(body);
  if (new Set(targets).size !== targets.length) throw Error("Trùng phiên bản.");
  if (options.language !== "vi" || options.preset !== "knowledge")
    throw Error("Chọn kịch bản gốc tiếng Việt.");
  const base = settings.parse({
    ...options,
    visualSource: undefined,
    alignment: undefined,
  });
  const title = base.title.trim() || base.script.trim().slice(0, 42);
  if (targets.some((t) => t.startsWith("en"))) {
    if (!translation.trim())
      throw Error("Cần bản dịch tiếng Anh để dựng bản Anh.");
    if (translation.trim() === base.script.trim())
      throw Error("Bản dịch trùng nguyên văn kịch bản gốc.");
  }
  let masterId;
  return targets.map((target) => {
    const [language, aspect] = target.split("-"),
      en = language === "en";
    const o = settings.parse({
      ...base,
      language,
      portrait: aspect === "tall",
      script: en ? translation : base.script,
      visualSource: en ? base.script : undefined,
      alignment: en ? alignment : undefined,
      pronunciation: en ? englishPronunciation : base.pronunciation,
      rate: en ? englishRate : base.rate,
      title:
        title.slice(0, 83) +
        " · " +
        language.toUpperCase() +
        " " +
        (aspect === "tall" ? "9×16" : "16×9"),
    });
    const board = plan(o, previous);
    masterId ??= board.master.id;
    if (board.master.id !== masterId)
      throw Error("Các phiên bản khác bản hình gốc.");
    return { o, board, variant: target };
  });
}
export function previewVariants(entries) {
  const b = entries.find((x) => x.board.mapping)?.board || entries[0].board;
  return {
    master: b.master.id,
    warnings: [...new Set(entries.flatMap((x) => x.board.warning))],
    shots: b.shots.map((s, i) => ({
      vi: s.visualText || s.text,
      en: s.visualText ? s.text : undefined,
      id: b.master.visuals[i].id,
      link: b.mapping?.[i],
    })),
  };
}
