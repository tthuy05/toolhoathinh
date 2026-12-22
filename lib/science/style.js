import { pack, revision } from "../v2/pack.js";
import { createHash } from "node:crypto";
import { Path2D } from "@napi-rs/canvas";

function immutable(v) {
  if (v && typeof v === "object") {
    for (const child of Object.values(v)) immutable(child);
    Object.freeze(v);
  }
  return v;
}
export const p = immutable({
  ...pack.style.palette,
  haze: "#D7ECE6",
  far: "#94BDB0",
  meadow: "#A6C47A",
  shallows: "#8DD6D3",
  deep: "#36768A",
  abyss: "#275467",
  reed: "#315F58",
  foam: "#EAFBF1",
  sand: "#DAB778",
  honey: "#D99B42",
  coral: "#D57B59",
  rose: "#F2C4C0",
  night: "#203450",
  metal: "#AEC3CB",
});
export const bible = immutable({
  version: 1,
  source: revision,
  palette: p,
  stroke: {
    ink: p.ink,
    character: pack.style.stroke_character_units,
    diagram: 3,
    cap: "round",
    join: "round",
    minPx: 1.25,
    maxPx: 6,
  },
  type: {
    family: "Arial",
    background: p.ink,
    foreground: p.cloud,
    minContrast: 7,
  },
  character: {
    canvas: [...pack.style.character_canvas],
    baseline: [...pack.style.baseline],
    pose: "rig",
    proportion: "uniform",
    shadow: p.ink + "26",
  },
  depth: {
    horizon: 0.36,
    ground: 0.78,
    distantOpacity: 0.74,
    waterline: 0.525,
  },
  profiles: {
    nature: [p.sky, p.green, p.sun],
    underwater: [p.shallows, p.deep, p.sun],
    home: [p.cloud, p.wood, p.tile],
    body: [p.cloud, p.skin, p.coral],
    engineering: [p.haze, p.metal, p.tile],
    space: [p.night, p.blue, p.sun],
    diagram: [p.cloud, p.blue, p.tile],
  },
});
export const styleId =
  "may-" +
  createHash("sha256").update(JSON.stringify(bible)).digest("hex").slice(0, 16);
export function profile(name) {
  if (!Object.hasOwn(bible.profiles, name))
    throw Error("Phong cách không hợp lệ");
  const [background, mid, accent] = bible.profiles[name];
  return { styleId, name, background, mid, accent };
}
export function pen(c, width = bible.stroke.character) {
  const m = c.getTransform(),
    k = Math.hypot(m.a, m.b) || 1;
  c.lineCap = bible.stroke.cap;
  c.lineJoin = bible.stroke.join;
  c.strokeStyle = bible.stroke.ink;
  c.lineWidth = Math.max(
    bible.stroke.minPx / k,
    Math.min(bible.stroke.maxPx / k, width),
  );
}
export function shape(c, d, fill, stroke = p.ink, width = 2.5) {
  const path = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(path);
  }
  if (stroke) {
    pen(c, width);
    c.strokeStyle = stroke;
    c.stroke(path);
  }
}
export function oval(c, x, y, rx, ry, fill, stroke, width = 2.5, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    pen(c, width);
    c.strokeStyle = stroke;
    c.stroke();
  }
}
export function at(c, x, y, k, draw, angle = 0, flip = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(flip * k, k);
  draw(c);
  c.restore();
}
export function box(c, x, y, w, h, color, r = 0) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}
export function clip(c, x, y, w, h, draw) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  draw(c);
  c.restore();
}
