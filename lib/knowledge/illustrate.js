import { pack } from "../v2/pack.js";
import { ease } from "../v2/motion.js";
import { materialize } from "./factory.js";
const p = pack.style.palette,
  { sin, cos, PI } = Math;
const card = (c, x, y, w, h, color = p.cloud, r = 28) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
};
function line(c, color, width, ...pts) {
  c.beginPath();
  c.moveTo(...pts[0]);
  for (const xy of pts.slice(1)) c.lineTo(...xy);
  c.lineCap = "round";
  c.lineJoin = "round";
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function ring(c, x, y, rx, ry, color = p.sun, size = 6) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * PI);
  c.strokeStyle = color;
  c.lineWidth = size;
  c.stroke();
}
function label(c, x, y, text, max, size = 38, on = true) {
  if (!text) return;
  c.save();
  c.font = "bold " + size + "px Arial";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const w = Math.min(max, c.measureText(text).width + size);
  card(
    c,
    x - w / 2,
    y - size * 0.85,
    w,
    size * 1.7,
    on ? p.ink : p.cream,
    size * 0.85,
  );
  c.fillStyle = on ? p.cloud : p.ink;
  c.fillText(text, x, y + 1, w - size * 0.75);
  c.restore();
}
function arrow(c, x, y, d, length, t, vertical = false) {
  if (!d) return;
  c.save();
  c.translate(x, y);
  if (vertical) c.rotate(PI / 2);
  c.scale(d, 1);
  const end = length * (ease(t * 3) * 0.84 + 0.16) - length / 2;
  for (const [color, sw] of [
    [p.ink, 25],
    [p.sun, 14],
  ]) {
    line(c, color, sw, [-length / 2, 0], [end, 0]);
    line(c, color, sw, [end - 33, -28], [end, 0], [end - 33, 28]);
  }
  c.restore();
}
export function swim(w, h, y, t, seconds, i = 0) {
  const u = (t + 0.04) * Math.PI * 0.95 + i * 2.1;
  return {
    x: w * (0.5 + 0.115 * sin(u)),
    y: y + h * (0.112 + i * 0.094 + 0.012 * sin(seconds * 4 + i)),
    facing: cos(u) < 0 ? -1 : 1,
    width: Math.min(h * 0.19, w * 0.153) * (i ? 0.8 : 1),
  };
}
export function annotations(s, l, frames) {
  const [w, h] = l.canvas,
    v = w < h;
  const list = [];
  function add(
    target_id,
    type,
    x,
    y,
    bw,
    bh,
    start = 0,
    end = frames,
    layer = "screen",
    direction = 0,
    span = s,
  ) {
    list.push({
      target_id,
      type,
      anchor: [x, y],
      bounds: [x - bw / 2, y - bh / 2, bw, bh],
      start,
      end,
      layer,
      style: "viet-v2",
      direction,
      text_source_span: [span.sourceStart, span.sourceEnd],
    });
  }
  if (s.comparison)
    s.comparison.forEach((d, i) =>
      add(
        "buildings/house_detailed:" + i,
        "comparison",
        w * (v ? 0.5 : i ? 0.734 : 0.266),
        h * (v ? (i ? 0.64 : 0.234) : 0.45),
        w * (v ? 0.84 : 0.434),
        h * (v ? 0.368 : 0.7),
        0,
        frames,
        "screen",
        d,
      ),
    );
  if (s.target === "pond" || s.target === "soil")
    add(
      s.target,
      "section",
      w * 0.5,
      l.ground_y + h * 0.12,
      w * 0.57,
      h * 0.24,
      0,
      frames,
      "world",
    );
  if (
    [
      "page",
      "leaf",
      "bed",
      "wheel",
      "door",
      "prop",
      "excerpt",
      "summary",
    ].includes(s.target)
  ) {
    const inset = s.target === "page" || (s.target === "door" && s.focus);
    add(
      s.target,
      inset ? "inset" : "detail",
      w * (inset && !v ? 0.166 : 0.5),
      h * (inset ? (v ? 0.243 : 0.227) : 0.45),
      w * (inset ? (v ? 0.72 : 0.25) : 0.84),
      h * (inset ? (v ? 0.3 : 0.38) : 0.72),
      inset ? Math.floor(frames * 0.25) : 0,
      frames,
    );
  }
  if (s.beats.length > 1 && s.goal === "step_by_step")
    for (const b of s.beats)
      add(
        b.subject,
        "step",
        w * 0.5,
        h * 0.095,
        w * 0.82,
        80,
        b.from,
        b.end,
        "screen",
        0,
        b,
      );
  if (
    s.target === "landscape" &&
    /gió|luồng|mũi tên|ánh (nắng|sáng)/iu.test(s.text)
  )
    add(
      "landscape",
      s.direction ? "arrow" : "highlight",
      w * 0.5,
      h * 0.25,
      w * 0.68,
      h * 0.18,
      0,
      frames,
      "screen",
      s.direction,
    );
  return list;
}
export async function prepareIllustration(s, l, assets, sprite) {
  const [w, h] = l.canvas,
    v = w < h,
    y = l.ground_y,
    frames = s.beats.at(-1).end,
    spec = (s.overlays ??= annotations(s, l, frames));
  const ids = new Set(
    [
      ...s.assets,
      s.object,
      ...(s.pond?.fish ? ["animals/fish_silver"] : []),
    ].filter((k) => pack.assets[k]?.file),
  );
  for (const id of ids) if (!assets.has(id)) assets.set(id, await sprite(id));
  for (const item of s.generated)
    if (!assets.has(item.id)) {
      const { image } = await materialize(item.id.split("/")[1]);
      assets.set(item.id, (c) => c.drawImage(image, 0, 0, 200, 100));
    }
  function paint(c, id, x, y, width, time = 0, dir = 1, angle = 0) {
    const asset = pack.assets[id],
      [a, b] = asset ? asset.viewBox.slice(2) : [200, 100];
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale((width / a) * dir, width / a);
    c.translate(-a / 2, -b / 2);
    assets.get(id)(c, time);
    c.restore();
  }
  function world(c, t, time) {
    if (s.target === "soil") {
      const reveal = /chuyển|tưởng tượng|cắt lớp/iu.test(s.text)
        ? ease(t * 1.9)
        : 1;
      c.save();
      c.beginPath();
      c.rect(0, y, w, h * 0.294 * reveal);
      c.clip();
      for (const a of l.placements.filter(
        (a) => a.asset_id === "effects/root_system",
      )) {
        const x = a.anchor_xy[0],
          rw = Math.min(a.width, h * 0.37),
          rh = (rw * 140) / 180;
        c.beginPath();
        c.ellipse(x, y + rh * 0.49, rw * 0.52, rh * 0.55, 0, 0, 2 * PI);
        c.fillStyle = p.cream + "88";
        c.fill();
        paint(c, "effects/root_system", x, y + rh * 0.48, rw);
        if (/rễ/iu.test(s.text))
          ring(
            c,
            x,
            y + rh * 0.47,
            rw * (0.45 + 0.02 * sin(time * 3)),
            rh * 0.48,
            p.sun,
            5,
          );
      }
      c.restore();
      line(c, p.ink, 4, [w * 0.12, y], [w * 0.88, y]);
      if (/rễ/iu.test(s.text))
        label(
          c,
          w * (v ? 0.5 : 0.18),
          y + h * (v ? 0.207 : 0.13),
          "Rễ cây",
          w * 0.26,
          36,
        );
    }
    if (s.target !== "pond") return;
    const water = y + h * 0.019;
    if (s.pond.duck) {
      const x = w * (0.4 + 0.2 * ease(t)),
        size = Math.min(w * 0.16, 185);
      paint(
        c,
        "animals/duck",
        x,
        water - size * 0.2 + sin(time * 3) * 4,
        size,
        time,
      );
      for (let i = 0; i < 3; i++)
        ring(
          c,
          x + (i - 1) * size * 0.36,
          water + 5 + i * 4,
          size * (0.18 + 0.05 * sin(time * 3 + i)),
          5,
          p.cloud,
          3,
        );
      if (/vịt/iu.test(s.text) && !/toàn cảnh/iu.test(s.text))
        label(c, x, water - size * 0.71 - 26, "Vịt", 155, 35);
    }
    if (s.pond.fish) {
      c.save();
      c.beginPath();
      c.moveTo(w * 0.23, water);
      c.lineTo(w * 0.77, water);
      c.bezierCurveTo(
        w * 0.71,
        water + h * 0.39,
        w * 0.29,
        water + h * 0.39,
        w * 0.23,
        water,
      );
      c.closePath();
      c.clip();
      const reveal = /dưới mặt nước|cắt lớp/iu.test(s.text) ? ease(t * 2.4) : 1;
      c.globalAlpha = reveal;
      for (let i = 0; i < 2; i++) {
        const a = swim(w, h, y, t, time, i);
        paint(
          c,
          i ? "animals/fish_silver" : "animals/fish_carp",
          a.x,
          a.y,
          a.width,
          time + i * 1.25,
          a.facing,
        );
        c.save();
        c.translate(a.x, a.y);
        c.scale(a.facing, 1);
        c.rotate(sin(time * 7 + i) * 0.31);
        line(c, p.ink, 3, [0, 0], [-a.width * 0.102, 10], [-a.width * 0.07, 0]);
        c.restore();
        if (i === 0 && /đuôi/iu.test(s.text))
          ring(
            c,
            a.x - a.facing * a.width * 0.36,
            a.y + 6,
            a.width * 0.16,
            a.width * 0.19,
          );
        for (let j = 0; j < 3; j++) {
          const u = (time * 0.5 + j / 3) % 1;
          ring(
            c,
            a.x + a.width * 0.46 * a.facing + 5 * sin(time + j),
            a.y - (a.y - water) * u,
            4 + j * 2,
            4 + j * 2,
            p.cloud,
            2,
          );
        }
      }
      c.restore();
      if (/cá/iu.test(s.text) && !/toàn cảnh/iu.test(s.text))
        label(c, w * 0.78, y + 0.14 * h, "Cá", 145, 35);
    }
  }
  function overlay(c, t, time) {
    const f = t * (frames - 1);
    if (s.comparison) {
      c.fillStyle = p.cream;
      c.fillRect(0, 0, w, h);
    }
    for (const a of spec) {
      if (a.layer === "world" || f < a.start || f >= a.end) continue;
      const [x, y] = a.anchor,
        [left, top, bw, bh] = a.bounds;
      const u = (f - a.start) / Math.max(1, a.end - a.start - 1);
      c.save();
      if (a.type === "step") {
        const index = s.beats.findIndex((b) => b.from === a.start);
        const gap = Math.min(320, bw / s.beats.length);
        s.beats.forEach((b, i) =>
          label(
            c,
            x + (i - (s.beats.length - 1) / 2) * gap,
            y,
            (
              b.text.match(
                /(?:nghiêng bình|tưới nước|tưới rau|nhặt bình|cầm bình(?: tưới)?|tới luống rau)/iu,
              )?.[0] || b.text
            )
              .trim()
              .replace(/[,.;]|\s+(rồi|và)\s*$/giu, "")
              .split(/\s+/u)
              .slice(-3)
              .join(" "),
            gap - 8,
            34,
            i === index,
          ),
        );
      } else if (a.type === "comparison") {
        const i = Number(a.target_id.at(-1)),
          d = a.direction;
        card(c, left + 3, top + 9, bw, bh, p.ground);
        card(c, left, top, bw, bh);
        label(
          c,
          x,
          top + bh * 0.105,
          i ? "Hình thứ hai" : "Hình thứ nhất",
          bw * 0.9,
          36,
          !!d,
        );
        const size = Math.min(bw * 0.79, bh * 0.78);
        paint(c, "buildings/house_detailed", x, y - bh * 0.02, size);
        arrow(
          c,
          x,
          top + bh * 0.851,
          d,
          bw * 0.62,
          (/thứ nhất/iu.test(s.text) && !i) || (/thứ hai/iu.test(s.text) && i)
            ? t
            : 1,
        );
      } else if (a.type === "arrow" || a.type === "highlight") {
        if (a.direction) arrow(c, x, y, a.direction, bw * 0.76, t);
        else if (/ánh (sáng|nắng)/iu.test(s.text)) {
          for (let i = 0; i < 5; i++)
            line(
              c,
              p.sun,
              7,
              [w * 0.82 + i * 18, h * 0.14],
              [w * 0.67 + i * 35, h * (0.15 + 0.25 * ease(t * 2))],
            );
        } else {
          for (let i = 0; i < 3; i++) {
            c.beginPath();
            const x0 = w * 0.23 + sin(time * 2 + i) * 21,
              y0 = y + i * 29;
            c.moveTo(x0, y0);
            c.bezierCurveTo(
              w * 0.38,
              y0 - 70,
              w * 0.56,
              y0 + 45,
              w * 0.73,
              y0 - 23,
            );
            c.strokeStyle = p.cloud;
            c.lineWidth = 6;
            c.stroke();
          }
        }
      } else {
        c.translate(x, y);
        const zoom = 0.86 + 0.14 * ease(u * 4);
        c.scale(zoom, zoom);
        card(c, -bw / 2 + 4, -bh / 2 + 8, bw, bh, p.ink + "50");
        card(c, -bw / 2, -bh / 2, bw, bh, p.cloud);
        c.beginPath();
        c.roundRect(-bw / 2, -bh / 2, bw, bh, 28);
        c.clip();
        const size = Math.min(bw * 0.86, bh * 1.29);
        switch (s.target) {
          case "leaf": {
            const drip = /chảy|từ .{0,16}lá xuống|rơi tiếp|hướng xuống/iu.test(
                s.text,
              ),
              rain = /mưa|rơi xuống/iu.test(s.text) && !drip;
            const rise = sin(time * 2) * 5,
              ly = -bh * 0.12 + rise;
            paint(c, "diagram/leaf", 0, ly, size);
            if (s.assets.includes("diagram/drop")) {
              const v0 = drip ? ease(u * 1.5) : 0;
              const dx = size * 0.396,
                dy = ly + size * 0.089;
              if (drip) {
                card(c, -bw * 0.5, bh * 0.347, bw, bh * 0.25, p.ground, 0);
                arrow(c, -size * 0.15, bh * 0.19, 1, bh * 0.207, t, true);
              }
              paint(
                c,
                "diagram/drop",
                dx,
                dy +
                  (bh * 0.324 - dy) * v0 -
                  (rain ? (1 - ease(u * 2.6)) * bh * 0.52 : 0),
                size * 0.169,
              );
              if (rain)
                for (let i = 0; i < 9; i++)
                  paint(
                    c,
                    "diagram/drop",
                    size * (i / 11 - 0.43),
                    -bh * 0.51 + ((time * 0.97 + i * 0.36) % 1) * bh * 0.3,
                    72,
                  );
              if (v0 > 0.93)
                ring(
                  c,
                  dx,
                  bh * 0.35,
                  25 + 28 * sin(time * 3) ** 2,
                  8,
                  p.water,
                  6,
                );
            } else
              ring(
                c,
                (-0.34 + 0.63 * ease(u)) * size,
                ly + size * (0.025 - 0.038 * sin(u * PI)),
                39,
                39,
                p.sun,
                7,
              );
            if (!drip)
              label(
                c,
                0,
                bh * 0.335,
                /gân/iu.test(s.text)
                  ? "Gân lá"
                  : /giọt/iu.test(s.text)
                    ? "Giọt nước"
                    : "Lá",
                bw * 0.78,
              );
            break;
          }
          case "bed": {
            const patch = Math.min(size * 0.72, bh * 0.71);
            paint(c, "plants/vegetable_patch", 0, bh * 0.205, patch, time);
            paint(
              c,
              "props/watering_can",
              size * 0.24,
              -bh * 0.213,
              patch * 0.56,
              time,
              1,
              -0.8,
            );
            for (let i = 0; i < 18; i++) {
              const v0 = (time * 1.25 + i / 18) % 1;
              paint(
                c,
                "diagram/drop",
                size * (0.082 - v0 * (0.08 + 0.06 * (i % 4))),
                bh * (-0.12 + 0.317 * v0 * v0),
                65,
              );
            }
            break;
          }
          case "page": {
            paint(c, "props/book", 0, 0, Math.min(bw * 0.92, bh * 1.24));
            const r = Math.min(bw * 0.38, bh * 0.47);
            if (
              s.assets.includes("diagram/leaf") ||
              s.assets.includes("plants/areca_detailed")
            )
              paint(
                c,
                s.assets.includes("diagram/leaf")
                  ? "diagram/leaf"
                  : "plants/areca_detailed",
                r * 0.43,
                -r * 0.085,
                r * 0.48,
                time,
              );
            ring(
              c,
              r * 0.43,
              0,
              r * (0.38 + 0.035 * sin(time * 4)),
              r * 0.53,
              p.tile,
              5,
            );
            break;
          }
          case "wheel":
            paint(
              c,
              "diagram/wheel",
              0,
              0,
              Math.min(bw * 1.65, bh * 1.79),
              time,
              1,
              t * PI * 2,
            );
            break;
          case "door": {
            const z = Math.min(size / 420, (bh * 0.9) / 275);
            c.scale(z, z);
            paint(c, "buildings/house_detailed", 0, 0, 420);
            const open = /đóng/iu.test(s.text) ? 1 - ease(t) : ease(t);
            card(c, -42, 2.5, 84, 114, p.ink, 0);
            for (const d of [-1, 1]) {
              c.save();
              c.scale(d, 1);
              card(c, -41, 3, 40 * (1 - 0.91 * open), 113, p.wood, 0);
              c.restore();
            }
            break;
          }
          case "prop":
            paint(c, s.prop, 0, 0, Math.min(size * 0.58, bh * 0.6), time);
            ring(
              c,
              0,
              0,
              Math.min(size * 0.39, bh * 0.43),
              bh * 0.43,
              p.sun,
              6,
            );
            break;
          case "summary": {
            const list = s.assets.filter(
              (id) => id !== "props/book" && assets.has(id),
            );
            list.forEach((id, i) => {
              const q = (i - (list.length - 1) / 2) * Math.min(bw, bh) * 0.5;
              c.globalAlpha = ease((t - i * 0.19) * 4);
              paint(
                c,
                id,
                v ? 0 : q,
                v ? q : 0,
                Math.min(bw, bh) * 0.425,
                time,
              );
            });
            break;
          }
          case "excerpt": {
            const words = s.text.trim().split(/\s+/).slice(0, 14);
            for (let i = 0; i < words.length; i += 5)
              label(
                c,
                0,
                (i / 5 - 1) * 100,
                words.slice(i, i + 5).join(" "),
                bw * 0.84,
                43,
              );
            break;
          }
        }
      }
      c.restore();
    }
  }
  return { world, overlay };
}
