import { continuity } from "../science/continuity.js";
import { pack, revision } from "./pack.js";
import { roles, lockCast } from "./rig.js";
import { voiceFor } from "../voice-model.js";
export const vietCatalog = {
  place: Object.keys(pack.scenes),
  prop: [
    "",
    ...Object.keys(pack.assets).filter(
      (k) => k.startsWith("props/") || k.startsWith("legacy/props/"),
    ),
  ],
  mood: Object.keys(pack.faces.front.expressions),
  view: ["auto", "front", "right", "left", "back"],
  diagramMode: ["auto", "on", "off"],
};
export const roleNames = Object.values(roles)
  .join("|")
  .split("|")
  .filter(
    (s) => !["ông", "cô", "an", "ba", "cha", "chú", "lan", "mai"].includes(s),
  )
  .sort((a, b) => b.length - a.length)
  .join("|");
export function canonical(s) {
  const k = Object.keys(roles).find((k) =>
    roles[k].split("|").includes(s.toLowerCase()),
  );
  if (["grandpa", "grandma", "farmer"].includes(k))
    return pack.characters["character/" + k].label_vi;
  return s;
}
export const scenes = {
  pig_pen_cutaway:
    "chuồng (lợn|heo).*(cắt lớp|mặt cắt|bên dưới)|hầm biogas|hầm khí|hầm ủ",
  root_cross_section: "rễ|dưới (đất|lòng đất)|lòng đất|tầng đất|roots?|soil",
  pond_cross_section: "ao|cá chép|đàn cá|mặt nước|pond|carp",
  pig_pen: "chuồng lợn|chuồng heo|đàn lợn|đàn heo|pig pen",
  chicken_yard: "gà|chicken|hen",
  rice_field: "đồng lúa|ruộng|cánh đồng|cây lúa|rice field",
  riverbank: "sông|bờ suối|river|riverbank",
  market: "chợ|sạp hàng|market",
  classroom: "lớp học|trường|cô giáo|classroom|school",
  kitchen: "bếp|kitchen",
  house_winter: "mùa đông|gió lạnh|winter",
  house_summer: "mùa hè|mùa hạ|luồng gió|cắt lớp ngôi nhà|summer",
  house_interior: "trong nhà|phòng|nội thất|indoors|room",
  home_garden: "vườn|garden",
  village_yard: "sân|làng|nhà|yard|village",
};
export const things = {
  book: "quyển sách|sách|truyện|book",
  cup: "cốc|ly nước|cup",
  phone: "điện thoại|phone",
  watering_can: "bình tưới|watering can",
  hoe: "cuốc|hoe",
  shovel: "xẻng|shovel",
  bucket: "xô|bucket",
  bowl: "bát|chén|bowl",
  fish_net: "lưới|net",
  schoolbag: "cặp sách|ba lô|schoolbag",
  rice_bundle: "bó lúa",
  lantern: "đèn lồng|lantern",
  sack: "bao tải|sack",
  basket: "giỏ|rổ|basket",
};
const word = (s, pattern) =>
  new RegExp("(?<!\\p{L})(?:" + pattern + ")(?!\\p{L})", "iu").test(s);
const first = (s, map) => Object.keys(map).find((k) => word(s, map[k]));
const cutaway = /cross_section|cutaway|house_summer|house_winter/;
const backdrop =
  /ao|gió|đất|rễ|gà|cá|vịt|lúa|nước|nhà|nắng|mây|sông|lợn|heo|vườn|chợ|wind|pond|river|fish|soil|pig|rice|tree/iu;
