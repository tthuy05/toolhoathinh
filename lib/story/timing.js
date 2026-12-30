import { normalize } from "../knowledge/speech.js";
import { count } from "./evidence.js";
import { narrators } from "../voice-model.js";
const digit = "không một hai ba bốn năm sáu bảy tám chín".split(" ");
export function spokenNumbers(text, language) {
  if (language === "en")
    return text
      .replace(/\bCO(?:₂|2)(?!\p{L})/gu, "C O two")
      .replace(/\bO(?:₂|2)(?!\p{L})/gu, "O two");
  return text
    .replace(/\bCO(?:₂|2)(?!\p{L})/gu, "xê ô hai")
    .replace(/\bO(?:₂|2)(?!\p{L})/gu, "ô xy")
    .replace(/(?<![\p{L}\d.,])([1-9]\d?)(?![\p{L}\d]|[.,]\d)/gu, (_, v) => {
      const tens = Math.floor(+v / 10),
        ones = +v % 10;
      return !tens
        ? digit[ones]
        : (tens > 1 ? digit[tens] + " mươi" : "mười") +
            (!ones
              ? ""
              : " " +
                (ones === 1 && tens > 1
                  ? "mốt"
                  : ones === 5
                    ? "lăm"
                    : digit[ones]));
    });
}
// A pause can refine an estimated boundary, but it cannot identify a spoken word.
function alignPauses(cues, beats, raw, sync, fps) {
  if (!raw?.length) return "estimated";
  let changes = 0;
  const radius = Math.floor(fps * 0.27),
    half = Math.round(sync.sampleRate * 0.021);
  for (const parts of [cues, beats])
    for (let i = 1; i < parts.length; i++) {
      const left = parts[i - 1],
        right = parts[i],
        target = right.from;
      let best = Infinity,
        at = target;
      for (
        let f = Math.max(left.from + 3, target - radius);
        f <= Math.min(right.end - 3, target + radius);
        f++
      ) {
        const mid = Math.round((f / fps) * sync.sampleRate) - sync.lead;
        if (mid < half || mid + half >= raw.length) continue;
        let sum = 0;
        for (let j = mid - half; j < mid + half; j++) sum += raw[j] ** 2;
        const rms = Math.sqrt(sum / (half * 2));
        const cost = rms + Math.abs(target - f) * 12;
        if (rms < 220 && cost < best) {
          best = cost;
          at = f;
        }
      }
      if (at !== target) {
        left.end = right.from = at;
        changes++;
      }
    }
  return changes ? "pauses" : "estimated";
}
export function alignSpeech(s, cues, phones, sync, frames, o, raw) {
  const bounds = phones.flatMap((p, i) => {
    const next = phones[i + 1];
    return next &&
      (p.phone === " " || (/^[.!?]$/.test(p.phone) && next.phone !== " "))
      ? [Math.round(((next.start + sync.lead) * o.fps) / sync.sampleRate)]
      : [];
  });
  if (bounds.length !== count(s.spoken) - 1 || !bounds.length)
    return alignPauses(cues, s.beats, raw, sync, o.fps);
  const apply = (pieces, field) => {
    let prefix = "",
      from = 0;
    return pieces.map((item, i) => {
      prefix = (prefix + " " + item[field]).trim();
      const n = count(
        spokenNumbers(
          normalize(prefix, o.language, o.pronunciation),
          o.language,
        ),
      );
      const end = i === pieces.length - 1 ? frames : bounds[n - 1];
      const row = { from, end };
      from = end;
      return row;
    });
  };
  const parts = apply(cues, "line"),
    beats = apply(s.beats, "text");
  if ([...parts, ...beats].some((x) => !(x.end > x.from && x.end <= frames)))
    return "estimated";
  for (const [i, t] of parts.entries()) Object.assign(cues[i], t);
  for (const [i, t] of beats.entries()) Object.assign(s.beats[i], t);
  return "phones";
}
export async function fitSpeech(rows, o, utterance, cache, progress) {
  const rate = narrators[o.language].sampleRate,
    target = Math.min(298, Math.max(92, o.story.seconds));
  const passes = [];
  let scale = 1;
  for (let pass = 0; pass < 3; pass++) {
    let duration = 0;
    for (const [i, { s }] of rows.entries()) {
      progress({
        stage: "Đo nhịp lời dẫn",
        index: i + 1,
        total: rows.length,
        percent: 0,
      });
      const speed = Math.min(
        210,
        Math.max(100, Math.round(s.story.rate * scale)),
      );
      const { raw } = await utterance(s, { ...o, rate: speed }, cache, {});
      s.story.actualRate = speed;
      duration +=
        Math.ceil(
          (Math.max(0.65, raw.length / rate + 0.14) + s.extra) * o.fps,
        ) / o.fps;
    }
    passes.push(duration);
    if (
      duration >= 90 &&
      duration <= 300 &&
      Math.abs(duration - target) <= Math.max(3, target * 0.045)
    )
      return passes;
    if (duration < target && target - duration <= rows.length * 0.18) {
      for (const { s } of rows) s.extra += (target - duration) / rows.length;
      return passes;
    }
    const adjusted = Math.min(
      1.32,
      Math.max(0.76, scale * Math.pow(duration / target, 0.92)),
    );
    if (Math.abs(adjusted - scale) < 0.008) break;
    scale = adjusted;
  }
  const duration = passes.at(-1);
  if (
    duration < 90 ||
    duration > 300 ||
    Math.abs(duration - target) > target * 0.12
  )
    throw Error(
      "Lời đọc thực tế " +
        duration.toFixed(1) +
        " giây. Cần điều chỉnh lượng tư liệu cho mục tiêu " +
        target +
        " giây.",
    );
  return passes;
}
