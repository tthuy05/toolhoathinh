import { createHash } from "node:crypto";
import { pack, revision, motions, scene } from "../v2/pack.js";
import { compose } from "../knowledge/composition.js";
import { p, styleId } from "./style.js";

export function identityRecord(id, variant = "base") {
  const character = pack.characters[id],
    a = pack.assets[id];
  if (!character?.views && !a?.file) throw Error("Không có mẫu " + id);
  if (
    !["base", "white", "diving"].includes(variant) ||
    (variant !== "base" && id !== "animals/duck")
  )
    throw Error("Biến thể chưa có");
  const descriptor = {
    version: 1,
    asset_id: id,
    revision,
    variant,
    styleId,
    family: character ? "character" : a.type,
    portrait: character?.views.front.preview || a.file,
    dimensions: character?.canvas || a.viewBox.slice(2),
    colors: character
      ? [character.shirt, character.pants]
      : id === "animals/duck"
        ? variant === "diving"
          ? [p.night, p.metal, p.ink]
          : [p.cloud, p.honey, p.ink]
        : [p.ink],
    views: character ? Object.keys(character.views) : ["right"],
    rig: character
      ? Object.values(character.views).map((v) => v.rig)
      : a.suggested_animation_pivots_xy || {},
    actions: character
      ? Object.keys(motions)
      : id === "animals/duck"
        ? variant === "diving"
          ? ["dive"]
          : [
              "shore",
              "enter",
              "float",
              "swim",
              "turn",
              "paddle",
              "stop",
              "preen",
              "feet",
            ]
        : ["place", "hold"],
  };
  return {
    ...descriptor,
    key: createHash("sha256")
      .update(JSON.stringify(descriptor))
      .digest("hex")
      .slice(0, 24),
  };
}

function flock(previous, s) {
  let ducks = previous.map((d) => ({
    ...d,
    transition: null,
    from: d.x,
    origin: d.zone,
    action: d.zone === "shore" ? "shore" : "float",
  }));
  const text = (s.visualText || s.text).normalize();
  const second =
    /vịt (?:khác|thứ hai)|con thứ hai|another duck|second duck/iu.test(text);
  const count =
    /hai (?:chú |con )?vịt|two (?:white )?ducks/iu.test(text) || second ? 2 : 1;
  const next = identityRecord("animals/duck", "white");
  while (ducks.length < count) {
    const i = ducks.length;
    const x = count === 1 ? 0.48 : i ? 0.69 : 0.31;
    ducks.push({
      instance_id: "duck@" + (i + 1),
      identity: next.key,
      x,
      from: x,
      dir: i ? -1 : 1,
      origin: "water",
      zone: "water",
      action: "float",
    });
  }
  const subject = second
    ? 1
    : /đầu tiên|thứ nhất/iu.test(text)
      ? 0
      : ducks.findIndex((d) => d.focus);
  const plural = /cả hai|hai (?:con |chú )?vịt|chúng|both ducks/iu.test(text);
  for (const [i, d] of ducks.entries()) {
    d.focus = i === Math.max(0, subject);
    if (ducks.length === 2 && d.zone === "water")
      d.from = d.x = i ? Math.max(0.69, d.x) : Math.min(0.31, d.x);
    if (!d.focus && !plural) continue;
    if (/(?:trên|ở|đứng|từ) bờ|on the bank/iu.test(text)) {
      d.bank = true;
      d.origin = d.zone = "shore";
      d.x = d.from = i ? 0.78 : 0.22;
      d.action = "shore";
    }
    if (
      /xuống (?:ao|nước)|ra (?:giữa )?ao|vào nước|enters the water/iu.test(text)
    ) {
      d.zone = "water";
      d.action = d.origin === "shore" ? "enter" : "swim";
      d.x = ducks.length === 1 ? 0.48 : i ? 0.69 : 0.31;
    } else if (
      /bơi|swim/iu.test(text) &&
      !/(?:ngừng|không|dừng) bơi/iu.test(text)
    ) {
      d.action = "swim";
      d.zone = "water";
      d.x = ducks.length === 1 ? Math.min(0.68, d.x + 0.13) : i ? 0.67 : 0.33;
    }
  }
  if (s.waterAction === "dive")
    return [
      {
        instance_id: "diver@1",
        bank: previous.some((d) => d.bank),
        identity: identityRecord("animals/duck", "diving").key,
        from: 0.266,
        x: 0.72,
        dir: 1,
        origin: "water",
        zone: "water",
        action: "dive",
        focus: true,
      },
    ];
  if (s.waterAction) {
    for (const d of ducks)
      if (d.focus) {
        d.action = s.waterAction === "sink" ? "float" : s.waterAction;
        if (d.action === "float") d.x = d.from;
        if (s.waterAction === "sink" && ducks.length === 1)
          d.x = d.from = 0.368;
        if (d.action === "paddle" && ducks.length === 1) {
          d.from = Math.min(0.43, d.from);
          d.x = 0.61;
        }
        if (d.action === "stop" && ducks.length === 1)
          d.x = Math.min(0.64, d.from + 0.03);
      }
  }
  for (const d of ducks)
    if (d.action === "stop") {
      d.transition = "stop";
      d.action = "float";
    }
  return ducks;
}

