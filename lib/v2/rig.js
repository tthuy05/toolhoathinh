import { createCanvas, loadImage } from "@napi-rs/canvas";
import { pack, rig, svg, identity, revision } from "./pack.js";

export const roles = {
  grandpa: "ông lão|ông nội|ông ngoại|ông|grandpa|grandfather",
  grandma: "bà cụ|bà nội|bà ngoại|bà|grandma|grandmother",
  farmer: "bác nông dân|người nông dân|nông dân|bác tư|farmer",
  child: "an|bé trai|em bé|child",
  father: "bố|ba|cha|father",
  mother: "mẹ|má|mother",
  schoolboy: "minh|nam sinh|học sinh|schoolboy",
  schoolgirl: "lan|nữ sinh|schoolgirl",
  teacher: "cô giáo|giáo viên|teacher",
  vendor: "người bán hàng|cô bán hàng|vendor",
  fisherman: "người đánh cá|ngư dân|fisherman",
  cook: "đầu bếp|cook",
  gardener: "người làm vườn|gardener",
  builder: "thợ xây|builder",
  aunt: "người cô|cô|aunt",
  uncle: "người chú|chú|uncle",
  elder_man: "cụ ông",
  elder_woman: "cụ bà",
  young_man: "thanh niên|người dẫn|thầy giáo",
  young_woman: "cô gái|mai",
};
export function lockCast(actors, lang, previous = []) {
  const taken = new Set(),
    known = new Map(previous.map((a) => [a.name.toLowerCase(), a]));
  const choices = actors.map((a) => {
    const saved = known.get(a.name.toLowerCase());
    const role = Object.keys(roles).find((k) =>
      roles[k].split("|").includes(a.name.toLowerCase()),
    );
    const id =
      saved?.character_id || a.character_id || (role && "character/" + role);
    return id && Object.hasOwn(pack.characters, identity(id))
      ? identity(id)
      : null;
  });
  // Reserve named roles before assigning the remaining actors.
  const reserved = new Set(choices.filter(Boolean));
  return actors.map((a, i) => {
    const saved = known.get(a.name.toLowerCase());
    const pool =
      {
        child: ["child", "schoolboy", "schoolgirl"],
        woman: ["young_woman", "mother", "aunt"],
        elder: ["elder_man", "elder_woman"],
        adult: ["young_man", "uncle", "father"],
      }[a.role] || [];
    const preferred = choices[i];
    const id =
      preferred && !taken.has(preferred)
        ? preferred
        : [
            ...pool.map((x) => "character/" + x),
            ...Object.keys(pack.characters),
          ].find((x) => !taken.has(x) && !reserved.has(x));
    if (!id) throw Error("V2 hỗ trợ tối đa 20 danh tính riêng biệt.");
    taken.add(id);
    const c = pack.characters[id];
    const pitch =
      c.recommended_scene_scale <= 0.8
        ? 70
        : c.age_class === "elder"
          ? 36
          : /mother|woman|teacher|aunt|vendor/.test(id)
            ? 60
            : 46;
    return {
      ...a,
      character_id: id,
      identity_locked: true,
      component_revision: revision,
      outfit: { shirt: c.shirt, pants: c.pants },
      voice_id: saved?.voice_id || (lang === "vi" ? "vi" : "en-us"),
      voice_pitch: saved?.voice_pitch ?? pitch + (a.recipe % 4),
    };
  });
}

