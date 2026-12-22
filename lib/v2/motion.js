import { pack, motions } from "./pack.js";
import { Textures, drawRig, prepareRig } from "./rig.js";
const clamp = (x) => Math.max(0, Math.min(1, x));
export const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export function sample(keys, t) {
  let i = keys.findIndex((k) => k[0] >= t);
  if (i < 0) return keys.at(-1)[1];
  if (!i) return keys[0][1];
  const [a, x] = keys[i - 1],
    [b, y] = keys[i];
  return x + (y - x) * ease((t - a) / (b - a));
}
function apply(pose, name, t, filter = () => true) {
  const clip = motions[name];
  if (!clip) return;
  for (const [key, keys] of Object.entries(clip.tracks))
    if (filter(key)) pose.angles[key] = sample(keys, t);
  for (const e of clip.events || []) {
    if (t < e.at) break;
    if (e.hand_r) pose.hands.hand_r = e.hand_r;
    if (e.expression) pose.expression = e.expression;
  }
}
const aliases = {
  talk: "talk_gesture",
  gesture: "talk_gesture",
  look: "look_up",
  shake: "shake_head",
  think: "nod",
  laugh: "celebrate",
  read: "hold",
  write: "hold",
  drink: "hold",
  eat: "hold",
  cry: "shake_head",
  pick_up: "hold",
  put_down: "hold",
};
const emotions = { smile: "happy", surprise: "surprised", think: "thinking" };
// Solve the thigh and shin against a fixed world point in the stance phase.
// The swing foot advances two half-steps and clears the ground.
function gait(pose, r, t, travel, run) {
  const steps = Math.max(2, Math.round(travel / (run ? 32 : 23)));
  const d = steps * ease(t),
    i = Math.min(steps - 1, Math.floor(d)),
    u = d - i;
  const lift = Math.sin(u * Math.PI) ** 2;
  pose.dx = ((d - steps) * travel) / steps;
  apply(pose, run ? "run" : "walk", (d / 2) % 1);
  pose.drop =
    (4 + (run ? 10 : 4) * (1 - lift)) * Math.min(1, d * 2, (steps - d) * 2);
  for (const [n, side] of ["l", "r"].entries()) {
    const swing = i % 2 === n;
    const x = swing
      ? Math.max(0, i - 1) +
        (Math.min(i + 1, steps) - Math.max(0, i - 1)) * ease(u)
      : i;
    const dx = ((x - d) * travel) / steps;
    const joint = (id) =>
      r.layers.find((l) => l.id === id + "_" + side).pivot_rest_xy[1];
    const a = joint("shin") - joint("thigh"),
      b = joint("foot") - joint("shin");
    const dy = a + b - pose.drop - (swing ? lift * (run ? 18 : 10) : 0);
    const knee = Math.acos(
      Math.max(
        -1,
        Math.min(1, (dx * dx + dy * dy - a * a - b * b) / (2 * a * b)),
      ),
    );
    const thigh =
      Math.atan2(-dx, dy) -
      Math.atan2(b * Math.sin(knee), a + b * Math.cos(knee));
    pose.angles["thigh_" + side] = (thigh * 180) / Math.PI;
    pose.angles["shin_" + side] = (knee * 180) / Math.PI;
    pose.angles["foot_" + side] = (-(thigh + knee) * 180) / Math.PI;
  }
}
export const transferAt = motions.give.events.find((e) => e.transfer_prop).at;
export function perform(r, actor, s, t, time, mouth, travel) {
  const active = s.focus === actor.id || s.both;
  const act = active ? s.action : "idle",
    clip = aliases[act] || act;
  const seated = s.seats?.includes(actor.id);
  const pose = {
    angles: {},
    hands: {},
    dx: 0,
    drop: 0,
    expression: active ? emotions[s.mood] || s.mood || "neutral" : "neutral",
    blink: (time + (actor.recipe % 7) * 0.41 + 0.5) % 3.35 < 0.12,
  };
  const playing = motions[clip];
  const at = playing?.loop ? (time / playing.duration_sec) % 1 : t;
  apply(
    pose,
    "idle",
    (time / motions.idle.duration_sec + (actor.recipe % 5) * 0.2) % 1,
  );
  if (act === "walk" || act === "run") gait(pose, r, t, travel, act === "run");
  else if (clip !== "idle") apply(pose, clip, at);
  if (act === "jump") pose.drop = -Math.sin(Math.PI * t) * 45;
  if (act === "cry" || act === "laugh") pose.expression = act;
  if (act === "think") pose.expression = "thinking";
  if (act === "lean" || act === "work" || act === "water") {
    const tilt =
      act === "work" ? Math.sin(2 * Math.PI * t) ** 2 : Math.sin(Math.PI * t);
    pose.angles.torso = tilt * (act === "lean" ? 24 : 13);
    pose.angles.head = tilt * 8;
    if (act === "work") pose.angles.upper_arm_r = -45 - tilt * 34;
  }
  if (act === "stand" && seated) {
    apply(pose, "sit", 1 - ease(t));
    pose.seat = true;
    pose.drop = 25 * (1 - Math.cos((pose.angles.thigh_l * Math.PI) / 180));
  }
  if (act === "smile") pose.expression = "happy";
  if (act === "look" && s.object === "props/book") pose.angles.head = 10;
  if (act === "read") pose.angles.head = 9;
  if (act === "write") pose.angles.forearm_r += 10 * Math.sin(time * 13);
  if (act === "eat" || act === "drink")
    pose.angles.forearm_r -= 45 * Math.sin(t * Math.PI);
  if (act === "pick_up" || act === "put_down") {
    const bend = Math.sin(t * Math.PI);
    pose.angles.torso = 42 * bend;
    pose.angles.upper_arm_r = -42 * bend;
    pose.angles.forearm_r = 0;
    pose.drop = 22 * bend;
    for (const side of ["l", "r"]) {
      pose.angles["thigh_" + side] = -55 * bend;
      pose.angles["shin_" + side] = 110 * bend;
      pose.angles["foot_" + side] = -55 * bend;
    }
  }
  if ((seated && act !== "stand") || act === "sit" || (active && s.sitAfter)) {
    const amount = seated
      ? 1
      : clamp((t - (s.sitAfter ? 0.36 : 0)) / (s.sitAfter ? 0.54 : 0.72));
    apply(pose, "sit", amount, (k) => k !== "torso" || act === "sit");
    pose.drop = 25 * (1 - Math.cos((pose.angles.thigh_l * Math.PI) / 180));
    pose.seat = true;
  }
  // A continuing grip takes priority over an automatic conversational arm swing.
  const giving = s.action === "give",
    recipient = giving && s.receiver === actor.id;
  if (
    s.owner === actor.id &&
    !s.placed &&
    ![
      "give",
      "read",
      "write",
      "drink",
      "eat",
      "pick_up",
      "put_down",
      "hold",
    ].includes(act)
  )
    apply(pose, "hold", 1);
  if (s.beats && s.owner === actor.id && act === "point") {
    pose.angles.upper_arm_l = -55;
    pose.angles.forearm_l = -30;
    pose.hands.hand_l = "point";
  }
  if (recipient) {
    const f = ease((t - 0.18) / 0.32),
      end = ease((t - 0.6) / 0.4);
    const reach =
      pack.characters[actor.character_id].recommended_scene_scale < 0.9
        ? 101
        : 81;
    pose.angles.upper_arm_r = -reach * f + (reach - 35) * end;
    pose.angles.forearm_r = -14 * f - 51 * end;
    pose.hands.hand_r = t < transferAt ? "open" : "grip";
  }
  if (
    s.beats &&
    active &&
    ["point", "wave", "look", "gesture", "work"].includes(act) &&
    s.owner !== actor.id
  ) {
    const blend = ease(t * 6) * ease((1 - t) * 6);
    for (const key of Object.keys(pose.angles))
      if (/head|arm/.test(key)) pose.angles[key] *= blend;
  }
  if (s.beats && s.action === "look" && s.owner) pose.angles.head = 12;
  if (act === "give" && t < transferAt) pose.hands.hand_r = "grip";
  if (s.speaker === actor.id && r.view !== "back" && mouth)
    pose.mouth =
      typeof mouth === "string"
        ? mouth
        : ["rest", "small", "FV", "I", "E", "U", "O", "A", "A"][
            Math.min(8, mouth)
          ];
  return pose;
}
export function viewFor(a, s, dir, t) {
  if (s.beats && s.people.length > 2 && s.action === "look" && s.owner)
    return "right";
  if (a.id === s.focus) {
    if (s.view && s.view !== "auto")
      return s.view === "left" ? "right" : s.view;
    if (
      s.beats &&
      [
        "water",
        "hold",
        "stand",
        "lean",
        "work",
        "pick_up",
        "put_down",
      ].includes(s.action)
    )
      return "right";
    if (s.action === "turn")
      return t < 0.28 ? "front" : t < 0.65 ? "right" : "back";
    if (
      ["sit", "walk", "run", "give", "look", "read", "drink", "eat"].includes(
        s.action,
      ) ||
      s.sitAfter
    )
      return "right";
    if (s.speaker || s.action === "wave" || s.action === "gesture")
      return "front";
  }
  return (s.beats && s.people.length === 2) ||
    s.both ||
    s.seats?.includes(a.id) ||
    s.action === "give" ||
    s.speaker ||
    dir < 0
    ? "right"
    : "front";
}
export async function prepareActors(
  cast,
  s,
  positions,
  textures = new Textures(),
) {
  const players = [];
  for (const [i, a] of cast.entries()) {
    const pos = positions[i],
      views = {};
    for (const name of new Set(
      [0, 0.4, 1].map((t) => viewFor(a, s, pos.dir, t)),
    ))
      views[name] = await prepareRig(textures, a.character_id, name, true);
    players.push({ a, pos, views });
  }
  const prop = pack.assets[s.object],
    chair = pack.assets["props/chair"];
  await textures.prepare([
    chair.file,
    ...(s.resting || []).map(
      (it) =>
        pack.assets[
          it.asset === "props/book" && !it.open ? "props/closed_book" : it.asset
        ].file,
    ),
    ...(s.beats && s.object === "props/book"
      ? [pack.assets["props/closed_book"].file]
      : []),
    ...(prop ? [prop.file] : []),
  ]);
  return (ctx, t, time, mouth) => {
    const slots = new Map();
    for (const { a, pos, views } of players) {
      const view = viewFor(a, s, pos.dir, t),
        r = views[view];
      const dir =
        a.id === s.focus && s.view === "left"
          ? -1
          : a.id === s.focus && s.view === "right"
            ? 1
            : pos.dir;
      const scale =
        pos.scale * pack.characters[a.character_id].recommended_scene_scale;
      const pose = perform(r, a, s, t, time, mouth, pos.travel / scale);
      const tr = {
        scale,
        dir,
        x: pos.x + (pose.dx + (pos.crossing === "exit" ? pos.travel : 0)) * dir,
        y:
          pos.doorY && s.action === "walk"
            ? pos.doorY + (pos.y - pos.doorY) * ease(t)
            : pos.y,
      };
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.scale(dir * scale, scale);
      ctx.fillStyle = pack.style.palette.ink + "30";
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (pose.seat) ctx.drawImage(textures.get(chair.file), -53, -86, 92, 92);
      ctx.restore();
      slots.set(a.id, drawRig(ctx, textures, r, tr, pose).right);
    }
    for (const it of s.resting || []) {
      const a =
        pack.assets[
          it.asset === "props/book" && !it.open ? "props/closed_book" : it.asset
        ];
      const { x, y, width } = it.anchor,
        height = (width * a.viewBox[3]) / a.viewBox[2];
      ctx.drawImage(
        textures.get(a.file),
        x - width / 2,
        y - height,
        width,
        height,
      );
    }
    if (prop && slots.has(s.owner)) {
      const from = slots.get(s.owner),
        to = slots.get(s.receiver) || from;
      let f = s.action === "give" ? ease((t - transferAt + 0.08) / 0.16) : 0;
      const holder = players.find((p) => p.a.id === s.owner);
      const k =
        holder.pos.scale *
        pack.characters[holder.a.character_id].recommended_scene_scale;
      const width =
        (s.beats && s.object === "props/watering_can" ? 1.65 : 1) *
        k *
        (["props/hoe", "props/shovel", "props/fish_net"].includes(s.object)
          ? 68
          : 35);
      const height = (width * prop.viewBox[3]) / prop.viewBox[2];
      let x = from.x + (to.x - from.x) * f;
      let y = from.y + (to.y - from.y) * f;
      if (s.placed || ["pick_up", "put_down"].includes(s.action)) {
        const ground = s.placed
          ? 1
          : s.action === "pick_up"
            ? 1 - ease((t - 0.33) / 0.2)
            : ease((t - 0.45) / 0.22);
        const anchor = s.action === "pick_up" ? s.fromGround : s.ground;
        if (s.beats)
          x +=
            ((anchor?.x ?? holder.pos.x + holder.pos.dir * width) - x) * ground;
        y += ((anchor?.y ?? holder.pos.y) - height / 2 - y) * ground;
      }
      if (s.beats && s.object === "props/watering_can") {
        const d = holder.pos.dir,
          turn = s.action === "water" ? 0.92 * Math.sin(Math.PI * t) : 0;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(-d, 1);
        ctx.rotate(-turn);
        ctx.drawImage(
          textures.get(prop.file),
          -width * 0.84,
          -height * 0.6,
          width,
          height,
        );
        if (turn > 0.15) {
          const xx = -width * 0.77,
            yy = -height * 0.29;
          const originX = x - d * (xx * Math.cos(turn) + yy * Math.sin(turn)),
            originY = y - xx * Math.sin(turn) + yy * Math.cos(turn);
          ctx.restore();
          ctx.save();
          ctx.fillStyle = pack.style.palette.blue;
          for (let i = 0; i < 12; i++) {
            const u = (time * 1.7 + i / 12) % 1;
            ctx.beginPath();
            ctx.ellipse(
              originX + d * u * width * (0.26 + 0.04 * (i % 4)),
              originY + (holder.pos.y - width * 0.33 - originY) * u * u,
              4,
              7,
              0.1,
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
        }
        ctx.restore();
        return slots;
      }
      const open =
        s.action === "read" && /mở/iu.test(s.text)
          ? ease(t * 1.5)
          : s.bookOpen
            ? 1
            : 0;
      if (s.beats && s.object === "props/book" && open < 1) {
        const size = width * (0.82 + 0.18 * open);
        ctx.drawImage(
          textures.get(pack.assets["props/closed_book"].file),
          x - size / 2,
          y - height / 2,
          size,
          height,
        );
        if (!open) return slots;
        ctx.save();
        ctx.globalAlpha = open;
      }
      ctx.drawImage(
        textures.get(prop.file),
        x - width / 2,
        y - height / 2,
        width,
        height,
      );
      if (s.beats && s.object === "props/book" && open > 0 && open < 1)
        ctx.restore();
    }
    return slots;
  };
}