function anchorPairs(rows) {
  // A cut on a handoff must not change the distance between the same two marks.
  for (let i = 0; i < rows.length; i++) {
    const { s, cast } = rows[i];
    if (cast.length !== 2 || !s.beats.some((b) => b.action === "give"))
      continue;
    for (const step of [-1, 1])
      for (let j = i; j >= 0 && j < rows.length; j += step) {
        const row = rows[j];
        if (
          row.s.place !== s.place ||
          row.cast.length !== 2 ||
          row.cast.some((a, k) => a.id !== cast[k].id)
        )
          break;
        row.s.pair = true;
        if (
          step === -1 &&
          rows[j - 1]?.cast.length === 1 &&
          rows[j - 1].cast[0].id === cast[0].id &&
          rows[j - 1].s.place === s.place
        )
          rows[j - 1].s.leadMark = true;
      }
  }
}

export function continuity(rows, portrait = false) {
  if (!rows.length || !rows.every(({ s }) => s.beats)) return rows;
  anchorPairs(rows);
  const tables = new Set(),
    known = new Map(),
    props = new Map(),
    ponds = new Map(),
    stones = new Set();
  const actorKey = (a) => {
    if (!known.has(a.character_id))
      known.set(a.character_id, identityRecord(a.character_id));
    return known.get(a.character_id).key;
  };
  for (const { s, cast } of rows) {
    const location = s.place + "@1",
      l = scene(s.place, portrait ? "9x16" : "16x9");
    if (
      (s.target === "pond" || s.goal === "forces" || s.lesson) &&
      s.pond.duck
    ) {
      if (s.waterAction === "sink") stones.add(location);
      if (stones.has(location)) s.stone = "rock@1";
      s.ducks = flock(ponds.get(location) || [], s);
      if (s.waterAction !== "dive") ponds.set(location, s.ducks);
    }
    if (s.waterAction === "sink" && !s.pond.duck) {
      s.stone = "rock@1";
      s.ducks = [];
      stones.add(location);
    }
    if (s.assets.includes("props/table")) tables.add(location);
    if (cast.length && tables.has(location))
      s.table = {
        instance_id: "table@" + location,
        x: l.canvas[0] * 0.071,
        width: Math.min(280, l.canvas[0] * 0.21),
      };
    const marks = compose(l, cast, s);
    let asset = s.object;
    if (!asset && s.prop && s.focus) asset = s.prop;
    if (asset) {
      const prior = props.get(asset);
      const take = s.beats.some((b) =>
        ["hold", "give", "pick_up"].includes(b.action),
      );
      if (prior?.mode === "world" && !take) {
        delete s.object;
        delete s.owner;
        delete s.instance;
        asset = "";
      } else if (s.owner) {
        const object = {
          instance_id: asset + "@1",
          asset,
          identity: identityRecord(asset).key,
          owner: s.owner,
          mode: "held",
          slot: "hand_r",
          location,
        };
        if (s.action === "pick_up" && prior?.location === location)
          s.fromGround = prior.anchor;
        props.set(asset, object);
      }
    }
    s.resting = [...props.values()].filter(
      (a) => a.location === location && a.mode === "world",
    );
    const seats = new Set(s.seats);
    s.states = s.beats.map((b) => {
      const events = [];
      if (b.action === "sit") seats.add(s.focus);
      if (["walk", "run", "stand"].includes(b.action)) seats.delete(s.focus);
      let item = props.get(asset);
      if (item && s.owner) {
        if (b.action === "give" && s.receiver) {
          events.push({
            mode: "transferring",
            instance_id: item.instance_id,
            from: item.owner,
            to: s.receiver,
            at: motions.give.events.find((e) => e.transfer_prop).at,
          });
          item = { ...item, owner: s.receiver };
        }
        if (b.action === "put_down") {
          const mark = marks.find((m) => m.id === item.owner);
          if (mark) {
            const who = cast.find((a) => a.id === item.owner);
            const scale =
              mark.scale *
              pack.characters[who.character_id].recommended_scene_scale;
            const width =
              scale *
              (asset === "props/watering_can"
                ? 35 * 1.65
                : /hoe|shovel|fish_net/.test(asset)
                  ? 68
                  : 35);
            const anchor = { x: mark.x + mark.dir * width, y: mark.y, width };
            item = {
              ...item,
              mode: "world",
              owner: null,
              slot: "ground",
              anchor,
              open: s.bookOpen,
            };
            s.ground = anchor;
          }
        }
        props.set(asset, item);
      }
      const objects = [...props.values()].map((a) =>
        a.location === location && (!a.owner || s.people.includes(a.owner))
          ? a
          : { ...a, mode: "hidden" },
      );
      const actors = cast.map((a, k) => {
        const m = marks[k];
        return {
          instance_id: a.id,
          identity: actorKey(a),
          x: m.x,
          y: m.y,
          scale: m.scale,
          facing: m.dir,
          pose: seats.has(a.id) ? "sit" : a.id === s.focus ? b.action : "idle",
          emotion: a.id === s.focus ? s.mood : "neutral",
          carried_prop:
            objects.find((v) => v.owner === a.id && v.mode === "held")
              ?.instance_id || null,
        };
      });
      for (const who of actors)
        if (seats.has(who.instance_id))
          events.push({
            mode: "attached",
            instance_id: "chair@" + who.instance_id,
            to: who.instance_id,
            slot: "root",
          });
      return {
        version: 1,
        beat: b.id,
        location,
        actors,
        objects,
        events,
        animals: s.ducks || [],
      };
    });
  }
  return rows;
}
