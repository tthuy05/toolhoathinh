import { excluded, absentBefore } from "./context.js";
import { catalog } from "../science/catalog.js";
const token = /[\p{L}\p{M}\p{N}]+/gu;
const aliases = new Map();
let longest = 1;
function add(id, terms, role) {
  for (const name of terms) {
    const key = name.toLowerCase().normalize().match(token)?.join(" ");
    if (!key) continue;
    longest = Math.max(longest, key.split(" ").length);
    aliases.set(key, { id, role });
  }
}
for (const a of catalog)
  add(
    a.id,
    [...a.alias.vi, ...a.alias.en],
    a.family === "animal" ? "actor" : "object",
  );
for (const [id, words, role] of [
  ["water", "nước|water", "material"],
  ["props/soil_layer", "hạt đất|soil particles|soil particle", "object"],
  ["arrow", "mũi tên|arrow|arrows", "component"],
  ["fabric", "vải|mặt vải|fabric|cloth", "material"],
  ["plant", "cây non|young plant|seedling", "object"],
  ["air", "không khí|air", "material"],
  ["wind", "gió|wind", "cause"],
  ["sunlight", "ánh sáng mặt trời|sunlight", "cause"],
  ["pond", "ao|pond", "location"],
  ["field", "ruộng lúa|rice field", "location"],
  ["props/book", "quyển sách|cuốn sách|sách|book", "object"],
  ["animals/duck", "duck|ducks|vịt|vịt trắng", "actor"],
  ["animals/fish_carp", "cá chép|carp", "actor"],
  ["fish", "cá|fish|loài cá", "actor"],
  ["animals/cat", "cats", "actor"],
  ["animals/dog", "dogs", "actor"],
  ["whale", "whales", "actor"],
  ["bird", "birds", "actor"],
  ["bee", "loài ong", "actor"],
  ["gecko", "geckos", "actor"],
  ["butterfly", "butterflies", "actor"],
  ["apple", "apples", "object"],
  ["ocean", "biển|đại dương|ocean|sea", "location"],
  ["rock", "hòn đá|viên đá|stone|rock|pebble", "object"],
  ["earth", "trái đất|earth", "object"],
  ["moon", "mặt trăng|moons|moon", "object"],
  ["leaf", "lá|leaves|leaf", "component"],
  ["gills", "mang cá|nắp mang|gills", "component"],
  ["roots", "rễ|rễ cây|root|roots", "component"],
  ["xylem", "mạch gỗ|xylem", "component"],
  ["feather", "lông vũ|lông vịt|feathers", "component"],
  ["stem", "thân cây|stem", "component"],
  ["person", "cá nhân|individual", "reference"],
  ["body", "cơ thể|body", "component"],
  ["feather", "lông tơ|lông ngoài", "component"],
  ["energy", "năng lượng|energy", "object"],
  ["electricity", "điện|electricity", "object"],
  ["building", "nhà máy|factory", "location"],
])
  add(id, words.split("|"), role);
