import { analyze, denied } from "./meaning.js";
import { sourceLanguage } from "./language.js";
import { describeMaster, localize } from "./master.js";
import { narrators } from "../voice-model.js";
import { annotate } from "../story/bridge.js";
import { directLessons } from "../science/lessons.js";
import { illustrationFor } from "../science/factory.js";
import { resolveAsset, generate } from "./factory.js";
import { narration } from "./speech.js";
import { roles, lockCast } from "../v2/rig.js";
import { revision } from "../v2/pack.js";
import { canonical, things, scenes } from "../v2/director.js";
const aliases = new Map(
  Object.entries(roles).flatMap(([id, words]) =>
    words.split("|").map((w) => [w, id]),
  ),
);
aliases.set("cậu bé", "child");
aliases.set("the boy", "child");
const regex = new RegExp(
  "(?<!\\p{L})(" +
    [...aliases.keys()].sort((a, b) => b.length - a.length).join("|") +
    ")(?!\\p{L})",
  "giu",
);
const first = (text, map) =>
  Object.keys(map).find((k) =>
    new RegExp("(?<!\\p{L})(?:" + map[k] + ")(?!\\p{L})", "iu").test(text),
  );
const actions = {
  give: "đưa (?:cho|quyển|cuốn|chiếc|cái|sách)|trao|tặng|gives?|hands? (?:a |the )?book",
  pick_up: "nhặt|nhấc|picks? up",
  put_down:
    "đặt|để xuống|puts? (?:the book |it )?down|sets? (?:the book |it )?down",
  read: "mở (?:quyển |cuốn )?sách|đọc sách",
  point: "chỉ vào|chỉ về|chỉ tay",
  walk: "đi khỏi|đi vào|vào sân|bước|đi từ|đi đến|đi tới|đi ra|đi về|rời",
  run: "chạy",
  wave: "vẫy",
  nod: "gật",
  turn: "quay người|quay lại",
  hold: "cầm|trên tay|holds?",
  look: "nhìn|ngước|quan sát|looks? at",
  sit: "ngồi",
  gesture: "giải thích|trình bày",
  stand: "đứng",
  lean: "cúi|nghiêng người",
  work: "cuốc đất|làm việc",
  water: "tưới nước|tưới rau|tưới cây",
  smile: "cười",
  shake: "lắc đầu",
  think: "suy nghĩ",
  jump: "nhảy",
  write: "viết",
  drink: "uống",
};
function actorAction(text) {
  const a = first(text, actions);
  return a &&
    denied(
      text,
      new RegExp("(?<!\\p{L})(?:" + actions[a] + ")(?!\\p{L})", "iu"),
    )
    ? "idle"
    : a;
}
const visuals = {
  compare_two_conditions: "so sánh|hai hình|hình thứ|cả hai|đầu nhọn",
  summary_icons: "tóm lại|nhìn lại|tổng kết|tóm tắt",
  step_by_step: "đầu tiên|tiếp theo|sau cùng|thứ tự|bước thứ",
  cause_effect_visual: "làm cho|làm những|vì .+ nên|khi .+ mưa|khi có gió",
  detail_zoom:
    "cận cảnh|cận|nhìn gần|quan sát kỹ|đầu lá|mép lá|gân lá|trang giấy",
  flow_diagram:
    "chảy|hướng xuống|mũi tên|luồng|từ trái|từ phải|rơi xuống|gió thổi|gió đi",
  cross_section_reveal:
    "cắt lớp|mặt cắt|dưới .{0,10}đất|rễ|dưới mặt nước|bên dưới",
  environment_wide:
    "toàn cảnh|sân|làng|nhà|vườn|bầu trời|trên mặt|hàng cau|khu rừng|đồng lúa|ao|hàng cây",
};
const dir = (text) =>
  /trái (sang|qua|đến) phải/iu.test(text)
    ? 1
    : /phải (sang|qua|đến) trái/iu.test(text)
      ? -1
      : 0;
