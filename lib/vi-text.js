// Keep original Unicode offsets in the editor. Only the spoken copy is expanded.
const names = {
  "TP.": "thành phố",
  "TP.HCM": "thành phố Hồ Chí Minh",
  TPHCM: "thành phố Hồ Chí Minh",
  "TS.": "tiến sĩ",
  "GS.": "giáo sư",
  "PGS.": "phó giáo sư",
  "PGS.TS.": "phó giáo sư tiến sĩ",
  "PGS.TS": "phó giáo sư tiến sĩ",
  "ThS.": "thạc sĩ",
  "BS.": "bác sĩ",
  VN: "Việt Nam",
  "VD.": "ví dụ",
  THCS: "trung học cơ sở",
  THPT: "trung học phổ thông",
  "CO₂": "xê ô hai",
  CO2: "xê ô hai",
  "O₂": "ô xi",
  O2: "ô xi",
  "H₂O": "hát hai ô",
  H2O: "hát hai ô",
  "CH₄": "xê hát bốn",
  CH4: "xê hát bốn",
  "N₂": "en hai",
  N2: "en hai",
  "O₃": "ô dôn",
  O3: "ô dôn",
  ADN: "a đê en",
  DNA: "đi en ây",
  ARN: "a e rờ en",
  pH: "pê hát",
  UV: "u vê",
  GPS: "gi pi ét",
  AI: "ây ai",
  NASA: "na sa",
  LED: "lét",
  Einstein: "Anh xtanh",
  Newton: "Niu tơn",
  Darwin: "Đác uyn",
  Galileo: "Ga li lê ô",
  Celsius: "Xen xi út",
  Fahrenheit: "Pha ren hai",
  Shinkansen: "Sin can sen",
  laser: "la de",
  photon: "phô tôn",
  electron: "ê léc trôn",
  proton: "pờ rô tôn",
  oxygen: "ô xi",
  oxy: "ô xi",
  "ô xy": "ô xi",
  "ô-xi": "ô xi",
  "pít-tông": "pít tông",
};
const units = {
  "°C": "độ xê",
  "°F": "độ ép",
  "°": "độ",
  "%": "phần trăm",
  "‰": "phần nghìn",
  "km/h": "ki lô mét trên giờ",
  "m/s²": "mét trên giây bình phương",
  "m/s2": "mét trên giây bình phương",
  "m/s": "mét trên giây",
  "km/s": "ki lô mét trên giây",
  "mg/L": "mi li gam trên lít",
  "g/cm³": "gam trên xăng ti mét khối",
  "kg/m³": "ki lô gam trên mét khối",
  km: "ki lô mét",
  m: "mét",
  cm: "xăng ti mét",
  mm: "mi li mét",
  µm: "mi crô mét",
  μm: "mi crô mét",
  nm: "na nô mét",
  kg: "ki lô gam",
  g: "gam",
  mg: "mi li gam",
  µg: "mi crô gam",
  μg: "mi crô gam",
  ml: "mi li lít",
  mL: "mi li lít",
  L: "lít",
  l: "lít",
  "km²": "ki lô mét vuông",
  "cm²": "xăng ti mét vuông",
  "cm³": "xăng ti mét khối",
  "m²": "mét vuông",
  "m³": "mét khối",
  ha: "héc ta",
  ms: "mi li giây",
  s: "giây",
  h: "giờ",
  Hz: "héc",
  kHz: "ki lô héc",
  MHz: "mê ga héc",
  GHz: "gi ga héc",
  V: "vôn",
  mV: "mi li vôn",
  A: "am pe",
  mA: "mi li am pe",
  W: "oát",
  kW: "ki lô oát",
  kWh: "ki lô oát giờ",
  MW: "mê ga oát",
  Pa: "pát can",
  kPa: "ki lô pát can",
  hPa: "héc tô pát can",
  atm: "át mốt phe",
  dB: "đề xi ben",
  J: "jun",
  N: "niu tơn",
};
// Accept common plain-text spellings (m3, m^3, m/s2) as well.
for (const [unit, reading] of Object.entries(units)) {
  const exponent = unit.endsWith("²") ? "2" : unit.endsWith("³") ? "3" : null;
  if (exponent)
    for (const symbol of ["", "^"])
      units[unit.slice(0, -1) + symbol + exponent] = reading;
}
function alternatives(map) {
  return Object.keys(map)
    .filter((x) => x.trim())
    .sort((a, b) => b.length - a.length)
    .map((x) => x.replace(/[.*+?^{}$()|[\]\\]/g, "\\$&"))
    .join("|");
}
const measurement = new RegExp(
  "(\\d)[ \\t\\u00a0\\u202f]*(" + alternatives(units) + ")(?![\\p{L}\\p{N}/])",
  "gu",
);
const boundary = (map) =>
  new RegExp(
    "(?<![\\p{L}\\p{N}])(?:" + alternatives(map) + ")(?![\\p{L}\\p{N}])",
    "gu",
  );
