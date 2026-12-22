import { z } from "zod";
import { catalog, painter } from "./catalog.js";
import { p, box, oval, shape } from "./style.js";
import { tag } from "./ground.js";
import { ease } from "./layout.js";
const records = new Map(catalog.map((a) => [a.id, a]));
const aliases = {
  fish: "animals/fish_carp",
  water: "liquid",
  wind: "legacy/effects/wind",
  roots: "effects/root_system",
};
const titles = {
  limited: ["Ví dụ · Không phải mọi loài", "Example · Not all species"],
  question: ["Câu hỏi mở", "Open question"],
  assume: ["Tình huống giả định", "What if?"],
  uncertain: ["Điều chưa rõ", "Open question"],
  compare: ["Đặt cạnh nhau", "Side by side"],
};
function read(t, prev, m) {
  if (!m) return;
  const { entities, scope, intents } = m;
  const ids = entities
    .filter((e) => !e.absent && e.role !== "reference")
    .map((e) => aliases[e.id] ?? e.id)
    .filter((id) => records.has(id));
  const unique = [...new Set(ids)];
  if (
    !unique.length ||
    /nhật thực|nguyệt thực|eclipse|ròng rọc|pulley|khu rừng|sườn đồi|forest|vịt|\bducks?\b/u.test(
      t,
    )
  )
    return;
  const mode =
    scope === "limited"
      ? "limited"
      : intents.includes("hypothetical") && intents.includes("question")
        ? "assume"
        : intents.includes("question")
          ? "question"
          : /chưa rõ|chưa biết|unclear|unknown/.test(t)
            ? "uncertain"
            : intents.includes("compare") &&
                unique.length === 2 &&
                /kim loại|gỗ|metal|wood/.test(t)
              ? "compare"
              : null;
  if (!mode) return;
  // A question previews its subject. A mechanism requires a later assertion.
  const items = mode === "compare" ? unique : unique.slice(0, 1);
  const warning =
    unique.length > items.length
      ? "Câu có nhiều đối tượng, chỉ minh họa chủ thể đầu tiên."
      : "";
  return { action: mode, items, from: 0, to: 1, warning };
}
const id = (a) => a + "@1";
function layout(g, s) {
  const [l, top, w, h] = g.safe,
    pair = s.items.length > 1;
  const size = Math.min(
    h * (pair && g.v ? 0.285 : 0.55),
    w * (pair && !g.v ? 0.38 : 0.77),
  );
  tag(g, s, titles, s.action, g.w / 2, top + h * 0.078);
  s.items.forEach((asset, i) => {
    const a = records.get(asset),
      x = l + w * (pair && !g.v ? 0.26 + 0.48 * i : 0.5),
      y = top + h * (pair && g.v ? 0.3 + 0.434 * i : 0.485);
    g.add(id(asset), asset, x, y, size);
    g.label(
      "name" + i,
      a.labels[s.locale],
      x,
      y + size * 0.5 + (g.v ? 57 : 62),
      pair && !g.v ? w * 0.43 : w,
      { size: g.v ? 38 : 34 },
    );
  });
  return g;
}
function poses(s, g, t) {
  return Object.fromEntries(
    s.items.map((a, i) => [
      id(a),
      { k: 0.86 + 0.14 * ease(1.45 * t - i * 0.37) },
    ]),
  );
}
async function prepare(s, g) {
  const data = s.items.map((x) => records.get(x)),
    draw = await Promise.all(s.items.map(painter));
  const colors = data[0].style,
    wet = colors.name === "underwater";
  return (c, t, time) => {
    const grad = c.createLinearGradient(0, 0, 0, g.h);
    grad.addColorStop(0, colors.background);
    grad.addColorStop(1, wet ? p.deep : colors.mid + "88");
    box(c, 0, 0, g.w, g.h, p.haze);
    box(c, 0, 0, g.w, g.h, grad);
    if (wet)
      for (let i = 0; i < 22; i++) {
        const x = (183.59 * i) % g.w,
          y = g.h - ((i * 83 + time * 25) % g.h);
        oval(c, x, y, 5 + (i % 10), 5 + (i % 10), null, p.foam + "80", 2);
      }
    g.draw(
      c,
      t,
      (ctx, n) => {
        const i = s.items.indexOf(n.asset),
          a = data[i],
          d = n.rect[2];
        const [, , w, h] = a.viewBox;
        oval(ctx, 0, 0, d * 0.5, d * 0.5, p.foam + "ba", p.cloud, 4);
        ctx.save();
        ctx.rotate(0.5 + ease(t) * 1.1 + i * 2);
        for (let j = 0; j < 4; j++) {
          shape(
            ctx,
            "M" +
              -d * 0.07 +
              " " +
              -d * 0.51 +
              "q" +
              d * 0.07 +
              " " +
              -d * 0.006 +
              " " +
              d * 0.14 +
              " 0",
            null,
            p.abyss,
            6,
          );
          ctx.rotate(Math.PI / 2);
        }
        ctx.restore();
        draw[i](ctx, 0, 0, (0.86 * d * w) / Math.max(w, h), time);
      },
      poses(s, g, t),
    );
  };
}
export const focus = {
  kind: "focus",
  version: 1,
  read,
  layout,
  poses,
  prepare,
  schema: z.object({
    action: z.enum(Object.keys(titles)),
    items: z
      .array(z.enum([...records.keys()]))
      .min(1)
      .max(2),
  }),
  subject: (s) => id(s.items[0]),
  active: () => true,
};
