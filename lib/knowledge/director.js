import { narration } from "./speech.js";
import { roles, lockCast } from "../v2/rig.js";
import { revision } from "../v2/pack.js";
import { canonical, things, scenes } from "../v2/director.js";
const aliases = new Map(
  Object.entries(roles).flatMap(([id, words]) =>
    words.split("|").map((w) => [w, id]),
  ),
);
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
  give: "đưa|trao",
  point: "chỉ vào|chỉ về",
  walk: "bước|đi từ|đi đến",
  wave: "vẫy",
  nod: "gật",
  hold: "cầm",
  read: "mở sách|đọc",
  look: "nhìn",
  sit: "ngồi",
};
export function knowledge(o, previous = []) {
  const actors = [],
    warning = [];
  let place = "village_yard",
    last = [];
  const shots = narration(o.script).map((part) => {
    const { text } = part,
      named = [];
    for (const m of text.matchAll(regex)) {
      const w = m[0].toLowerCase(),
        role = aliases.get(w);
      if (["ba", "mai", "lan", "an", "minh"].includes(w) && m[0] === w)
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
      named.push(a.id);
    }
    place = first(text, scenes) || place;
    let people = /mọi người|cả .+ người/iu.test(text)
      ? actors.map((a) => a.id).slice(0, 4)
      : named.length
        ? [...new Set([...named, ...last])].slice(0, 2)
        : [];
    last = people;
    const obj = first(text, things);
    return {
      ...part,
      speaker: "",
      focus: people[0] || "",
      people,
      place,
      light: "day",
      action: first(text, actions) || "idle",
      prop: obj ? "props/" + obj : "",
      mood: /cười/iu.test(text) ? "smile" : "neutral",
      camera: people.length > 1 ? "wide" : "push",
      voice: o.narrator,
      transition: "cut",
      extra: 0,
      confidence: 0.9,
      view: "auto",
      diagramMode: "off",
    };
  });
  return {
    lang: "vi",
    actors: lockCast(actors, "vi", previous),
    absent: previous.filter((a) => !actors.some((v) => v.name === a.name)),
    shots,
    warning,
    revision,
    preset: "knowledge",
  };
}