const numbers = {
  một: 1,
  one: 1,
  hai: 2,
  two: 2,
  ba: 3,
  three: 3,
  bốn: 4,
  four: 4,
  năm: 5,
  five: 5,
  sáu: 6,
  six: 6,
};
const rules = {
  question: /\?|tại sao|vì sao|\b(?:why|how|what)\b/,
  hypothetical:
    /giả (?:sử|định)|hãy hình dung|nếu .*?(?:có hai|không có|không còn|biến mất|ngừng|tan chảy|không phát minh)|\bwhat if\b|imagine/,
  conditional: /(?:^|\s)nếu |(?:^|\s)khi |\bif\b|\bwhen\b/,
  compare:
    /so sánh|trong khi|khác nhau|ngược lại|nhỏ hơn|compare|whereas|unlike/,
  cause: /vì vậy|bởi vì|nhờ|góp phần|giúp|do đó|nên |because|therefore|helps/,
  process:
    /đầu tiên|trước hết|tiếp theo|sau đó|cuối cùng|rồi |first|then|finally/,
  cycle: /chu (?:trình|kỳ)|vòng tuần hoàn|cycle/,
  structure: /cấu tạo|bộ phận|mặt cắt|lớp |cấu trúc|structure|layer|section/,
  transition: /bây giờ|lúc này|sau một|một lúc|meanwhile|later/,
  observe: /quan sát|nhìn|theo dõi|look at|observe/,
  conclusion: /tóm lại|kết luận|to sum up|in conclusion/,
  uncertain: /có thể|chưa rõ|giả thuyết|might|may be|unclear/,
};
const verbs = {
  give: "đưa sách|đưa cho|trao|gives?|hands? over",
  put_down:
    "đặt|để xuống|puts? (?:the book |it )?down|sets? (?:the book |it )?down",
  pick_up: "nhặt|cầm lên|picks? up",
  stop: "ngừng|dừng|stops?",
  turn: "quay đầu|đổi hướng|turns? around",
  sink: "chìm|sinks?",
  float: "nổi|floats?|afloat",
  swim: "bơi|swims?",
  paddle: "chèo|đạp nước|paddles?|paddling",
  move: "di chuyển|đi vào|đi ra|moves?",
  up: "đi lên|lên cao|lên lá|rises?|travels up",
  down: "rơi|hạ xuống|falls?",
  uptake: "hút nước|hấp thụ|absorb[sd]?",
  evaporate: "bay hơi|thoát hơi nước|evaporates?",
  heat: "nóng lên|heats? up",
  cool: "nguội|cools?",
  change: "đổi màu|changes? colou?r",
  hold: "cầm|giữ|holds?",
  walk: "bước|đi tới|walks?",
  run: "chạy|runs?",
  split: "tách|cắt|splits?",
  rest: "đứng yên|đứng lại|stays? still",
};
const actions = Object.entries(verbs).map(([id, re]) => [
  id,
  new RegExp("(?<!\\p{L})(?:" + re + ")(?!\\p{L})", "iu"),
]);
const polarity =
  /(?:không|chưa|chẳng|đừng|not|never|no longer|n['’]t)\s+(?:(?:cần|hề|còn|phải|được|thể|ever|really)\s+){0,2}$/iu;
export function denied(text, re) {
  const match = re.exec(text);
  return !!(match && polarity.test(text.slice(0, match.index)));
}
export function mentions(part) {
  const words = Array.from(part.text.matchAll(token), (m) => ({
    key: m[0].toLowerCase().normalize(),
    at: m.index,
    end: m.index + m[0].length,
  }));
  const list = [];
  for (let i = 0; i < words.length; i++) {
    for (let n = Math.min(longest, words.length - i); n > 0; n--) {
      const w = words.slice(i, i + n),
        key = w.map((q) => q.key).join(" "),
        found = aliases.get(key);
      if (!found) continue;
      const start = w[0].at,
        end = w.at(-1).end,
        quote = part.text.slice(start, end);
      if (/[.!?;,\n]/.test(quote)) continue;
      const prefix = part.text.slice(0, start).normalize().toLowerCase();
      if (excluded(key, prefix, part.text.slice(end).normalize().toLowerCase()))
        continue;
      const quantity = prefix.match(
        /(?:^|\s)(một|one|hai|two|ba|three|bốn|four|năm|five|sáu|six|\d{1,3})\s+(?:(?:con|chú|cái|chiếc|white|small|nhỏ)\s+)?$/u,
      )?.[1];
      const negative = absentBefore(prefix);
      const futureOrPastRain =
        found.id === "effects/rain" &&
        /(?:sau|trước|sắp có|sắp|before|after)\s+(?:(?:cơn|trận|the|a)\s+)?$/u.test(
          prefix,
        );
      const viewer =
        found.id === "person" &&
        /^\s+(?:quan sát\s+)?(?:có thể )?(?:nhìn )?thấy(?!\p{L})/u.test(
          part.text.slice(end).toLowerCase(),
        );
      const role = futureOrPastRain
        ? "time"
        : viewer
          ? "viewpoint"
          : /(?:tới|đến|cho|toward|towards|into)\s+$/u.test(prefix)
            ? "target"
            : found.role;
      list.push({
        ...found,
        role,
        text: quote,
        sourceStart: part.sourceStart + start,
        sourceEnd: part.sourceStart + end,
        absent: negative,
        ...(quantity
          ? { quantity: numbers[quantity] ?? Number(quantity) }
          : {}),
      });
      i += n - 1;
      break;
    }
  }
  return list;
}
export function analyze(parts) {
  let last = null;
  return parts.map((p) => {
    const t = p.text.normalize().toLowerCase();
    const entities = mentions(p),
      intents = Object.keys(rules).filter((k) => rules[k].test(t));
    const scope =
      /không phải (?:tất cả|mọi)|không phải .* nào cũng|not (?:all|every)/.test(
        t,
      )
        ? "limited"
        : "ordinary";
    const verbs = actions
      .flatMap(([action, re]) => {
        const m = re.exec(t);
        if (!m) return [];
        return [{ action, at: m.index, negated: denied(t, re) }];
      })
      .sort((a, b) => a.at - b.at)
      .map(({ at, ...v }) => v);
    if (verbs.length) intents.push("action");
    if (!intents.length) intents.push("introduce");
    const pronoun =
      /(?:^|[, ]+)(?:nó|chúng|con vật này|it|they|its|their|this animal)(?!\p{L})/u.test(
        t,
      );
    const ref =
      pronoun && last ? { id: last.id, sourceStart: last.sourceStart } : null;
    const present = entities.filter((e) => !e.absent);
    const subject =
      present.find((e) => e.role === "actor") ??
      present.find((e) => e.role === "object");
    if (subject) last = subject;
    else if (!pronoun) last = null;
    return {
      entities,
      reference: ref,
      scope,
      verbs,
      intents,
      subject: subject?.id || ref?.id || present[0]?.id || null,
    };
  });
}