// Rasterize SVG once. The offset is always in original SVG canvas units.
export async function raster(source, ratio = 1) {
  const scaled = source.replace(/^(<svg[^>]*>)/, (s) =>
    s.replace(
      /(width|height)="([\d.]+)"/g,
      (_, k, v) => k + '="' + Math.round(v * ratio) + '"',
    ),
  );
  const image = await loadImage(Buffer.from(scaled));
  const canvas = createCanvas(image.width, image.height);
  canvas.getContext("2d").drawImage(image, 0, 0);
  return canvas;
}
export class Textures {
  images = new Map();
  async prepare(files, ratio = 2) {
    const missing = [...new Set(files)].filter((f) => !this.images.has(f));
    for (let i = 0; i < missing.length; i += 10)
      await Promise.all(
        missing
          .slice(i, i + 10)
          .map(async (f) => this.images.set(f, await raster(svg(f), ratio))),
      );
  }
  get(file) {
    const image = this.images.get(file);
    if (!image) throw Error("Chưa nạp " + file);
    return image;
  }
}
const rad = Math.PI / 180;
function move(parent, x, y) {
  const cos = Math.cos(parent.angle),
    sin = Math.sin(parent.angle);
  return { x: parent.x + x * cos - y * sin, y: parent.y + x * sin + y * cos };
}
export function skeleton(r, pose = {}) {
  const layers = new Map(r.layers.map((l) => [l.id, l]));
  const root = {
    x: r.root_pivot[0],
    y: r.root_pivot[1] + (pose.drop || 0),
    angle: 0,
    rest: r.root_pivot,
  };
  const joints = { root };
  function joint(id) {
    if (joints[id]) return joints[id];
    const layer = layers.get(id),
      parent = joint(layer.parent),
      rest = layer.pivot_rest_xy;
    return (joints[id] = {
      ...move(parent, rest[0] - parent.rest[0], rest[1] - parent.rest[1]),
      angle: parent.angle + (pose.angles?.[id] || 0) * rad,
      rest,
    });
  }
  for (const l of r.layers) joint(l.id);
  return joints;
}
export function slot(r, joints, name, { x, y, scale, dir }) {
  const { parent, rest_xy } = r.slots[name],
    j = joints[parent];
  const p = move(j, rest_xy[0] - j.rest[0], rest_xy[1] - j.rest[1]);
  return {
    x: x + dir * scale * (p.x - r.baseline[0]),
    y: y + scale * (p.y - r.baseline[1]),
    angle: j.angle * dir,
  };
}
export async function prepareRig(
  textures,
  id,
  view,
  overlays = false,
  ratio = 2,
) {
  const r = rig(id, view);
  r.layers.sort((a, b) => a.z_index - b.z_index);
  const files = r.layers.map((l) => l.sprite);
  if (overlays) {
    const face = pack.faces[view];
    if (face)
      files.push(
        ...Object.values(face.expressions).map((e) => e.file),
        ...Object.values(face.mouths),
      );
    for (const [id, a] of Object.entries(pack.assets))
      if (id.startsWith("hand/")) files.push(a.file);
  }
  await textures.prepare(files, ratio);
  return r;
}
export function drawRig(ctx, textures, r, transform, pose = {}) {
  const { x, y, scale, dir } = transform,
    joints = skeleton(r, pose),
    face = pack.faces[r.view];
  const expression = face?.expressions[pose.expression];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.translate(-r.baseline[0], -r.baseline[1]);
  for (const l of r.layers) {
    let file = l.sprite;
    if (expression && l.id === "eyes_brows")
      file = face.expressions[pose.blink ? "blink" : pose.expression].file;
    if (expression && l.id === "mouth")
      file = face.mouths[pose.mouth || expression.suggested_mouth];
    const j = joints[l.id],
      hand = l.id.startsWith("hand_") && pose.hands?.[l.id];
    ctx.save();
    ctx.translate(j.x, j.y);
    ctx.rotate(j.angle);
    if (hand) {
      const a = pack.assets["hand/" + hand];
      ctx.drawImage(textures.get(a.file), -a.anchor[0], -a.anchor[1], 40, 40);
    } else
      ctx.drawImage(textures.get(file), -j.rest[0], -j.rest[1], ...r.canvas);
    ctx.restore();
  }
  ctx.restore();
  return {
    joints,
    left: slot(r, joints, "hand_l", transform),
    right: slot(r, joints, "hand_r", transform),
  };
}