const parts = (text) => {
  const starts = [
    0,
    ...[
      ...text.matchAll(
        /(?:,\s+|\s+(?:rồi|và|sau đó|then|and then)\s+)(?=(?:(?:cậu bé|em bé|cô bé|an|ông|he|she|the child)\s+)?(?:puts? |sets? |holds? |gives? |mở |bước |cầm |đi |nhìn |ngước |mỉm |chỉ |chảy |tưới |vẫy |đặt |nhặt |gật |đọng |quay |cúi |chạy |đưa |trao |những chiếc lá|vịt ở|cá bơi))/giu,
      ),
    ].map((m) => m.index + m[0].length),
    text.length,
  ];
  return starts.slice(0, -1).map((start, i) => ({
    start,
    end: starts[i + 1],
    text: text.slice(start, starts[i + 1]),
  }));
};
export function pauseAfter(o, part) {
  const following = o.script.slice(part.sourceEnd);
  const pause = !following.trim()
    ? 0.38
    : /^\s*\n\s*\n/.test(following)
      ? 0.43
      : /[?…!][”"»)]*$/.test(part.text)
        ? 0.21
        : /[.][”"»)]*$/.test(part.text)
          ? 0.103
          : 0.02;
  return pause * ({ calm: 1.42, normal: 1, brisk: 0.62 }[o.pacing] || 1);
}
export function knowledge(o, previous = []) {
  if (o.visualSource) {
    const base = knowledge(
      {
        ...o,
        script: o.visualSource,
        visualSource: undefined,
        alignment: undefined,
        pronunciation: undefined,
        language: "vi",
        narrator: narrators.vi.voice,
      },
      previous,
    );
    return localize(o, base, pauseAfter);
  }
  const actors = [],
    warning = [],
    source = narration(o.script, o.language, o.pronunciation);
  if (
    !source.length ||
    source.length > 400 ||
    source.some((x) => x.text.length > 400)
  )
    throw Error(
      "Hãy chia kịch bản thành tối đa 400 đoạn, mỗi đoạn không quá 400 ký tự.",
    );
  if (sourceLanguage(o.script).mixed)
    warning.push(
      "Kịch bản có cả tiếng Việt và tiếng Anh. Dùng một giọng theo ngôn ngữ đã chọn.",
    );
  let place = "village_yard",
    last = [],
    prior = "",
    comparison = null,
    lastPair = null,
    pond = { duck: false, fish: false },
    topic = "",
    table = "",
    pageArt = "",
    bookOpen = false;
  function identify(text) {
    const named = [];
    for (const m of text.normalize().matchAll(regex)) {
      const w = m[0].toLowerCase(),
        role = aliases.get(w);
      if (
        (w === "cô" &&
          /sô[- ]$/iu.test(text.slice(0, m.index)) &&
          /^[- ]la/iu.test(text.slice(m.index + w.length))) ||
        (w === "bố" && /phân\s+$/iu.test(text.slice(0, m.index))) ||
        (["ba", "mai", "lan", "an", "minh", "cha", "má"].includes(w) &&
          m[0] === w) ||
        (/^(chú|cô|bà|ông)$/iu.test(w) &&
          /^\s+(?:vịt|cá|gà|ý|chó|mèo|bướm|đồ|tao|lợn|heo|chim|sóc|gấu|nhím|dơi|ong|kiến|rùa)/iu.test(
            text.slice(m.index + w.length),
          ))
      )
        continue;
      let a = actors.find((a) => a.character_id === "character/" + role);
      if (!a) {
        a = {
          id: "c" + actors.length,
          name: canonical(
            roles[role].split("|")[0].replace(/^./u, (x) => x.toUpperCase()),
          ),
          character_id: "character/" + role,
          role: role === "child" ? "child" : "adult",
          recipe: o.seed + actors.length,
        };
        actors.push(a);
      }
      if (!named.includes(a.id)) named.push(a.id);
    }
    return named;
  }
  const concepts = analyze(source);
  const shots = source.map((part) => {
    const meaning = concepts[part.sourceIndex];
    const gap = o.script.slice(
      source[part.sourceIndex - 1]?.sourceEnd ?? 0,
      part.sourceStart,
    );
    if (/\n\s*\n/.test(gap)) {
      last = [];
      place = "village_yard";
      comparison = null;
      lastPair = null;
      table = "";
      pageArt = "";
      bookOpen = false;
      pond = { duck: false, fish: false };
      topic = "";
      prior = "";
    }
    const text = part.text.normalize(),
      named = identify(text),
      group = /mọi người|cả .+ người|cả nhà|hai ông cháu/iu.test(text);
    const known = first(text, scenes),
      intent = first(text, visuals),
      action = actorAction(text);
    const summary = intent === "summary_icons";
    const wide = /toàn cảnh|trở về sân/iu.test(text);
    const comparing =
      intent === "compare_two_conditions" && (/nhà/iu.test(text) || comparison);
    if (comparing) {
      if (!comparison || /hai hình.*(?:ngôi|căn) nhà/iu.test(text))
        comparison =
          /giúp|nhìn lại/iu.test(text) && lastPair ? lastPair.slice() : [0, 0];
      if (dir(text))
        comparison[/thứ hai|hình hai|hình 2/iu.test(text) ? 1 : 0] = dir(text);
      if (comparison.every(Boolean)) lastPair = comparison.slice();
    } else comparison = null;
    const garden = /luống rau|bình tưới|tưới rau/iu.test(text);
    const ground =
      /rễ|lớp đất|phần đất bên dưới|dưới (lòng )?đất/iu.test(text) &&
      !/rơi|đặt|chảy/iu.test(text);
    const water =
      /mặt ao|vịt|gợn nước|mặt nước|con cá|cá (bơi|di chuyển)|cắt lớp ao/iu.test(
        text,
      );
    const leaf =
      (topic === "leaf" && /đường gân/iu.test(text)) ||
      /giọt|mưa|đọng|gân lá|mép lá|lá cong|gần chiếc lá|đầu lá/iu.test(text) ||
      (/nước chảy|hướng xuống|về mặt đất/iu.test(text) && topic === "leaf");
    const person = named.length || group;
    if (
      place === "pond_cross_section" &&
      !water &&
      !known &&
      !meaning.reference &&
      !/mặt cắt|những con vật|gợn|lông|bơi|nổi|chìm|chèo|lặn|dưới nước|lực đẩy|thể tích|đáy|chân màng|trên bờ|(?<!\p{L})(?:cá|ao|fish|ducks?|swim|pond|paddle|float|sink|buoyancy|feathers?)(?!\p{L})/iu.test(
        text,
      )
    ) {
      place = "village_yard";
      pond = { duck: false, fish: false };
    }
    const previousPlace = place;
    if (summary || comparison) place = "village_yard";
    else if (/ra sân|về sân|trong sân/iu.test(text)) place = "village_yard";
    else if (garden) place = "home_garden";
    else if (wide)
      place = /ao/iu.test(text) ? "pond_cross_section" : "home_garden";
    else if (
      ground ||
      (place === "root_cross_section" &&
        /phần trên|mặt đất|thân cây/iu.test(text))
    )
      place = "root_cross_section";
    else if (water || known === "pond_cross_section")
      place = "pond_cross_section";
    else if (
      known &&
      !(
        known === "house_summer" &&
        !/mùa hè|mùa hạ|cắt lớp ngôi nhà/iu.test(text)
      )
    )
      place = known;
    if (person && /cross_section/.test(place))
      place =
        ground && first(text, things) && !/cross_section/.test(previousPlace)
          ? previousPlace
          : "home_garden";
    if (place !== "pond_cross_section") pond = { duck: false, fish: false };
    const duck = meaning.entities.find((e) => e.id === "animals/duck");
    const fish = meaning.entities.find((e) =>
      ["fish", "animals/fish_carp", "animals/fish_silver"].includes(e.id),
    );
    if (duck) pond.duck = !duck.absent;
    else if (/vịt/iu.test(text) && !/không (?:có|còn) .*vịt/iu.test(text))
      pond.duck = true;
    if (fish) pond.fish = !fish.absent;
    if (
      place === "pond_cross_section" &&
      wide &&
      !/vịt|(?<!\p{L})cá(?!\p{L})/iu.test(text)
    ) {
      pond.duck = o.script.slice(0, part.sourceStart).includes("vịt");
      pond.fish = o.script.slice(0, part.sourceStart).includes("cá ");
    }
    const continuing =
      /^(?:em ấy|ông ấy|bác ấy|cậu bé|cô ấy|sau đó|tiếp đó|bạn ấy|cậu|họ)\s/iu.test(
        text,
      ) && !!action;
    const prop = first(text, things);
    let people = group
      ? actors.map((a) => a.id)
      : person || continuing
        ? [
            ...new Set([...named, ...(place === previousPlace ? last : [])]),
          ].slice(0, Math.max(2, named.length))
        : [];
    if (/hai ông cháu/iu.test(text))
      people = actors
        .filter((a) => /grandpa|child/.test(a.character_id))
        .map((a) => a.id);

    if (people.length > 6) {
      warning.push(
        "Cảnh " + (part.sourceIndex + 1) + " giới hạn sáu diễn viên.",
      );
      people.length = 6;
    }
    const focus = people[0] || "",
      obj = prop ? "props/" + prop : "";
    if (group && /cả ba người/iu.test(text)) people = people.slice(0, 3);
    last = people;
    const page =
      !!focus && /hình .{0,10}(lá|cây)|trang (giấy|sách)/iu.test(text);
    if (page && /lá|cây/iu.test(text))
      pageArt = /lá/iu.test(text) ? "leaf" : "plants/areca_detailed";
    const wheel = /bánh xe|xe đạp/iu.test(text);
    const door = /mở cửa|đóng cửa/iu.test(text);
    const bed = garden && !person && !continuing;
    const target = summary
      ? "summary"
      : comparison
        ? "comparison"
        : page
          ? "page"
          : wheel
            ? "wheel"
            : door
              ? "door"
              : bed
                ? "bed"
                : focus
                  ? "actor"
                  : leaf
                    ? "leaf"
                    : place === "pond_cross_section"
                      ? "pond"
                      : place === "root_cross_section"
                        ? "soil"
                        : obj
                          ? "prop"
                          : "landscape";
    if (obj === "props/book" && /mở|đọc/iu.test(text)) bookOpen = true;
    const supported =
      place === "root_cross_section" ||
      target !== "landscape" ||
      known ||
      intent ||
      /mây|cây|lá|gió|thân|hàng rào/u.test(text) ||
      (/^(?:Nhìn|Hãy|Quan sát|Thử)/u.test(text) && prior);
    const fallback =
      !supported ||
      (focus && !action && !group && !/nói|chào|vui|buồn|khóc/iu.test(text));
    const exhibit =
      !focus && target === "landscape" && !intent && !known
        ? illustrationFor(text, o.seed)
        : null;
    const label = exhibit
      ? "Cảnh " +
        (part.sourceIndex + 1) +
        " · " +
        (exhibit.warning || "Minh họa vật thể, chưa mô phỏng cơ chế.")
      : fallback
        ? "Cảnh " +
          (part.sourceIndex + 1) +
          (focus
            ? " dùng tư thế nghỉ vì chưa nhận diện hành động."
            : " dùng thẻ trích đoạn vì thiếu hình minh họa chính xác.")
        : "";

    const goal = summary
      ? "summary_icons"
      : comparison
        ? "compare_two_conditions"
        : page
          ? "detail_zoom"
          : focus
            ? intent === "step_by_step"
              ? "step_by_step"
              : "actor_action"
            : target === "prop" || wheel || door
              ? "object_focus"
              : target === "pond" && water && !intent
                ? "actor_action"
                : intent && intent !== "compare_two_conditions"
                  ? intent
                  : leaf || bed
                    ? "detail_zoom"
                    : target === "soil"
                      ? "cross_section_reveal"
                      : known
                        ? "environment_wide"
                        : "object_focus";
    const beats = parts(part.text).map(({ start, end, text: quote }, i) => {
      const motion = /nghiêng bình/iu.test(quote)
        ? "hold"
        : /nhìn.+trên tay/iu.test(quote)
          ? "look"
          : actorAction(quote.normalize()) || "idle";
      return {
        id: part.sourceIndex + "." + i,
        sourceStart: part.sourceStart + start,
        sourceEnd: part.sourceStart + end,
        text: quote,
        subject:
          i > 0 && /^(?:cậu bé|em bé|an|the child)(?!\p{L})/iu.test(quote)
            ? people.find(
                (id) =>
                  actors.find((a) => a.id === id)?.character_id ===
                  "character/child",
              ) ||
              focus ||
              target
            : focus || target,
        target: obj || target,
        action: focus ? motion : "idle",
        intent: page && motion === "point" ? "detail_zoom" : goal,
        place,
      };
    });
    if (/chiếc bàn|cạnh bàn/iu.test(text)) table = place;
    const assets = [
      ...new Set(
        [
          ...people.map((id) => actors.find((a) => a.id === id).character_id),
          obj,
          ...(table === place &&
          people.length > 0 &&
          people.length < 3 &&
          !garden &&
          !actors.some(
            (a) => a.id === focus && a.character_id === "character/gardener",
          )
            ? ["props/table"]
            : []),
          ...({
            pond: [
              ...(pond.duck ? ["animals/duck"] : []),
              ...(pond.fish ? ["animals/fish_carp"] : []),
            ],
            soil: ["effects/root_system"],
            comparison: ["buildings/house_detailed"],
            bed: ["plants/vegetable_patch"],
          }[target] || []),
        ].filter(Boolean),
      ),
    ];
    const extra =
      {
        page: ["props/book", ...(pageArt ? [pageArt] : [])],
        leaf: [
          "leaf",
          ...(/giọt|nước|mưa|đọng|hướng xuống/iu.test(text) ? ["drop"] : []),
        ],
        wheel: ["wheel"],
        door: ["buildings/house_detailed"],
        bed: ["luống rau tưới", "drop"],
        summary: [
          "buildings/house_detailed",
          "leaf",
          "animals/fish_carp",
        ].filter(
          (_, i) =>
            i === 0 ||
            o.script
              .slice(0, part.sourceStart)
              .includes(i === 1 ? "lá" : "cá "),
        ),
      }[target] || [];
    const generated = [];
    for (const term of extra) {
      const v = resolveAsset(term);
      if (v.origin === "procedural") {
        const { meta } = generate(v.id);
        generated.push(meta);
        assets.push(meta.id);
      } else
        for (const key of v.parts || [v.id])
          if (!assets.includes(key)) assets.push(key);
    }
    const s = {
      generated,
      ...part,
      speaker: "",
      focus,
      people,
      place,
      light: "day",
      action: beats[0].action,
      beats,
      named,
      prop: obj,
      assets,
      goal,
      ...(/đi khỏi|rời (?:sân|nhà)/iu.test(text) && people.length === 1
        ? { exit: true }
        : {}),
      ...(exhibit ? { exhibit } : {}),
      target: exhibit ? "exhibit" : fallback && !focus ? "excerpt" : target,
      comparison: comparison?.slice(),
      pond: { ...pond },
      direction: dir(text),
      bookOpen,
      pacing: o.pacing,
      mood: /cười|vui/iu.test(text)
        ? "happy"
        : /buồn/iu.test(text)
          ? "sad"
          : "neutral",
      camera:
        people.length > 2 || comparison || wide
          ? "wide"
          : page || intent === "detail_zoom"
            ? "close"
            : intent === "environment_wide"
              ? "pan"
              : "push",
      voice: o.narrator,
      transition: place !== previousPlace ? "fade" : "cut",
      extra: pauseAfter(o, part),
      confidence: fallback ? 0.35 : 0.9,
      warning: label,
      view: "auto",
      diagramMode: "off",
    };
    prior = goal;
    topic = s.target;
    return s;
  });
  directLessons(shots, o, concepts);
  if (o.language === "en") for (const s of shots) s.locale = "en";
  for (const s of shots) if (s.warning) warning.push(s.warning);
  const board = {
    lang: o.language,
    concepts,
    actors: lockCast(actors, o.language, previous),
    absent: previous.filter((a) => !actors.some((v) => v.name === a.name)),
    shots,
    warning,
    revision,
    preset: "knowledge",
    planner: o.language === "en" ? "en-1" : "vi-3",
  };
  if (o.story) annotate(board, o);
  board.master = structuredClone(describeMaster(board));
  return board;
}
export function timedBeats(s, track, frames, fps, lead, rate) {
  const spaces = track.phones.filter((p) => p.phone === " ");
  const words = (text) => text.trim().split(/\s+/u).length;
  let at = 0;
  return s.beats.map((b, i) => {
    const n = words(s.text.slice(0, b.sourceEnd - s.sourceStart));
    const sample =
      spaces.length === words(s.text) - 1 ? spaces[n - 1]?.end : undefined;
    const ideal = Math.round(
      sample ? ((lead + sample) * fps) / rate : (frames * n) / words(s.text),
    );
    const from = at;
    at =
      i === s.beats.length - 1
        ? frames
        : Math.max(at + 1, Math.min(frames - s.beats.length + i + 1, ideal));
    return { ...b, from, end: at };
  });
}