const defaults = boundary(names);
const range = new RegExp(
  "(\\d(?:\\s*(?:" + alternatives(units) + "))?)\\s*[-–—]\\s*(?=[−-]?\\d)",
  "gu",
);

// Avoid a shot cut inside a quantity or a user-specified pronunciation.
// A period that belongs to a title (TS. An) is not a sentence ending.
export function speechJoins(script, dictionary) {
  const joins = new Set();
  const terms = Object.keys(dictionary).length
    ? boundary({ ...names, ...dictionary })
    : defaults;
  for (const pattern of [terms, measurement]) {
    for (const match of script.matchAll(pattern)) {
      const end = match.index + match[0].length;
      for (let i = match.index + 1; i < end; i++) joins.add(i);
      if (match[0].endsWith(".") && /^[ \t]+\S/u.test(script.slice(end))) {
        joins.add(end);
        joins.add(end + script.slice(end).match(/^[ \t]+/u)[0].length);
      }
    }
  }
  return joins;
}
const digits = "không một hai ba bốn năm sáu bảy tám chín".split(" ");
const scales = ["", "nghìn", "triệu", "tỷ", "nghìn tỷ", "triệu tỷ"];
function triple(n, pad) {
  const h = Math.floor(n / 100),
    t = Math.floor(n / 10) % 10,
    u = n % 10,
    out = [];
  if (h || pad) out.push(digits[h], "trăm");
  if (t > 1) out.push(digits[t], "mươi");
  else if (t) out.push("mười");
  else if (u && (pad || h)) out.push("lẻ");
  if (u) out.push(t > 1 && u === 1 ? "mốt" : t && u === 5 ? "lăm" : digits[u]);
  return out.join(" ");
}
function cardinal(s) {
  if (s === "0") return digits[0];
  if (s.startsWith("0") || s.length > 18)
    return [...s].map((x) => digits[x]).join(" ");
  const groups = [];
  for (let i = s.length, k = 0; i > 0; i -= 3, k++) {
    const v = Number(s.slice(Math.max(i - 3, 0), i));
    if (v) groups.unshift((triple(v, i > 3) + " " + scales[k]).trim());
  }
  return groups.join(" ");
}
export function normalizeVi(text, dictionary = {}) {
  const hasCustom = Object.keys(dictionary).some((x) => x.trim());
  const map = hasCustom ? { ...names, ...dictionary } : names;
  // One pass so a custom reading is not itself interpreted as another key.
  return text
    .replace(hasCustom ? boundary(map) : defaults, (k) => map[k])
    .replace(
      /(?<!\d)(\d{1,2})\/(\d{1,2})\/(\d{4})(?!\d)/gu,
      (_, d, m, y) => +d + " tháng " + +m + " năm " + y,
    )
    .replace(
      /(?<!\d)(\d{1,2}):(\d\d)(?::(\d\d))?(?!\d)/gu,
      (_, h, m, s) =>
        +h +
        " giờ" +
        (+m ? " " + +m + " phút" : "") +
        (+s ? " " + +s + " giây" : ""),
    )
    .replace(/(?<!\d)(\d+)\s*\/\s*(\d+)(?!\d)/gu, "$1 phần $2")
    .replace(range, "$1 đến ")
    .replace(/(?<![\p{L}\d])[-−]\s*(?=\d)/gu, "âm ")
    .replace(
      /(?<![\p{N}.,])([1-9]\d{0,2}(?:[. \u00a0\u202f]\d{3})+)(?!\d)/gu,
      (x) => x.replace(/\D/g, ""),
    )
    .replace(/(?<=\d)\s*[×x]\s*(?=\d)/gu, " nhân ")
    .replace(/(?<=\d)\s*±\s*(?=\d)/gu, " cộng trừ ")
    .replace(
      /(\d+)(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gu,
      (_, a, sign, b) =>
        a +
        " mũ " +
        (sign ? "âm " : "") +
        [...b].map((x) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(x)).join(""),
    )
    .replace(/(\d)\s*°\s*([CF])(?!\p{L})/gu, "$1°$2")
    .replace(measurement, (_, d, u) => d + " " + units[u])
    .replace(/(\d+)[.,](\d+)/gu, (_, a, b) => a + " phẩy " + [...b].join(" "));
}
export function viNumbers(text) {
  return text.replace(/(?<![\p{L}\d])\d+(?![\p{L}\d])/gu, cardinal);
}
