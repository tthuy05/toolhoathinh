import { storyRequest, prepare } from "./story/bridge.js";
import { languageOf } from "./knowledge/language.js";
import { knowledge } from "./knowledge/director.js";
import { z } from "zod";
import { createHash } from "node:crypto";
import { neuralIds, narrators, englishId } from "./voice-model.js";
import { canonical, direct, roleNames, vietCatalog } from "./v2/director.js";
export const hash = (o) =>
  createHash("sha256").update(JSON.stringify(o)).digest("hex");
const places = {
  yard: "sân|làng|yard|village",
  garden: "vườn|garden",
  field: "ruộng|field",
  park: "park|công viên",
  forest: "forest|rừng",
  mountain: "núi|mountain",
  sea: "biển|beach|sea",
  river: "sông|river",
  street: "street|phố",
  market: "chợ|market",
  classroom: "lớp học|trường|school|classroom",
  office: "văn phòng|office",
  kitchen: "bếp|kitchen",
  room: "phòng|room",
  shop: "cửa hàng|shop",
  lesson: "24 giờ|kế hoạch|lịch trình",
};
const verbs = {
  give: "đưa|trao|tặng|gives?|hands?",
  pick_up: "nhặt|picks? up",
  put_down: "đặt|puts? down",
  run: "chạy|runs?",
  walk: "bước|đi bộ|walks?|đi đến",
  wave: "vẫy|waves?",
  point: "chỉ|points?",
  nod: "gật|nods?",
  sit: "ngồi|sits?",
  turn: "quay|turns?",
  jump: "nhảy|jumps?",
  cry: "khóc|cries",
  laugh: "cười lớn|laughs?",
  read: "đọc|reads?",
  write: "viết|writes?",
  drink: "uống|drinks?",
  eat: "ăn|eats?",
  hold: "cầm|holds?",
  think: "nghĩ|thinks?",
  shake: "lắc đầu|shakes?",
  look: "nhìn|sees?|looks?",
  talk: "nói|talks?|says?",
  gesture: "đứng|gặp|stands?|meets?",
};
const moods = {
  smile: "cười|vui|smiles?|happy",
  sad: "buồn|khóc|sad|cries",
  angry: "giận|angry",
  surprise: "ngạc nhiên|bất ngờ|surprised",
  worried: "lo lắng|worried",
  think: "nghĩ|thinks?",
};
export const props = {
  sách: "book",
  lá: "leaf",
  táo: "apple",
  cốc: "cup",
  bút: "pencil",
  thư: "letter",
  hoa: "flower",
  "điện thoại": "phone",
  hộp: "box",
  quà: "gift",
  bóng: "ball",
  "đồng hồ": "clock",
  bánh: "cake",
  túi: "bag",
  chai: "bottle",
  cờ: "flag",
  cá: "fish",
  kem: "ice cream",
  đèn: "lamp",
  mũ: "hat",
  "chìa khóa": "key",
  "ô dù": "umbrella",
  "máy tính": "laptop",
  "bản đồ": "map",
  báo: "newspaper",
  kính: "glasses",
  chuối: "banana",
  cam: "orange",
  "cà rốt": "carrot",
  "máy ảnh": "camera",
  đàn: "guitar",
  trống: "drum",
};
export const catalog = {
  place: Object.keys(places),
  action: ["idle", "listen", ...Object.keys(verbs)],
  mood: ["neutral", ...Object.keys(moods)],
  prop: ["", ...Object.values(props)],
  camera: ["wide", "push", "pan", "close"],
  style: [
    "vietnamese_story",
    "modern_life",
    "educational",
    "minimal_stickman",
    "viet_v2",
  ],
  light: ["day", "sunset", "night"],
  voice: [
    "auto",
    "vi",
    "vi-VN-x-south",
    "vi-VN-x-central",
    "en-us",
    "en-gb",
    ...neuralIds,
  ],
};
const num = (a, b, d) => z.number().int().min(a).max(b).default(d);
export const settings = z
  .object({
    preset: z.enum(["knowledge", "dialogue"]).default("dialogue"),
    volume: num(20, 120, 100),
    pacing: z.enum(["calm", "normal", "brisk"]).default("normal"),
    story: storyRequest.optional(),
    script: z.string().max(30000).default(""),
    title: z.string().max(100).default(""),
    style: z.enum(catalog.style).default(catalog.style[0]),
    height: z.literal([540, 720, 1080]).default(1080),
    portrait: z.boolean().default(false),
    fps: z.literal([24, 30]).default(24),
    visualSource: z
      .string()
      .max(30000)
      .refine((s) => !!s.trim())
      .optional(),
    alignment: z.array(z.number().int().min(1).max(30000)).max(399).optional(),
    pronunciation: z
      .record(
        z.string().trim().min(1).max(60),
        z
          .string()
          .trim()
          .min(1)
          .max(100)
          .regex(/^[\p{L}\p{M}\p{N} '\-]+$/u),
      )
      .refine((d) => Object.keys(d).length <= 100)
      .optional(),
    language: z.enum(["auto", "vi", "en"]).default("auto"),
    voice: z.boolean().default(true),
    tts: z.enum(["espeak", "piper"]).default("espeak"),
    narrator: z.enum([...catalog.voice, englishId]).default("auto"),
    rate: num(100, 240, 155),
    music: z.boolean().default(false),
    sfx: z.boolean().default(true),
    subs: z.boolean().default(true),
    safeBottom: z.number().int().min(0).max(12).optional(),
    quality: z.enum(["fast", "standard", "fine"]).default("standard"),
    seed: num(0, 9999, 0),
    image: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
  })
  .superRefine(prepare)
  .overwrite((o) => {
    if (o.preset !== "knowledge") return o;
    const language = languageOf(o.script, o.language);
    return {
      ...o,
      style: "viet_v2",
      voice: true,
      language,
      tts: "piper",
      narrator: narrators[language].voice,
      image: undefined,
    };
  });
export const patch = z
  .object(
    Object.fromEntries(
      ["place", "action", "camera", "prop", "mood", "voice", "light"].map(
        (k) => [k, z.enum(catalog[k]).optional()],
      ),
    ),
  )
  .extend({
    extra: num(0, 5, 0),
    transition: z.enum(["cut", "fade"]).optional(),
  })
  .strict();
export const vietPatch = patch.extend({
  ...Object.fromEntries(
    Object.entries(vietCatalog).map(([k, list]) => [
      k,
      z.enum(list).optional(),
    ]),
  ),
  action: z
    .enum([
      ...catalog.action,
      "shrug",
      "celebrate",
      "stand",
      "lean",
      "work",
      "water",
      "smile",
    ])
    .optional(),
});
const match = (s, v) =>
  new RegExp("(?<![\\p{L}])(?:" + v + ")(?![\\p{L}])", "iu").test(s);
const find = (s, map) => Object.keys(map).find((k) => match(s, map[k]));
const roles =
  "ông lão|bà cụ|cô giáo|thầy giáo|giáo viên|học sinh|nông dân|em bé|người bán hàng|bố|mẹ|friend|teacher|grandpa|grandma";
const knowledgePlans = new Map();
export function plan(input, previous = []) {
  const o = settings.parse(input);
  if (o.preset === "knowledge") {
    const key = hash([
      "voice-4",
      o.visualSource,
      o.alignment,
      o.story,
      o.story && o.rate,
      o.language,
      o.pronunciation,
      o.script,
      o.narrator,
      o.pacing,
      o.safeBottom,
      o.seed,
      previous,
    ]);
    if (!knowledgePlans.has(key)) {
      if (knowledgePlans.size >= 8)
        knowledgePlans.delete(knowledgePlans.keys().next().value);
      knowledgePlans.set(key, knowledge(o, previous));
    }
    return structuredClone(knowledgePlans.get(key));
  }
  const source = o.script
    .normalize()
    .replace(/\r/g, "")
    .replace(/\b(Mr|Mrs|Dr|Ms|TS|TP)\./g, "$1∎");
  const lang =
    o.language === "auto"
      ? /[À-ỹ]/u.test(source.replace(/[^\p{L}]/gu, "")) ||
        match(source, "xin|chao|toi|mot|ban")
        ? "vi"
        : "en"
      : o.language;
  let place =
      o.style === "educational"
        ? "lesson"
        : o.style === "modern_life"
          ? "street"
          : "yard",
    light = "day",
    focus = "",
    warning = [],
    actors = [],
    shots = [];
  const viet = o.style === "viet_v2";
  function actor(s) {
    if (!/^em bé$/iu.test(s)) s = s.replace(/^(bé|em|bạn)\s+/iu, "");
    s = viet ? canonical(s.trim()) : s.trim();
    let a = actors.find((x) => x.name.toLowerCase() === s.toLowerCase());
    if (!a) {
      let id = "c" + actors.length;
      a = {
        id,
        name: s,
        recipe: parseInt(hash([s, o.seed]).slice(0, 6), 16),
        role: match(s, "ông lão|grandpa|bà cụ|grandma")
          ? "elder"
          : match(s, "cô giáo|teacher|mẹ|bà|lan|mai")
            ? "woman"
            : match(s, "an|minh|em bé|học sinh")
              ? "child"
              : "adult",
      };
      actors.push(a);
    }
    return a.id;
  }
  // Keep quoted sentences together so the second sentence keeps its speaker.
  const parts = source
    .replace(/“[^”\n]*”|"[^"\n]*"/gu, (q) =>
      q.replace(/([.!?…]) +/gu, "$1\uE001"),
    )
    .split(/(?<=[.!?…][”"]?)\s+|\n+/u);
  if (parts.length > 1000) throw Error("Kịch bản có quá nhiều đoạn.");
  for (let raw of parts) {
    raw = raw.trim().replaceAll("∎", ".").replaceAll("\uE001", " ");
    if (!raw) continue;
    const d = raw.match(
      /^([\p{L} .'-]{1,40}?)(?:\s+(?:nói|hỏi|đáp|says?|asks?|said))?\s*[:,]\s*[“"]?(.+?)[”"]?$/iu,
    );
    let dialogue = d && (raw.includes(":") || /,\s*[“"]/.test(raw));
    let speaker =
      dialogue && !match(d[1], "narrator|người kể|lời dẫn|dẫn chuyện")
        ? actor(d[1])
        : "";
    let text = dialogue ? d[2] : raw.replace(/^[-–—“"]\s*|[”"]$/g, "");
    let mentions = speaker ? [speaker] : [];
    if (!speaker) {
      place = find(text, places) || place;
      if (match(text, "hoàng hôn|sunset")) light = "sunset";
      if (match(text, "đêm|night")) light = "night";
      let names = [
        ...text.matchAll(
          new RegExp(
            "(?<!\\p{L})(" + (viet ? roleNames : roles) + ")(?!\\p{L})",
            "giu",
          ),
        ),
        ...text.matchAll(
          /(?<!\p{L})(\p{Lu}\p{Ll}*)(?=\s+(?:bước|đi|chạy|nhìn|gật|lắc|đưa|cầm|ngồi|đứng|nói|nhảy|đọc|viết|ăn|uống|vẫy|cười|khóc|nhặt|walks?|sees?|runs?|gives?|sits?|waves?|looks?|smiles?|holds?|jumps?)(?!\p{L}))/gu,
        ),
      ].sort((a, b) => a.index - b.index);
      if (viet) {
        names.push(
          ...text.matchAll(
            /(?<!\p{L})(?:[Bb]é\s+)?(An|Minh|Lan|Nam|Mai)(?!\p{L})/gu,
          ),
        );
        names.push(...text.matchAll(/^(Ông|Bà)(?=\s+(?!lão|cụ|nội|ngoại))/gu));
        names.sort((a, b) => a.index - b.index);
      }
      const ids = names
        .filter(
          (n) =>
            !viet ||
            !(
              n[1].toLowerCase() === "mẹ" &&
              /gà|vịt|lợn/iu.test(text) &&
              n.index > 0
            ),
        )
        .filter(
          (n) =>
            (viet && n[1] === "Ông") ||
            !match(n[1], "^(?:họ|they|he|she|hai|ông|bé|cậu|anh|cô|tôi)$"),
        )
        .map((n) => actor(n[1]));
      focus =
        ids[0] ||
        actors.find((a) =>
          text.toLowerCase().startsWith(a.name.toLowerCase() + " "),
        )?.id ||
        focus;
      mentions = [...new Set(ids)];
    } else if (speaker) focus = speaker;
    if (!focus) {
      focus = actor("Người dẫn");
      if (place !== "lesson")
        warning.push("Chưa xác định được nhân vật, dùng người dẫn minh họa.");
    }
    if (/^[-–—“"]/.test(raw) && !speaker) text = text.trim();
    let action = speaker ? "talk" : find(text, verbs);
    let prop =
      Object.entries(props).find(([v, e]) => match(text, v + "|" + e))?.[1] ||
      "";
    if (!action && place !== "lesson")
      warning.push("Cảnh " + (shots.length + 1) + " dùng cử chỉ minh họa.");
    if (!speaker && /^[-–—“"]/.test(raw))
      warning.push("Chưa rõ người nói, dùng giọng kể.");
    const offset = shots.length ? shots.at(-1).sourceEnd : 0;
    let cursor = o.script.normalize().indexOf(raw, offset);
    for (let t of text.match(/.{1,135}(?=\s|$)|\S+/gu) || []) {
      const start = o.script
        .normalize()
        .indexOf(t.trim(), Math.max(cursor, offset));
      cursor = start < 0 ? offset : start + t.trim().length;
      shots.push({
        ...(viet ? { mentions } : {}),
        sourceStart: start,
        sourceEnd: cursor,
        sourceIndex: shots.length,
        text: t.trim(),
        speaker,
        focus,
        place,
        light,
        action: action || "gesture",
        prop,
        mood: find(text, moods) || "neutral",
        camera: speaker ? "close" : ["wide", "pan", "push"][shots.length % 3],
        voice: "auto",
        transition:
          shots.length && shots.at(-1).place !== place ? "fade" : "cut",
        extra: 0,
        confidence: action ? 0.9 : 0.4,
      });
    }
  }
  if (
    !shots.length ||
    shots.length > 400 ||
    actors.length > 50 ||
    shots.some((x) => !x.text || x.text.length > 160)
  )
    throw Error("Kiểm tra độ dài kịch bản, từ và số nhân vật.");
  if (viet) return direct({ lang, actors, shots, warning }, previous);
  if (actors.length > 2)
    warning.push(
      "Mỗi cảnh chỉ hiện tối đa hai nhân vật. Kiểm tra người nghe trong từng cảnh.",
    );
  return { lang, actors, shots, warning };
}
