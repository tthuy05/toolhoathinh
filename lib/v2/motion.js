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
  if (seated || act === "sit" || (active && s.sitAfter)) {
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
  if (a.id === s.focus) {
    if (s.view && s.view !== "auto")
      return s.view === "left" ? "right" : s.view;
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
  return s.both ||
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
  await textures.prepare([chair.file, ...(prop ? [prop.file] : [])]);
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
      const tr = { scale, dir, x: pos.x + pose.dx * dir, y: pos.y };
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
    if (prop && slots.has(s.owner)) {
      const from = slots.get(s.owner),
        to = slots.get(s.receiver) || from;
      let f = s.action === "give" ? ease((t - transferAt + 0.08) / 0.16) : 0;
      const holder = players.find((p) => p.a.id === s.owner);
      const k =
        holder.pos.scale *
        pack.characters[holder.a.character_id].recommended_scene_scale;
      const width =
        k *
        (["props/hoe", "props/shovel", "props/fish_net"].includes(s.object)
          ? 68
          : 35);
      const height = (width * prop.viewBox[3]) / prop.viewBox[2];
      const x = from.x + (to.x - from.x) * f;
      let y = from.y + (to.y - from.y) * f;
      if (["pick_up", "put_down"].includes(s.action)) {
        const ground =
          s.action === "pick_up"
            ? 1 - ease((t - 0.33) / 0.2)
            : ease((t - 0.45) / 0.22);
        y += (holder.pos.y - height / 2 - y) * ground;
      }
      ctx.drawImage(
        textures.get(prop.file),
        x - width / 2,
        y - height / 2,
        width,
        height,
      );
    }
    return slots;
  };
}
