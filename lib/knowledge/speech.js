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
export function normalize(text) {
  return text
    .normalize()
    .replace(
      /(?<!\p{L})(TP\.HCM|PGS\.|GS\.|TS\.|TP\.|VN|VD\.|THCS)(?!\p{L})/gu,
      (x) => names[x],
    )
    .replace(
      /(\d)\s*(km\/h|km|cm|mm|kg|ml|m²|m³|m|g|°C|%)(?!\p{L})/gu,
      (_, d, u) => d + " " + units[u],
    )
    .replace(/(\d+),(\d+)/gu, (_, a, b) => a + " phẩy " + [...b].join(" "))
    .replace(/[“”"]/gu, "")
    .replace(/[:;–—]/gu, ", ")
    .replace(/\s+/gu, " ")
    .trim();
}
export function narration(script) {
  const out = [];
  let start = 0;
  const take = (end) => {
    const part = script.slice(start, end),
      text = part.trim();
    if (text) {
      const sourceStart = start + part.indexOf(text);
      out.push({
        sourceStart,
        sourceEnd: sourceStart + text.length,
        sourceIndex: out.length,
        text,
        spoken: normalize(text) || text,
      });
    }
    start = end;
  };
  for (const m of script.matchAll(/[.!?…]+[”"»)]*(?=\s|$)|\r?\n+|\s+/gu)) {
    const end = m.index + m[0].length;
    if (/(?:TP|TS|PGS|GS|VD)\.$/u.test(script.slice(start, end))) continue;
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