function object(s) {
  let id = first(s.text, things);
  if (s.speaker) return "";
  if (!id && s.action === "drink") id = "cup";
  if (!id && s.action === "read") id = "book";
  return id ? (id === "basket" ? "legacy/props/basket" : "props/" + id) : "";
}
function labelsAt(s) {
  const text = s.text;
  const wind = word(text, "gió|wind"),
    water = word(text, "nước|water|dòng sông");
  const flow = /phải (sang|qua|về) trái|right to left/iu.test(text)
    ? -1
    : /trái (sang|qua|về) phải|left to right/iu.test(text)
      ? 1
      : 0;
  const negative =
    /không (có |thấy )?(thổi|chảy|đi|gió|nắng)|ngừng (thổi|chảy)|đứng yên/iu.test(
      text,
    );
  const label =
    text.match(
      /rễ cây|luồng gió|dòng nước|mặt nước|cá chép|bờ sông|đồng lúa|chuồng lợn|sân gà|bình tưới|mùa hè|mùa đông|ao cá|gà con|hầm ủ|tầng đất|cây lúa/iu,
    )?.[0] || "";
  return {
    label: label.charAt(0).toUpperCase() + label.slice(1),
    wind,
    water,
    flow: negative ? 0 : flow,
    down:
      !negative &&
      /thấm xuống|chảy xuống|hướng xuống|đâm xuống|downward/iu.test(text),
    sun: !negative && /nắng|tia sáng|sunlight/iu.test(text),
  };
}
export function seriesCast(board) {
  return board?.revision ? [...board.actors, ...(board.absent || [])] : [];
}
export function direct(board, previous = []) {
  const actors = lockCast(board.actors, board.lang, previous);
  // Keep the series roster separate from this episode's local actor IDs.
  const names = new Set(actors.map((a) => a.name.toLowerCase()));
  const absent = previous
    .filter((a) => a.character_id && !names.has(a.name.toLowerCase()))
    .map(({ name, character_id, voice_id, voice_pitch }) => ({
      name,
      character_id,
      voice_id,
      voice_pitch,
    }));
  const warning = [];
  let place = "village_yard",
    last = [],
    lastPlace;
  const shots = board.shots.map((source, i) => {
    let s = { ...source },
      text = s.text;
    const named = s.mentions || [];
    delete s.mentions;
    const next = /từ (trong )?nhà ra/iu.test(text)
      ? "village_yard"
      : first(text, scenes);
    if (next && !s.speaker) place = next;
    if (!next && /gió|wind/iu.test(text) && !place.startsWith("house_"))
      place = "house_summer";
    if (!next && /dòng nước|water flow/iu.test(text) && !cutaway.test(place))
      place = "riverbank";
    if (s.speaker) s.action = "talk";
    else if (/vẫy|waves?/iu.test(text)) s.action = "wave";
    else if (/chỉ (tay|vào|về|lên|xuống)|points?/iu.test(text))
      s.action = "point";
    else if (/đưa|trao|gives?/iu.test(text)) s.action = "give";
    else if (/gật|nods?/iu.test(text)) s.action = "nod";
    else if (/nhún vai|shrugs?/iu.test(text)) s.action = "shrug";
    else if (/reo mừng|celebrates?/iu.test(text)) s.action = "celebrate";
    else if (/ngước|nhìn lên|looks? up/iu.test(text)) s.action = "look";
    if (s.speaker && /ông ơi/iu.test(text)) {
      const grandpa = actors.find(
        (a) => a.character_id === "character/grandpa",
      );
      if (grandpa) named.push(grandpa.id);
    }
    const person = actors.find((a) => a.id === s.focus);
    const group = /hai ông cháu|cả nhà|cả bốn|mọi người|họ cùng|they /iu.test(
      text,
    );
    const detail =
      !s.speaker &&
      !named.length &&
      !group &&
      (cutaway.test(place) ||
        backdrop.test(text) ||
        person.name === "Người dẫn");
    if (/hai ông cháu/iu.test(text)) {
      const pair = actors.filter((a) =>
        ["character/grandpa", "character/child"].includes(a.character_id),
      );
      if (pair.length === 2) {
        named.splice(0, named.length, ...pair.map((a) => a.id));
        s.focus = pair[0].id;
        if (place === "chicken_yard" && s.action === "run") s.action = "look";
      }
    }
    const priorities = [s.focus, ...named, ...last].filter((id) =>
      actors.some((a) => a.id === id && a.name !== "Người dẫn"),
    );
    if (group || s.action === "give")
      priorities.push(
        ...actors.filter((a) => a.name !== "Người dẫn").map((a) => a.id),
      );
    let count =
      group && !/hai ông cháu/iu.test(text) ? 4 : Math.max(2, named.length);
    if (s.action === "give") count = 2;
    let selected = [...new Set(priorities)].slice(0, Math.min(4, count));
    if (named.length > 4)
      warning.push(
        "Cảnh " + (i + 1) + " có hơn bốn vai, chỉ hiện bốn nhân vật chính.",
      );
    if (s.action === "give" && selected.length < 2) {
      s.action = "hold";
      warning.push("Cảnh " + (i + 1) + " chưa rõ người nhận, giữ đồ trên tay.");
    }
    if (!selected.length && !detail) selected = [s.focus];
    if (!detail) last = selected;
    s.people = detail
      ? []
      : actors.filter((a) => selected.includes(a.id)).map((a) => a.id);
    s.place = place;
    s.prop = object(s);
    s.mood =
      { smile: "happy", think: "thinking", surprise: "surprised" }[s.mood] ||
      s.mood;
    if (s.action === "laugh" || s.action === "cry") s.mood = s.action;
    s.view = "auto";
    s.diagramMode = "auto";
    s.transition = lastPlace && lastPlace !== place ? "fade" : "cut";
    if (detail) s.camera = cutaway.test(place) ? "push" : "pan";
    if (s.people.length > 2) s.camera = "wide";
    if (s.action === "gesture" && s.confidence < 0.6 && !detail && !group)
      warning.push("Cảnh " + (i + 1) + " dùng cử chỉ minh họa.");
    if (detail) s.confidence = 0.85;
    lastPlace = place;
    return s;
  });
  return {
    ...board,
    actors,
    ...(absent.length ? { absent } : {}),
    shots,
    warning: [
      ...warning,
      ...board.warning.filter((w) => w.startsWith("Chưa rõ")),
    ],
    revision,
  };
}
export function resolveViet(board, o) {
  const seats = new Set();
  let held = "",
    owner = "",
    place = "";
  const rows = board.shots.map((source) => {
    const s = { ...source },
      actor = board.actors.find((a) => a.id === s.speaker);
    const cast = board.actors.filter((a) => s.people.includes(a.id));
    if (place !== s.place) seats.clear();
    place = s.place;
    if (["run", "walk", "jump"].includes(s.action)) seats.delete(s.focus);
    s.both =
      /hai ông cháu|cả nhà|they /iu.test(s.visualText || s.text) &&
      ["sit", "walk", "run"].includes(s.action);
    s.seats = [...seats];
    if (s.action === "stand") seats.delete(s.focus);
    s.sitAfter =
      s.action === "nod" && /ngồi|sit/iu.test(s.visualText || s.text);
    if (s.sitAfter || s.action === "sit")
      for (const a of cast) if (s.both || a.id === s.focus) seats.add(a.id);
    if (s.beats) {
      if (s.prop && s.focus) {
        const explicit = /trên tay/iu.test(s.visualText || s.text)
          ? s.named.at(-1)
          : null;
        if (
          explicit ||
          s.prop !== held ||
          ["hold", "give", "pick_up"].includes(s.action)
        ) {
          owner = explicit || s.focus;
          held = s.prop;
        }
      }
      if (s.people.includes(owner)) {
        s.owner = owner;
        s.object = held;
        s.instance = held + "@1";
      }
      if (s.beats.some((b) => b.action === "give")) {
        s.receiver = s.named.find((id) => id !== owner);
        if (!s.receiver) {
          s.warning = "Không rõ người nhận, minh họa động tác giữ vật.";
          s.beats = s.beats.map((b) =>
            b.action === "give" ? { ...b, action: "hold" } : b,
          );
        }
        owner = s.receiver || owner;
      }
      if (s.beats.some((b) => b.action === "put_down")) {
        owner = "";
        held = "";
      }
    } else {
      if (
        s.prop ||
        ["hold", "pick_up", "give", "read", "put_down"].includes(s.action)
      ) {
        held = s.prop || held || "props/book";
        owner = s.focus;
      }
      if (s.people.includes(owner)) {
        s.owner = owner;
        s.object = held;
      }
      if (s.action === "give") {
        s.receiver = cast.find((a) => a.id !== s.focus)?.id;
        owner = s.receiver || owner;
      }
      if (s.action === "put_down") {
        held = "";
        owner = "";
      }
    }
    const cues = labelsAt(s);
    s.diagram =
      s.diagramMode === "on" ||
      (s.diagramMode === "auto" &&
        (cutaway.test(s.place) || cues.wind || cues.water));
    if (s.diagram) Object.assign(s, cues);
    if (s.people.length) s.label = "";
    s.sound =
      s.voice !== "auto"
        ? s.voice
        : actor
          ? actor.voice_id
          : o.narrator !== "auto"
            ? o.narrator
            : board.lang === "vi"
              ? "vi"
              : "en-us";
    s.sound = voiceFor(s.sound, o.tts, actor?.character_id);
    s.pitch = actor?.voice_pitch ?? 50;
    if (o.preset === "knowledge")
      Object.assign(s, {
        speaker: "",
        sound: o.narrator,
        voice: o.narrator,
        pitch: 50,
        diagram: false,
      });
    return { s, cast };
  });
  return continuity(rows, o.portrait);
}
