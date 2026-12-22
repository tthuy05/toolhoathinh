import { z } from "zod";
import { p, oval, at, box } from "./style.js";
import { tag } from "./ground.js";
export function panel(kind, version, labels, read, paint, opts = {}) {
  const key = kind + "@1";
  return {
    kind,
    version,
    read,
    schema: z.object({ action: z.enum(Object.keys(labels)), ...opts.fields }),
    subject: () => key,
    layout(g, s) {
      const [l, y, w, h] = g.safe;
      const [a, b] = opts.size?.(s, g) ?? [800, 400];
      const scale = Math.min(w / a, (h * 0.811) / b);
      g.add(key, kind, l + w / 2, y + h * 0.576, a * scale, b * scale, {});
      tag(g, s, labels, s.action, l + w / 2, y + h * 0.072);
      return g;
    },
    async prepare(s, g) {
      const [a, b] = opts.size?.(s, g) ?? [800, 400];
      const scale = g.nodes[0].rect[2] / a;
      const bg = opts.background?.(s, g);
      return (c, t, time) => {
        if (bg) bg(c, t, time);
        else {
          const gradient = c.createLinearGradient(0, 0, 0, g.h);
          gradient.addColorStop(0, p.haze);
          gradient.addColorStop(0.8, p.cloud);
          gradient.addColorStop(1, p.sand);
          box(c, 0, 0, g.w, g.h, gradient);
        }
        g.draw(c, t, (ctx) =>
          at(ctx, 0, 0, scale, () => paint(ctx, s, t, time, g)),
        );
      };
    },
  };
}
export function halo(c, x, y, r) {
  oval(c, x, y, r, r, p.shallows, p.abyss, 3);
  oval(
    c,
    x - r * 0.4,
    y - r * 0.44,
    r * 0.24,
    r * 0.13,
    p.foam,
    null,
    1,
    -0.66,
  );
}
