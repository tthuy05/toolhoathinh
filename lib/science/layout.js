import { createCanvas } from "@napi-rs/canvas";
import { box, p, bible, clip } from "./style.js";
const metrics = createCanvas(1, 1).getContext("2d");
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function ease(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}
export function intersects([x, y, w, h], [a, b, c, d], gap = 0) {
  return (
    x + w + gap > a && y + h + gap > b && x - gap < a + c && y - gap < b + d
  );
}
export function contains([x, y, w, h], [a, b, c, d]) {
  return (
    a >= x - 0.01 &&
    b >= y - 0.01 &&
    a + c <= x + w + 0.01 &&
    b + d <= y + h + 0.01
  );
}
function finite(...list) {
  if (!list.every((n) => Number.isFinite(n) && Math.abs(n) <= 1e6))
    throw Error("Biến đổi không hợp lệ");
}
const unit = { x: 0, y: 0, k: 1, r: 0 };
function parent(a, b) {
  const cs = Math.cos(a.r),
    sn = Math.sin(a.r);
  return {
    x: a.x + a.k * (b.x * cs - b.y * sn),
    y: a.y + a.k * (b.x * sn + b.y * cs),
    r: a.r + b.r,
    k: a.k * b.k,
  };
}
export function bounds(tr, [left, top, w, h]) {
  const corners = [];
  for (const x of [left, left + w])
    for (const y of [top, top + h]) corners.push(parent(tr, { ...unit, x, y }));
  const xs = corners.map((a) => a.x),
    ys = corners.map((a) => a.y);
  return [
    Math.min(...xs),
    Math.min(...ys),
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  ];
}
export function wrap(text, width, size, lines = 2) {
  const min = Math.max(21, size * 0.76);
  for (let k = size; k >= min; k -= 2) {
    metrics.font = "bold " + k + "px " + bible.type.family;
    const rows = [""];
    for (const word of text.trim().split(/\s+/u)) {
      const s = (rows.at(-1) + " " + word).trim();
      if (rows.at(-1) && metrics.measureText(s).width > width - 40)
        rows.push(word);
      else rows[rows.length - 1] = s;
    }
    const w =
      Math.ceil(
        Math.max(...rows.map((row) => metrics.measureText(row).width)),
      ) + 40;
    if (rows.length <= lines && w <= width)
      return { rows, size: k, w, h: Math.ceil(rows.length * k * 1.22) + 18 };
  }
  throw Error("Chú thích quá dài so với vùng an toàn");
}
export class Graph {
  constructor(
    w,
    h,
    { safeBottom = 0, locale = "vi", water = 0.51, camera = "wide" } = {},
  ) {
    finite(w, h, safeBottom, water);
    if (
      w <= 0 ||
      h <= 0 ||
      safeBottom < 0 ||
      safeBottom > 12 ||
      water < 0 ||
      water > 1
    )
      throw Error("Vùng an toàn không hợp lệ");
    this.w = w;
    this.h = h;
    this.v = w < h;
    this.locale = locale;
    this.camera = camera;
    this.nodes = [];
    this.labels = [];
    this.mask = {
      water: [0, h * water, w, h * (1 - water)],
      air: [0, 0, w, h * water],
    };
    const margin = this.v ? 48 : 64,
      top = this.v ? 72 : 42;
    this.safe = [
      margin,
      top,
      w - 2 * margin,
      h - top - (this.v ? 202 : 118) - Math.round((h * safeBottom) / 100),
    ];
    this.caption = [
      margin,
      this.safe[1] + this.safe[3] + 8,
      w - margin * 2,
      this.v ? 186 : 100,
    ];
    this.focus = null;
  }
  add(id, asset, x, y, width, height = width, opts = {}) {
    const {
      anchor = [0.5, 0.5],
      layer = 3,
      k = 1,
      r = 0,
      parent = null,
      mask = null,
      focal = true,
    } = opts;
    finite(x, y, width, height, k, r, layer, ...anchor);
    if (
      this.nodes.length >= 128 ||
      this.nodes.some((n) => n.id === id) ||
      width <= 0 ||
      height <= 0 ||
      k <= 0 ||
      (mask && !Object.hasOwn(this.mask, mask)) ||
      (parent && !this.nodes.some((n) => n.id === parent))
    )
      throw Error("Sai tham chiếu hoặc kích thước " + id);
    const item = {
      id,
      asset,
      parent,
      layer,
      local: { x, y, k, r },
      mask,
      focal,
      rect: [-anchor[0] * width, -anchor[1] * height, width, height],
    };
    this.nodes.push(item);
    if (!this.focus && focal) this.focus = id;
    return item;
  }
  transform(t, poses = {}) {
    const world = new Map();
    const result = [];
    const k =
      this.camera === "push"
        ? 1 + 0.042 * ease(t)
        : this.camera === "pull"
          ? 1 + 0.05 * (1 - ease(t))
          : 1;
    const cam = {
      x: (this.w * (1 - k)) / 2,
      y: (this.h * (1 - k)) / 2,
      k,
      r: 0,
    };
    for (const n of this.nodes) {
      const local = {
        ...n.local,
        ...(Object.hasOwn(poses, n.id) ? poses[n.id] : {}),
      };
      finite(local.x, local.y, local.k, local.r);
      if (local.k <= 0) throw Error("Tỉ lệ âm");
      const tr = parent(world.get(n.parent) || unit, local);
      world.set(n.id, tr);
      const screen = parent(cam, tr),
        rect = bounds(screen, n.rect);
      finite(...rect);
      if (n.focal && !contains(this.safe, rect))
        throw Error(
          "Chủ thể ra ngoài vùng an toàn " + n.id + " " + rect.map(Math.round),
        );
      if (n.mask && n.focal && !contains(this.mask[n.mask], rect))
        throw Error("Vật vượt mặt cắt " + n.id);
      result.push({ ...n, world: tr, screen, bounds: rect });
    }
    return result.sort((a, b) => a.layer - b.layer);
  }
  label(key, text, x, y, maxWidth, options = {}) {
    finite(x, y, maxWidth);
    const {
      size = this.v ? 41 : 35,
      lines = 2,
      ignore = [],
      color = p.ink,
    } = options;
    const m = wrap(text, Math.min(maxWidth, this.safe[2]), size, lines);
    const [l, top, w, h] = this.safe;
    const obstacles = this.transform(0.5)
      .filter((n) => n.focal && !ignore.includes(n.id))
      .map((n) => n.bounds)
      .concat(this.labels.map((l) => l.bounds));
    const candidates = [[0, 0]];
    for (let n = 1; n <= 6; n++)
      for (const [dx, dy] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ])
        candidates.push([n * dx * (m.w * 0.4), n * dy * (m.h + 12)]);
    for (let [dx, dy] of candidates) {
      const rect = [
        clamp(x + dx - m.w / 2, l, l + w - m.w),
        clamp(y + dy - m.h / 2, top, top + h - m.h),
        m.w,
        m.h,
      ];
      if (
        !contains(this.safe, rect) ||
        obstacles.some((r) => intersects(r, rect, 10))
      )
        continue;
      const entry = { key, ...m, bounds: rect, color, adjusted: !!(dx || dy) };
      this.labels.push(entry);
      return entry;
    }
    throw Error("Không đủ chỗ đặt nhãn " + key);
  }
  snapshot(t = 0.5, pose = {}) {
    const nodes = this.transform(t, pose);
    for (const n of nodes)
      if (n.focal && this.labels.some((a) => intersects(n.bounds, a.bounds)))
        throw Error("Nhãn che " + n.id);
    return {
      version: 1,
      canvas: [this.w, this.h],
      safe: this.safe,
      caption: this.caption,
      focus: this.focus,
      masks: this.mask,
      camera: this.camera,
      labels: this.labels,
      nodes,
    };
  }
  draw(c, t, render, poses = {}) {
    for (const n of this.transform(t, poses)) {
      const paint = () => {
        const { x, y, r, k } = n.screen;
        c.save();
        c.translate(x, y);
        c.rotate(r);
        c.scale(k, k);
        render(c, n);
        c.restore();
      };
      if (n.mask) clip(c, ...this.mask[n.mask], paint);
      else paint();
    }
    for (const {
      rows,
      size,
      color,
      bounds: [x, y, w, h],
    } of this.labels) {
      box(c, x, y, w, h, color, Math.min(25, h * 0.45));
      c.font = "bold " + size + "px " + bible.type.family;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = p.cloud;
      rows.forEach((row, i) =>
        c.fillText(
          row,
          x + w / 2,
          y + h / 2 + (i - (rows.length - 1) / 2) * size * 1.22 + 1,
        ),
      );
    }
  }
}
