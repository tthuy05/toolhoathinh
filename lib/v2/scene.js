import { prepareLesson } from "../science/lessons.js";
import { prepareIllustration } from "../knowledge/illustrate.js";
import { compose, performanceAt } from "../knowledge/composition.js";
import { createCanvas } from "@napi-rs/canvas";
import { XMLSerializer } from "@xmldom/xmldom";
import { pack, documentOf, scene } from "./pack.js";
import { raster, Textures } from "./rig.js";
import { ease, prepareActors } from "./motion.js";
const { sin, PI } = Math,
  palette = pack.style.palette;
const serializer = new XMLSerializer();
const dynamic =
  /^(animals\/|plants\/|legacy\/effects\/(cloud|water_ripple)|effects\/|props\/watering_can)/;
const movingGroup = /^(tail|head|leaves|wing|ears|fruit|legs)$/;
const xml = (node) => serializer.serializeToString(node);
// Split only at animated groups. An animal may stand behind another object
// in the same layer, so do not lift every moving group above that layer.
export async function sprite(id) {
  const asset = pack.assets[id],
    doc = documentOf(asset.file),
    root = doc.documentElement;
  const groups = Array.from(root.childNodes).filter((n) => n.nodeType === 1);
  const pieces = [];
  let staticNodes = [];
  async function append(nodes, pivot, name) {
    if (!nodes.length) return;
    const shell = root.cloneNode(false);
    for (const n of nodes) shell.appendChild(n.cloneNode(true));
    const bitmap = await raster(xml(shell), 2);
    pieces.push({ bitmap, pivot, name });
  }
  for (const node of groups) {
    const key = node.getAttribute("id"),
      pivot = asset.suggested_animation_pivots_xy?.[key];
    if (pivot && movingGroup.test(key)) {
      await append(staticNodes);
      staticNodes = [];
      await append([node], pivot, key);
    } else staticNodes.push(node);
  }
  await append(staticNodes);
  return (c, time) => {
    for (const { bitmap, pivot, name } of pieces) {
      c.save();
      if (pivot) {
        const speed = name === "tail" ? 8 : name === "legs" ? 4 : 2,
          angle = name === "tail" ? 0.22 : name === "head" ? 0.09 : 0.038;
        c.translate(...pivot);
        c.rotate(sin(time * speed) * angle);
        c.translate(-pivot[0], -pivot[1]);
      }
      c.drawImage(bitmap, 0, 0, ...asset.viewBox.slice(2));
      c.restore();
    }
  };
}
function motion(c, p, paint, time, t, s) {
  const id = p.asset_id,
    a = pack.assets[id],
    k = p.width / a.viewBox[2],
    phase = Number(p.id.slice(4)) || 0;
  let [x, y] = p.anchor_xy,
    flip = p.flip_x,
    rotation = 0;
  const wave = sin(time * 2 + phase);
  if (id.includes("cloud")) x += time * 7;
  if (id.includes("fish_")) {
    x += (flip ? -1 : 1) * (t - 0.5) * p.width * 0.56;
    y += wave * 6;
  }
  if (id.includes("duck")) {
    y += wave * 3;
    x += wave * 6;
  }
  if (id.includes("water_ripple")) x += wave * 8;
  if (id.startsWith("plants/")) rotation = wave * 0.016;
  if (id === "effects/bubbles") y -= (time % 2) * 14;
  if (id === "effects/arrow_right") {
    flip = s.flow < 0;
    x += (flip ? -1 : 1) * 22 * wave;
  }
  if (id === "effects/arrow_down") y += wave * 13;
  if (id === "props/watering_can" && /tưới/i.test(s.visualText || s.text))
    rotation = 0.19 * wave;
  c.save();
  c.translate(x, y);
  c.scale(flip ? -k : k, k);
  c.rotate(rotation);
  c.translate(-a.anchor[0], -a.anchor[1]);
  paint(c, time + phase);
  c.restore();
}
export function visible(p, s) {
  if (s.beats && p.asset_id.startsWith("animals/duck")) return false;
  if (s.beats && p.asset_id === "props/watering_can") return false;
  if (p.layer !== "diagram") return true;
  if (!s.diagram) return false;
  if (p.asset_id === "effects/arrow_right") return !!s.flow && s.wind;
  if (p.asset_id === "effects/arrow_down") return s.down;
  if (p.asset_id === "effects/sun_rays") return s.sun;
  return true;
}
async function layers(layout, assets, ratio) {
  const result = [];
  for (const layer of layout.layers.toSorted((a, b) => a.z_index - b.z_index)) {
    const doc = documentOf(layer.file),
      root = doc.documentElement;
    const group = doc.getElementById("layer_" + layer.name);
    if (!group) throw Error("Thiếu lớp " + layer.name);
    const placements = new Map(
      layout.placements
        .filter((p) => p.layer === layer.name)
        .map((p) => [p.id, p]),
    );
    const pieces = [];
    let buffer = [];
    async function flush() {
      if (!buffer.length) return;
      let shell = root.cloneNode(false),
        container = group.cloneNode(false);
      for (const node of buffer) container.appendChild(node.cloneNode(true));
      shell.appendChild(container);
      buffer = [];
      const bitmap = await raster(xml(shell), ratio);
      pieces.push((c) => c.drawImage(bitmap, 0, 0, ...layout.canvas));
    }
    for (const n of Array.from(group.childNodes).filter(
      (n) => n.nodeType === 1,
    )) {
      const p = placements.get(n.getAttribute("id"));
      if (!p || !dynamic.test(p.asset_id)) {
        buffer.push(n);
        continue;
      }
      await flush();
      if (!assets.has(p.asset_id))
        assets.set(p.asset_id, await sprite(p.asset_id));
      const paint = assets.get(p.asset_id);
      pieces.push((c, time, t, s) => {
        if (visible(p, s)) motion(c, p, paint, time, t, s);
      });
    }
    await flush();
    result.push({ ...layer, pieces });
  }
  return result;
}
export function blocking(layout, cast, s) {
  const [w, h] = layout.canvas,
    vertical = h > w;
  if (s.beats) return compose(layout, cast, s);
  const stage = [1, 2, 3, 4].map((i) => layout.anchors["actor_" + i]);
  const cut =
    layout.id.includes("cross_section") || layout.id.includes("cutaway");
  const scale =
    (vertical ? 2.25 : 1.92) *
    (cast.length >= 3 ? (vertical ? 0.69 : 0.86) : 1) *
    (cut ? 0.8 : 1);

  const slots = [[], [1], [1, 2], [0, 1, 3], [0, 1, 2, 3]][cast.length];
  const crowded = stage[3].xy[0] - stage[0].xy[0] < w * 0.44;
  const handoff = s.action === "give" && cast.length === 2;
  return slots.map((slot, i) => {
    const a = stage[slot];
    let [x, y] = a.xy;
    if (crowded || cast.length >= 3)
      x = w / 2 + (i - (cast.length - 1) / 2) * Math.min(w * 0.22, scale * 155);
    if (cast.length === 1) x = w * (cut ? 0.19 : 0.46);
    if (cut && cast.length === 2) x = w * (i ? 0.8 : 0.2);
    if (layout.id.includes("chicken_yard") && cast.length === 2)
      x = w * (i ? 0.77 : 0.235);
    if (handoff) x = w / 2 + (i ? 1 : -1) * scale * 49;
    const dir =
      cast.length === 1 ? (a.facing === "left" ? -1 : 1) : x > w / 2 ? -1 : 1;
    const travel = Math.min(
      s.action === "run" ? w * 0.22 : w * 0.155,
      Math.max(0, Math.min(x, w - x) - scale * 69),
      cast.length >= 3 ? scale * 36 : w,
    );
    return {
      x,
      y: Math.min(y, h - layout.safe_area.caption_keepout_bottom - 26),
      scale,
      dir,
      travel,
    };
  });
}
// Reuse line widths while a cue remains on screen. Cache only this cue.
let lastCaption;
export function captionLayout(c, line, limit, reserved, initial) {
  const key = JSON.stringify([line, limit, reserved, initial]);
  if (lastCaption?.key === key) {
    c.font = lastCaption.font;
    return lastCaption;
  }
  let size = initial,
    lines;
  do {
    c.font = "bold " + size + "px Arial";
    lines = [""];
    for (const word of line.trim().split(/\s+/)) {
      const next = (lines.at(-1) + " " + word).trim();
      if (lines.at(-1) && c.measureText(next).width > limit) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    if (lines.length * size * 1.18 <= reserved - 20 || size <= 16) break;
    size -= 2;
  } while (true);
  // Move a word only when it reduces the width difference without adding rows.
  const width = (s) => c.measureText(s).width;
  for (let j = lines.length - 1; j > 0; j--) {
    const words = lines[j - 1].split(" ");
    while (words.length > 1) {
      const a = words.slice(0, -1).join(" "),
        b = words.at(-1) + " " + lines[j];
      if (
        width(b) > limit ||
        Math.abs(width(a) - width(b)) >=
          Math.abs(width(lines[j - 1]) - width(lines[j]))
      )
        break;
      words.pop();
      lines[j - 1] = a;
      lines[j] = b;
    }
  }
  return (lastCaption = {
    key,
    font: c.font,
    size,
    lines,
    width: Math.min(limit, Math.max(...lines.map(width))) + 42,
  });
}
function caption(c, layout, line) {
  if (!line) return;
  const [w, h] = layout.canvas,
    { text_margin, caption_keepout_bottom: reserved } = layout.safe_area;
  const limit = w - 2 * text_margin - 42;
  const { size, lines, width } = captionLayout(
    c,
    line,
    limit,
    reserved,
    w < h ? 40 : 34,
  );
  const height = lines.length * size * 1.18 + 18;
  c.fillStyle = palette.ink + "ed";
  c.beginPath();
  c.roundRect((w - width) / 2, h - height - 12, width, height, 17);
  c.fill();
  c.fillStyle = palette.cloud;
  c.textAlign = "center";
  c.textBaseline = "middle";
  lines.forEach((l, i) =>
    c.fillText(l, w / 2, h - height - 3 + (i + 0.5) * size * 1.18, limit),
  );
}
export function camera(layout, s, t, positions) {
  const [w, h] = layout.canvas;
  const focus = positions.find((p) => p.id === s.focus);
  if (s.beats)
    t = ease(Math.min(1, t * ({ brisk: 1.4, calm: 0.8 }[s.pacing] || 1)));
  const detail = !positions.length && s.diagram;
  const desired =
    s.camera === "close"
      ? 1.31
      : s.camera === "push"
        ? 1 + 0.14 * ease(t)
        : s.camera === "pan"
          ? 1.07
          : 1;
  const center = focus && positions.length === 1 ? focus.x : w / 2;
  // Reserve space for the head, outstretched hand and incoming footsteps.
  let zoom = desired;
  for (const p of positions) {
    const margin = 48 * p.scale;
    const travel =
      p.id === s.focus && ["walk", "run"].includes(s.action) ? p.travel : 0;
    const distance = Math.abs(center - p.x) + margin + travel;
    zoom = Math.max(1, Math.min(zoom, Math.min(center, w - center) / distance));
  }
  const pivot = positions.length ? positions[0].y : detail ? h * 0.62 : h * 0.5;
  const x =
    s.camera === "pan" ? -w * (zoom - 1) * ease(t) : (1 - zoom) * center;
  if (s.beats && s.camera !== "wide") {
    if (s.camera === "pan" && /trở lại|quay về/iu.test(s.visualText || s.text))
      zoom = 1 + 0.1 * (1 - t);
    const shift =
      s.beats.some((b) => ["walk", "run"].includes(b.action)) && focus
        ? -focus.dir * focus.travel * (1 - t)
        : 0;
    return {
      x: Math.min(0, Math.max(w * (1 - zoom), x - shift * (zoom - 1))),
      y: (1 - zoom) * pivot,
      zoom,
    };
  }
  return { x, y: (1 - zoom) * pivot, zoom };
}
export function vietStage(width, height, { cacheRoot } = {}) {
  const canvas = createCanvas(width, height),
    c = canvas.getContext("2d"),
    aspect = width > height ? "16x9" : "9x16";
  const textures = new Textures(),
    assets = new Map();
  let layout, background, actors, positions, previous, illustration, lesson;
  const stats = { ms: 0, loads: 0 };
  async function prepare(s, cast) {
    const start = performance.now();
    if (s.lesson) {
      const [w, h] = width > height ? [1600, 900] : [900, 1600];
      const paint = await prepareLesson(s, w, h);
      const safe = {
        canvas: [w, h],
        safe_area: {
          text_margin: 60,
          caption_keepout_bottom: w < h ? 192 : 108,
        },
      };
      lesson = (t, time, line) => {
        c.save();
        c.scale(width / w, height / h);
        paint(c, t, time);
        c.translate(0, -Math.round((h * s.lesson.safeBottom) / 100));
        caption(c, safe, line);
        c.restore();
      };
      stats.loads++;
      stats.ms += performance.now() - start;
      return;
    }
    if (previous !== s.place) {
      layout = scene(s.place, aspect);
      background = await layers(
        layout,
        assets,
        Math.min(1.5, (width / layout.canvas[0]) * 1.2),
      );
      previous = s.place;
      stats.loads++;
    }
    positions = blocking(layout, cast, s).map((p, i) => ({
      ...p,
      id: cast[i].id,
    }));
    illustration = s.beats
      ? await prepareIllustration(s, layout, assets, sprite, cacheRoot)
      : null;
    if (s.beats) {
      s.layout = positions;
      const acts = [];
      for (const [i, beat] of s.beats.entries()) {
        const { shot, marks } = performanceAt(s, positions, i);
        acts.push({
          beat,
          play: await prepareActors(cast, shot, marks, textures),
        });
      }
      if (s.table || s.assets.includes("props/table"))
        await textures.prepare([pack.assets["props/table"].file]);
      actors = (ctx, t, time) => {
        const frame = t * (s.beats.at(-1).end - 1);
        const { beat, play } =
          acts.find((a) => frame < a.beat.end) || acts.at(-1);
        if (positions.length && (s.table || s.assets.includes("props/table"))) {
          const w = layout.canvas[0],
            size = s.table?.width || Math.min(280, w * 0.21),
            x = s.table?.x ?? w * 0.071;
          ctx.drawImage(
            textures.get(pack.assets["props/table"].file),
            Math.max(10, x),
            positions[0].y - size * 0.7,
            size,
            size * 0.7,
          );
        }
        play(
          ctx,
          Math.min(
            1,
            (frame - beat.from) / Math.max(1, beat.end - beat.from - 1),
          ),
          time,
          0,
        );
      };
    } else actors = await prepareActors(cast, s, positions, textures);
    if (s.water && s.flow)
      await textures.prepare([pack.assets["effects/water_flow"].file]);
    stats.ms += performance.now() - start;
  }
  function draw(s, cast, t, time, mouth, line, style, img) {
    if (s.lesson) return lesson(t, time, line);
    const [w, h] = layout.canvas,
      cam = camera(layout, s, t, positions);
    c.save();
    c.scale(width / w, height / h);
    c.fillStyle = palette.sky;
    c.fillRect(0, 0, w, h);
    for (const l of s.comparison ||
    (s.beats && (s.target === "pond" || s.target === "excerpt" || s.exhibit))
      ? []
      : background) {
      if (l.toggleable && !s.diagram) continue;
      c.save();
      c.translate(cam.x * l.parallax, cam.y * l.parallax);
      const zoom = 1 + (cam.zoom - 1) * l.parallax;
      c.scale(zoom, zoom);
      for (const paint of l.pieces) paint(c, time, t, s);
      c.restore();
    }
    c.save();
    c.translate(cam.x, cam.y);
    c.scale(cam.zoom, cam.zoom);
    if (s.water && s.flow) {
      const f = pack.assets["effects/water_flow"].file;
      c.save();
      c.translate(
        w * 0.5 + s.flow * 65 * sin(time * 2),
        layout.ground_y + h * 0.1,
      );
      c.scale(s.flow, 1);
      c.drawImage(textures.get(f), -110, -39, 220, 78);
      c.restore();
    }
    if (img) c.drawImage(img, w * 0.5 - 110, h * 0.1, 220, 165);
    illustration?.world(c, t, time);
    actors(c, t, time, mouth);
    c.restore();
    if (s.light !== "day") {
      c.fillStyle = s.light === "night" ? "#25365380" : "#ff983932";
      c.fillRect(0, 0, w, h);
    }
    if (s.transition === "fade" && time < 0.23) {
      c.globalAlpha = 0.55 * (1 - ease(time / 0.23));
      c.fillStyle = palette.cloud;
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
    }
    if (s.label) {
      c.font = "bold " + (w < h ? 40 : 34) + "px Arial";
      c.textAlign = "center";
      const tw = Math.min(w * 0.78, c.measureText(s.label).width + 50);
      c.fillStyle = palette.cloud;
      c.beginPath();
      c.roundRect((w - tw) / 2, h * 0.04, tw, 66, 22);
      c.fill();
      c.fillStyle = palette.ink;
      c.fillText(s.label, w / 2, h * 0.04 + 46, tw - 28);
    }
    illustration?.overlay(c, t, time);
    caption(c, layout, line);
    c.restore();
  }
  return { canvas, prepare, draw, stats };
}
