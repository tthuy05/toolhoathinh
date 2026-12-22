import { p, oval, shape, at } from "./style.js";
import { ease } from "./layout.js";
import { documentOf, pack } from "../v2/pack.js";
const { sin, cos, PI } = Math;
const model = pack.assets["animals/duck"];
const source = documentOf(model.file);
const outline = (group) =>
  source
    .getElementById(group)
    .getElementsByTagName("path")[0]
    .getAttribute("d");
const body = outline("body"),
  wing = outline("wing");
const [wx, wy] = model.suggested_animation_pivots_xy.wing;
export const duckRevision = "waterfowl-2";

export function movement(text) {
  const t = text.normalize().toLowerCase();
  if (
    /ngừng (?:bơi|chèo|đạp)|dừng (?:chân|bơi|chèo|đạp)|stop(?:s|ped)? paddling/.test(
      t,
    )
  )
    return "stop";
  if (
    /không (?:cần |hề |còn )?(?:lặn|bơi|chìm|chèo)|không phải .*chỉ bơi|not (?:every|all)|without sinking/.test(
      t,
    )
  )
    return "float";
  if (/loài vịt lặn|vịt lặn|diving ducks?|lặn xuống/.test(t)) return "dive";
  if (/mỏ (?:để )?(?:chải|rỉa)|rỉa (?:bộ )?lông|preen/.test(t)) return "preen";
  if (/ngoái|quay đầu|turns? (?:its )?head/.test(t)) return "turn";
  if (
    /đẩy nước|chèo (?:chân|nước)|push water|paddl(?:e|ing) forward|chân .*di chuyển/.test(
      t,
    )
  )
    return "paddle";
  if (
    /(?:stone|rock|pebble).*?(?:does not|doesn['’]t|never|cannot) (?:sink|drop)/.test(
      t,
    )
  )
    return;
  if (/(?:viên|hòn) đá.*chìm|(?:stone|rock|pebble).*?(?:sink|drops?)/.test(t))
    return "sink";
  if (/chân (?:vịt )?có màng|webbed feet/.test(t)) return "feet";
}

export function tracksFor(s, frames) {
  const events = [];
  for (const d of s.ducks || []) {
    const event = (action, a, b, subject = d.instance_id, state = d.zone) => {
      const start = Math.min(frames - 1, Math.round(frames * a));
      events.push({
        version: duckRevision,
        instance: subject,
        sourceBeat:
          s.beats.find((b) => start >= b.from && start < b.end)?.id ||
          s.beats[0].id,
        action,
        start,
        end: Math.min(frames, Math.max(start + 1, Math.round(frames * b))),
        endState: state,
      });
    };
    if (d.transition === "stop") {
      event("paddle", 0, 0.32);
      event("float", 0.32, 1);
    } else if (d.action === "dive") {
      event("descend", 0, 0.42, d.instance_id, "submerged");
      event("forage", 0.42, 0.61, d.instance_id, "submerged");
      event("surface", 0.61, 1);
    } else event(d.action, 0, 1);
  }
  if (s.waterAction === "sink")
    events.push({
      version: duckRevision,
      instance: "rock@1",
      sourceBeat:
        s.beats.find((b) => /đá|stone|rock/iu.test(b.text))?.id ||
        s.beats[0].id,
      action: "sink",
      start: Math.floor(frames * 0.1),
      end: Math.ceil(frames * 0.8),
      endState: "bed",
    });
  return events;
}

export function duckPose(d, t, seconds) {
  const dive = d.action === "dive",
    walk = d.action === "enter",
    preen = d.action === "preen";
  const u = ease(t);
  const stroke =
    d.transition === "stop"
      ? 1 - ease((t - 0.03) / 0.29)
      : ["paddle", "swim", "dive"].includes(d.action)
        ? 1
        : 0;
  const depth = dive ? ease((t - 0.05) / 0.37) - ease((t - 0.61) / 0.33) : 0;
  const level = d.zone === "shore" ? 0 : walk ? ease((t - 0.32) / 0.55) : 1;
  const angle = dive
    ? 1.19 * (ease((t - 0.02) / 0.22) - ease((t - 0.57) / 0.1)) -
      0.66 * sin(PI * ease((t - 0.65) / 0.34)) +
      0.07 * sin(t * 51) * sin(PI * ease((t - 0.39) / 0.22))
    : 0;
  const turn = preen
    ? ease(t / 0.21) - ease((t - 0.8) / 0.2)
    : d.action === "turn"
      ? sin(PI * u)
      : 0;
  const bend = preen ? turn * (0.85 + 0.15 * cos(seconds * 6)) : 0;
  const x = dive
    ? d.from +
      (0.48 - d.from) * ease(t / 0.43) +
      (d.x - 0.48) * ease((t - 0.59) / 0.41)
    : d.from + (d.x - d.from) * (d.transition === "stop" ? ease(t / 0.36) : u);
  const feet = [-1, 1].map((side, i) => {
    const phase = seconds * 8 + PI * i;
    const stride = sin(phase),
      lift = Math.max(0, cos(phase));
    if (level < 0.5) {
      const step = walk ? sin(t * PI * 12 + PI * i) : 0;
      return {
        x: 94 + side * 12 + 14 * step,
        y: 132 - (walk ? 8 * Math.max(0, cos(t * PI * 12 + PI * i)) : 0),
        angle: 0,
        spread: 0.7,
      };
    }
    return {
      x: 88 + side * 12 + stride * 18 * stroke,
      y: 128 + stroke * (3 - 9 * lift),
      angle: 0.36 + stroke * (1.13 * stride + 0.42),
      spread: d.action === "feet" ? 1 : 0.77 + stroke * (0.2 - 0.55 * lift),
    };
  });
  return {
    x,
    feet,
    level,
    angle,
    turn,
    bend,
    depth,
    stroke,
    active: stroke > 0,
    blink: seconds % 3.1 > 2.98,
    wing: sin(seconds * 2) * 0.034 + bend * 0.14,
    head: sin(seconds * 1.9) * 0.052,
  };
}
function legs(c, q, diver) {
  for (const [i, foot] of q.feet.entries()) {
    const color = diver ? p.metal : i ? p.honey : "#BC783A";
    const x = i ? 107 : 83;
    shape(
      c,
      `M${x - 2} 104L${foot.x - 2} ${foot.y}L${foot.x + 2} ${foot.y}L${x + 2} 104Z`,
      color,
      p.ink,
      1.5,
    );
    at(
      c,
      foot.x,
      foot.y,
      1,
      () => {
        c.scale(1, foot.spread);
        shape(c, "M0 -2L17 -6Q15 -1 20 2Q16 3 17 8L-2 3Z", color, p.ink, 1.6);
        shape(c, "M1 1L14 -1M1 1L14 4", null, p.brown, 1);
      },
      foot.angle,
    );
  }
}
function neck(c, q, diver) {
  const white = diver ? p.night : p.cloud;
  const x = 137 - 34 * q.turn - 14 * q.bend,
    y = 36 + 5 * q.turn + 20 * q.bend;
  // A curved neck follows the head while its base remains inside the breast.
  shape(
    c,
    `M112 82 Q${106 - 14 * q.turn} 67 ${x - 13} ${y + 6} L${x + 10} ${y + 7} Q${134 + 4 * q.turn} 67 131 87`,
    white,
  );
  at(
    c,
    x,
    y,
    1,
    () => {
      const yaw = cos(PI * q.turn);
      const side = yaw < 0 ? -1 : 1;
      const profile = Math.abs(yaw);
      oval(c, 0, 0, 21, 19, white, p.ink, 2.5);
      shape(c, "M-11 9Q-13 18 -8 23L10 21L12 9Z", white, null);
      if (!diver) oval(c, side * 3, 5, 6, 3, p.rose);
      at(
        c,
        side * (12 * profile + 3),
        6,
        0.55 + 0.45 * profile,
        () => {
          shape(
            c,
            "M0 -6Q15 -3 25 1Q23 7 0 6Z",
            diver ? p.metal : p.honey,
            p.ink,
            2,
          );
          shape(c, "M5 2L21 2", null, p.brown, 1);
        },
        0,
        side,
      );
      for (let i of profile < 0.35 ? [-1, 1] : [side]) {
        if (q.blink)
          shape(c, `M${i * 9 - 3} -4q3 3 6 0`, null, diver ? p.sun : p.ink, 2);
        else {
          oval(c, i * 9, -4, 3.25, 3.5, diver ? p.sun : p.ink);
          oval(c, i * 9 + 1, -5, 1, 1, p.cloud);
        }
      }
    },
    q.head - q.bend * 0.41,
  );
}
export function drawDuck(c, x, y, size, d, t, time) {
  const q = duckPose(d, t, time),
    diver = d.instance_id === "diver@1";
  const k = size / 190;
  at(
    c,
    x,
    y,
    k,
    () => {
      c.translate(-95, -102 - (1 - q.level) * 31);
      legs(c, q, diver);
      shape(c, body, diver ? p.metal : p.cloud);
      at(
        c,
        wx,
        wy,
        1,
        () => {
          c.translate(-wx, -wy);
          shape(c, wing, diver ? p.pants : "#E7D9BC");
          shape(c, "M71 91Q78 98 86 97", null, diver ? p.gray : p.sand, 1.5);
        },
        q.wing,
      );
      neck(c, q, diver);
    },
    q.angle,
    d.dir,
  );
  return q;
}
export function wake(c, x, y, size, q, t) {
  if (!q.active) return;
  for (let j = 0; j < 4; j++) {
    const u = (t * 1.5 + j / 4) % 1;
    c.save();
    c.globalAlpha = (1 - u) * q.stroke;
    const left = x - size * (0.13 + 0.54 * u),
      top = y + size * (0.114 + 0.035 * cos(8 * u + j));
    shape(
      c,
      `M${left} ${top}q${size * 0.098} -9 ${size * 0.16} 1`,
      null,
      p.foam,
      4,
    );
    c.restore();
  }
}
export function footDetail(c, w, h, x, y, size, t) {
  const v = h > w,
    rx = v
      ? Math.min(w * 0.81, Math.max(w * 0.19, x + size * 0.03))
      : w * 0.772,
    ry = v ? h * 0.707 : h * 0.33,
    r = Math.min(w, h) * 0.147;
  const toeX = x + size * 0.03,
    toeY = y + size * 0.145;
  shape(c, `M${toeX} ${toeY} L${rx} ${ry}`, null, p.abyss, 3);
  oval(c, toeX, toeY, size * 0.12, size * 0.062, null, p.sun, 6);
  oval(c, rx, ry, r, r, p.foam, p.abyss, 6);
  at(
    c,
    rx,
    ry,
    r / 100,
    () => {
      const span = 50 + 10 * sin(t * PI);
      shape(
        c,
        `M-9 -83L-11 -14L${-span} 49Q-34 35 0 76Q35 34 ${span} 49L10 -14L10 -83Z`,
        p.honey,
        p.ink,
        3,
      );
      shape(
        c,
        `M0 -14L${-span + 5} 45M0 -14L0 69M0 -14L${span - 5} 45`,
        null,
        p.brown,
        4,
      );
    },
    -0.15,
  );
}
export function sinking(c, w, h, water, t) {
  const x = w * 0.713,
    r = Math.min(w, h) * 0.045;
  const ground = h * 0.788;
  const u = ease((t - 0.1) / 0.7);
  const y = water - h * 0.21 + (ground - water + h * 0.21 - r * 0.65) * u;
  oval(c, x, ground, r * 1.35, 7, p.abyss + "88");
  at(
    c,
    x,
    y,
    r / 40,
    () => {
      shape(
        c,
        "M-40 12Q-28 -16 -9 -22Q7 -33 28 -8L40 15Q25 33 -32 24Z",
        p.gray,
        p.ink,
        3,
      );
      shape(c, "M-31 5Q-11 -29 11 -18L-11 -5Z", p.metal, null);
    },
    0.32 * u,
  );
  if (y > water && t < 0.88)
    for (let j = 1; j <= 4; j++) {
      const f = (t * 2.8 + j * 0.218) % 1;
      oval(
        c,
        x + sin(j + t * 12) * r * 0.64,
        y - (y - water) * f,
        j * 2,
        j * 2,
        null,
        p.foam,
        3,
      );
    }
}
