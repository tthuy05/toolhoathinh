const names = {
  "TP.": "thành phố",
  "TP.HCM": "thành phố Hồ Chí Minh",
  "TS.": "tiến sĩ",
  "GS.": "giáo sư",
  "PGS.": "phó giáo sư",
  VN: "Việt Nam",
  "VD.": "ví dụ",
  THCS: "trung học cơ sở",
};
const units = {
  "°C": "độ xê",
  "%": "phần trăm",
  km: "ki lô mét",
  m: "mét",
  cm: "xăng ti mét",
  mm: "mi li mét",
  kg: "ki lô gam",
  g: "gam",
  ml: "mi li lít",
  "m²": "mét vuông",
  "m³": "mét khối",
  "km/h": "ki lô mét trên giờ",
};
const englishUnits = {
  "°C": "degrees Celsius",
  "%": "percent",
  km: "kilometers",
  m: "meters",
  cm: "centimeters",
  mm: "millimeters",
  kg: "kilograms",
  g: "grams",
  ml: "milliliters",
  "m²": "square meters",
  "m³": "cubic meters",
  "km/h": "kilometers per hour",
};
export function normalize(text, locale = "vi", dictionary = {}) {
  const english = locale === "en";
  const map = english ? englishUnits : units;
  // Keep the original text for captions and offsets. Only clean common Markdown
  // notation in the spoken version, retaining question and heading content.
  let out = text
    .normalize()
    .replace(/^#{1,6}\s+/u, "")
    .replace(/\*\*([^*]+)\*\*/gu, "$1")
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/gu, "$1");
  const keys = Object.keys(dictionary)
    .filter((x) => x.trim())
    .sort((a, b) => b.length - a.length);
  if (keys.length) {
    const pattern = keys
      .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|");
    out = out.replace(
      new RegExp("(?<!\\p{L})(?:" + pattern + ")(?!\\p{L})", "gu"),
      (key) => dictionary[key],
    );
  }
  out = english
    ? out
        .replace(
          /\b(Dr|Mr|Ms|Mrs|Prof|St)\.(?=\s|$)/g,
          (_, name) =>
            ({
              Dr: "Doctor",
              Mr: "Mister",
              Ms: "Miz",
              Mrs: "Missus",
              Prof: "Professor",
              St: "Saint",
            })[name],
        )
        .replace(/\be\.g\./g, "for example")
        .replace(/\bi\.e\./g, "that is")
    : out.replace(
        /(?<!\p{L})(TP\.HCM|PGS\.|GS\.|TS\.|TP\.|VN|VD\.|THCS)(?!\p{L})/gu,
        (x) => names[x],
      );
  out = out.replace(
    /(\d+(?:[.,]\d+)?)\s*(km\/h|km|cm|mm|kg|ml|m²|m³|m|g|°C|%)(?!\p{L})/gu,
    (_, d, u) =>
      d +
      " " +
      (english && d === "1" ? map[u].replace(/(?<!u)s(?= |$)/, "") : map[u]),
  );
  out = english
    ? out
        .replace(/(?<=\d),(?=\d{3}\b)/g, "")
        .replace(
          /(\d+)\.(\d+)/gu,
          (_, a, b) => a + " point " + [...b].join(" "),
        )
    : out.replace(
        /(\d+),(\d+)/gu,
        (_, a, b) => a + " phẩy " + [...b].join(" "),
      );
  return out
    .replace(/[“”"]/gu, "")
    .replace(/[:;–—]/gu, ", ")
    .replace(/\s+/gu, " ")
    .trim();
}
// Mask explicit non-narrative lines without changing UTF-16 offsets or EOLs.
export function voiceSource(raw) {
  const notes = [];
  let fence = "";
  const text = raw.replace(/[^\r\n]+/gu, (line, index) => {
    const trimmed = line.trim(),
      match = /^(`{3,}|~{3,})/.exec(trimmed);
    if (!fence && !match && !/^#{1,6}\s+/.test(trimmed)) return line;
    if (match) {
      if (!fence) fence = match[1];
      else if (trimmed.startsWith(fence) && !trimmed.slice(fence.length).trim())
        fence = "";
    }
    notes.push({
      sourceStart: index,
      sourceEnd: index + line.length,
      text: line,
    });
    return " ".repeat(line.length);
  });
  if (fence)
    throw Error(
      "Khối mã chưa được đóng. Kiểm tra dấu phân cách trước khi dựng.",
    );
  return { text, notes };
}
export function narration(raw, locale = "vi", dictionary = {}) {
  const { text: script } = voiceSource(raw);
  const out = [];
  let start = 0;
  const take = (end) => {
    const part = script.slice(start, end),
      text = part.trim();
    if (text) {
      if (
        /^(?:\[?\d{1,2}:\d\d(?::\d\d)?(?:[.,]\d+)?\]?\s*(?:-->|–|[-|:]|$)|\[\d{1,2}:\d\d(?::\d\d)?\]|\[(?:visual|camera|cảnh|âm thanh|sfx)\b)/iu.test(
          text,
        )
      )
        throw Error(
          "Phát hiện mốc thời gian hoặc chỉ dẫn dựng. Ô kịch bản chỉ nhận lời đọc.",
        );
      const sourceStart = start + part.indexOf(text);
      out.push({
        sourceStart,
        sourceEnd: sourceStart + text.length,
        sourceIndex: out.length,
        text,
        spoken: normalize(text, locale, dictionary) || text,
      });
    }
    start = end;
  };
  for (const m of script.matchAll(/[.!?…]+[”"»)]*(?=\s|$)|\r?\n+|\s+/gu)) {
    const end = m.index + m[0].length;
    const prefix = script.slice(start, end);
    if (
      (locale === "en"
        ? /\b(?:Dr|Mr|Ms|Mrs|Prof|St|e\.g|i\.e)\.$/u
        : /(?:TP|TS|PGS|GS|VD)\.$/u
      ).test(prefix)
    )
      continue;
    if (
      /[.!?…\n]/u.test(m[0]) ||
      end - start >= 165 ||
      (end - start > 100 && /[,;:]/u.test(script[m.index - 1]))
    )
      take(end);
  }
  take(script.length);
  return out;
}
