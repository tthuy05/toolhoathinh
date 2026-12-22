import { createHash } from "node:crypto";
import { narration, normalize, voiceSource } from "./speech.js";
import { styleId } from "../science/style.js";

const hash = (value) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 24);
export function describeMaster(board) {
  const actors = board.actors.map((a) => [
    a.id,
    a.character_id,
    a.component_revision,
    a.outfit,
  ]);
  const visuals = board.shots.map((s) => {
    const beats = s.beats.map(({ id, intent, subject, target, action }) => ({
      id,
      intent,
      subject,
      target,
      action,
    }));
    const recipe = {
      place: s.place,
      target: s.target,
      subjects: s.people,
      assets: s.assets,
      generated: s.generated.map((a) => a.hash),
      camera: s.camera,
      kind: s.lesson?.kind,
      diagram: s.lesson?.version,
      state:
        s.lesson &&
        Object.fromEntries(
          Object.entries(s.lesson).filter(
            ([key]) => !["locale", "safeBottom", "warning"].includes(key),
          ),
        ),
      motion: s.lesson?.motion || s.lesson?.action,
      range: s.lesson?.action ? [s.lesson.from, s.lesson.to] : undefined,
      action: s.waterAction || s.action,
      pond: s.pond,
      pondCue: s.pondCue,
      exhibit: s.exhibit,
      beats,
    };
    return { id: "v-" + hash(recipe), ...recipe };
  });
  return {
    version: 1,
    id: hash([styleId, board.revision, actors, visuals]),
    styleId,
    revision: board.revision,
    actors,
    visuals,
  };
}
function paragraphs(script, parts) {
  const out = [];
  for (const [i, s] of parts.entries()) {
    if (
      !i ||
      /\n\s*\n/.test(script.slice(parts[i - 1].sourceEnd, s.sourceStart))
    )
      out.push([]);
    out.at(-1).push(s);
  }
  return out;
}
const length = (x) => x.text.length;
// Monotonic cuts favour sentence or clause boundaries. Positions inside words
// are never candidates. Every word and punctuation mark remains in the source.
function split(text, weights, offset = 0) {
  const candidates = Array.from(text.matchAll(/\s+(?=\S)/gu), (m) => {
    const i = m.index + m[0].length;
    const p = text.slice(0, m.index);
    const bonus = /[.!?…][”"]?$/.test(p)
      ? 0
      : /[,;:]$/.test(p) ||
          /^(?:while|but|and|then|whereas|before|after)\b/i.test(text.slice(i))
        ? 0.13
        : 0.32;
    return { i, bonus };
  });
  if (candidates.length < weights.length - 1)
    throw Error("Bản dịch thiếu từ để căn cảnh. Hãy kiểm tra đoạn bị thiếu.");
  const sum = weights.reduce((a, b) => a + b, 0);
  let n = 0,
    idx = 0;
  const cuts = [0];
  for (let j = 0; j < weights.length - 1; j++) {
    n += weights[j];
    const want = (text.length * n) / sum,
      limit = candidates.length - (weights.length - j - 2);
    let best = Infinity,
      chosen;
    for (let k = idx; k < limit; k++) {
      const { i, bonus } = candidates[k];
      const cost = Math.abs(i - want) + bonus * Math.min(170, text.length);
      if (cost < best) {
        best = cost;
        chosen = k;
      }
    }
    cuts.push(candidates[chosen].i);
    idx = chosen + 1;
  }
  return cuts.concat(text.length).map((x) => offset + x);
}
const terms = [
  [/lực đẩy/iu, /buoyan|upward force|pushes? (?:it )?up/i],
  [/trọng lực/iu, /weight|gravity/i],
  [/chiếm chỗ/iu, /displac/i],
  [/lặn/iu, /div(?:e|ing)|underwater/i],
  [/ròng rọc/iu, /pulley/i],
  [/nhật thực/iu, /eclipse/i],
  [/mặt trăng/iu, /moon/i],
  [/vịt/iu, /duck/i],
  [/lông/iu, /feather|down|barb/i],
];
const compare = (src, tgt) => {
  const issues = [];
  for (const name of new Set(
    src.match(
      /(?<!\p{L})\p{Lu}[\p{Ll}\p{M}]+(?: \p{Lu}[\p{Ll}\p{M}]+)+(?!\p{L})/gu,
    ) || [],
  )) {
    if (
      !/^(?:Mặt (?:Trăng|Trời)|Trái Đất|Việt Nam)$/.test(name) &&
      !tgt.includes(name)
    )
      issues.push("tên riêng");
  }
  const numbers = (t) =>
    (
      t.match(
        /\d+(?:[.,]\d+)?(?:\s*(?:cm|km|kg|mm|ml|°C|%|m|g)(?!\p{L}))?/gu,
      ) || []
    )
      .map((n) => n.replace(",", ".").replaceAll(" ", ""))
      .sort()
      .join("|");
  if (numbers(src) !== numbers(tgt)) issues.push("số hoặc đơn vị");
  const neg = /không (?!khí|gian)|chẳng |chưa /iu.test(src);
  if (neg !== /\b(?:not|never|no|without|cannot)\b|n['’]t\b/i.test(tgt))
    issues.push("phủ định");
  const found = terms.filter(([vi]) => vi.test(src));
  const match = found.filter(([, en]) => en.test(tgt)).length;
  if (found.length && !match && !/\b(?:they|its?|their|them|this)\b/i.test(tgt))
    issues.push("thuật ngữ");
  const k = tgt.length / src.length;
  if (k < 0.36 || k > 2.8) issues.push("độ dài");
  return { issues, confidence: issues.length ? 0.48 : match ? 0.94 : 0.73 };
};
export function align(o) {
  const target = narration(o.script, o.language, o.pronunciation);
  if (!o.visualSource) {
    if (o.alignment) throw Error("Thiếu bản hình nguồn.");
    return { source: target };
  }
  if (o.language !== "en")
    throw Error("Chọn tiếng Anh và nhập bản dịch tương ứng.");
  const master = narration(o.visualSource);
  if (!master.length || master.length > 400 || !target.length)
    throw Error("Thiếu kịch bản tương ứng.");
  const clean = voiceSource(o.script).text;
  const a = paragraphs(o.visualSource, master),
    b = paragraphs(o.script, target);
  const warnings = [],
    links = [],
    source = [];
  let spans = [];
  if (o.alignment) {
    const offsets = [0, ...o.alignment, o.script.length];
    if (
      offsets.length !== master.length + 1 ||
      offsets.some(
        (x, i) =>
          i &&
          (x <= offsets[i - 1] ||
            !/\s/.test(o.script[x - 1] + (o.script[x] || " "))),
      )
    )
      throw Error("Mốc căn cảnh phải tăng dần, nằm giữa hai từ và đủ số cảnh.");
    spans = master.map((s, i) => [offsets[i], offsets[i + 1]]);
  } else {
    const grouped = a.length === b.length;
    if (!grouped)
      warnings.push("Khác số đoạn văn, cần kiểm tra căn cảnh tự động.");
    const left = grouped ? a : [master],
      right = grouped ? b : [target];
    for (const [i, rows] of left.entries()) {
      const translations = right[i],
        start = translations[0].sourceStart,
        end = translations.at(-1).sourceEnd;
      const cuts =
        rows.length === translations.length
          ? translations.map((s) => s.sourceStart).concat(end)
          : split(clean.slice(start, end), rows.map(length), start);
      for (let j = 0; j < rows.length; j++) spans.push([cuts[j], cuts[j + 1]]);
    }
  }
  for (const [i, [left, right]] of spans.entries()) {
    const raw = clean.slice(left, right),
      text = raw.trim(),
      sourceStart = left + raw.indexOf(text),
      sourceEnd = sourceStart + text.length;
    if (text !== o.script.slice(sourceStart, sourceEnd))
      throw Error(
        "Có tiêu đề hoặc mã trong đoạn dịch ghép. Hãy căn lại ranh giới đoạn.",
      );
    if (!text || text.length > 400)
      throw Error("Bản dịch quá dài hoặc rỗng ở cảnh " + (i + 1));
    const spoken = normalize(text, "en", o.pronunciation);
    if (!spoken) throw Error("Thiếu lời ở cảnh " + (i + 1));
    source.push({ sourceIndex: i, sourceStart, sourceEnd, text, spoken });
    const peers = target
      .filter((s) => s.sourceEnd > sourceStart && s.sourceStart < sourceEnd)
      .map((s) => s.sourceIndex);
    const { confidence, issues } = compare(master[i].text, text);
    if (issues.length)
      warnings.push(
        "Kiểm tra bản dịch cảnh " + (i + 1) + " – " + issues.join(", ") + ".",
      );
    links.push({
      master: i,
      peers,
      confidence,
      issues,
      method: o.alignment ? "manual" : "estimated",
      sourceStart,
      sourceEnd,
    });
  }
  if (
    source
      .map((s) => s.text)
      .join(" ")
      .replace(/\s+/gu, " ") !== clean.trim().replace(/\s+/gu, " ")
  )
    throw Error("Mất nội dung khi căn cảnh.");
  return { source, warnings, links };
}
export function localize(o, board, pauseAfter) {
  const { source, warnings, links } = align(o);
  const master = board.master;
  if (source.length !== board.shots.length)
    throw Error("Số cảnh không khớp với bản gốc.");
  const shots = board.shots.map((s, i) => {
    const part = source[i],
      cuts = split(part.text, s.beats.map(length), part.sourceStart);
    const beats = s.beats.map((b, j) => ({
      ...b,
      sourceStart: cuts[j],
      sourceEnd: cuts[j + 1],
      text: o.script.slice(cuts[j], cuts[j + 1]),
    }));
    return {
      ...s,
      ...part,
      beats,
      locale: o.language,
      visualText: s.text,
      voice: o.narrator,
      extra: pauseAfter(o, part),
      ...(s.lesson ? { lesson: { ...s.lesson, locale: o.language } } : {}),
    };
  });
  return {
    ...board,
    lang: o.language,
    master,
    shots,
    mapping: links,
    warning: [...board.warning, ...warnings],
  };
}
