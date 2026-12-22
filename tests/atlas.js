import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
import {
  catalog,
  painter,
  domains,
  findAsset,
} from "../lib/science/catalog.js";
import { p, box } from "../lib/science/style.js";
import assert from "node:assert/strict";
const dir = "data/v4/atlas/";
fs.mkdirSync(dir, { recursive: true });
const entries = catalog.toSorted((a, b) => a.domain - b.domain);
const panel = createCanvas(220, 220),
  g = panel.getContext("2d");
const problems = [];
for (let page = 0; page < Math.ceil(entries.length / 48); page++) {
  const items = entries.slice(page * 48, page * 48 + 48);
  const sheet = createCanvas(8 * 144, Math.ceil(items.length / 8) * 151),
    c = sheet.getContext("2d");
  box(c, 0, 0, sheet.width, sheet.height, p.cloud);
  for (let [i, r] of items.entries()) {
    const {
      id,
      viewBox: [, , w, h],
    } = r;
    const x = (i % 8) * 144,
      y = Math.floor(i / 8) * 151;
    const paint = await painter(id);
    for (const t of [0, 0.45, 1.2]) {
      g.clearRect(0, 0, 220, 220);
      paint(g, 110, 110, (196 * w) / Math.max(w, h), t);
      const rgba = panel.data();
      let count = 0,
        touch = 0;
      for (let k = 3; k < rgba.length; k += 4)
        if (rgba[k] > 25) {
          count++;
          const j = (k - 3) / 4;
          if (j % 220 < 5 || j % 220 >= 215 || j < 1100 || j >= 47300) touch++;
        }
      if (count < 100 || touch) problems.push({ id, count, touch, t });
      if (t === 0.45) {
        box(c, x + 4, y + 3, 136, 118, r.style.background, 14);
        c.drawImage(panel, x + 14, y + 3, 116, 116);
        c.fillStyle = p.ink;
        c.font = "bold 13px Arial";
        c.textAlign = "center";
        c.fillText(r.domain + " · " + r.labels.vi, x + 72, y + 138, 138);
      }
    }
    for (const term of Object.values(r.alias).flat())
      if (findAsset(term, r.series)?.id !== id) problems.push({ id, term });
  }
  fs.writeFileSync(
    dir + "sheet-" + page + ".jpg",
    sheet.toBuffer("image/jpeg", 95),
  );
}
const coverage = domains.map((series, i) => ({
  series,
  entries: entries.filter((r) => r.domain === i + 1).map((r) => r.id),
}));
assert.ok(coverage.every((r) => r.entries.length));
fs.writeFileSync(
  dir + "index.json",
  JSON.stringify({ coverage, entries, problems }, null, 2),
);
console.log(entries.length, "assets", problems);
assert.equal(problems.length, 0);
