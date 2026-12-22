import assert from "node:assert/strict";
import fs from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { resolve } from "../lib/render.js";
import { plan, settings } from "../lib/plan.js";
import { Textures, drawRig, prepareRig } from "../lib/v2/rig.js";
import { pack } from "../lib/v2/pack.js";
import { vietStage, sprite } from "../lib/v2/scene.js";
import {
  bible,
  p,
  styleId,
  profile,
  box,
  at,
  oval,
  shape,
} from "../lib/science/style.js";
const dir = "data/v4/style/";
fs.mkdirSync(dir, { recursive: true });
const luminance = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16) / 255)
    .reduce(
      (sum, n, i) =>
        sum +
        [0.2126, 0.7152, 0.0722][i] *
          (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4),
      0,
    );
const contrast =
  (luminance(bible.type.foreground) + 0.05) /
  (luminance(bible.type.background) + 0.05);
assert.ok(contrast >= bible.type.minContrast);
assert.equal(p.ink, pack.style.ink);
assert.throws(() => profile("constructor"));
assert.throws(() => {
  p.ink = "#ffffff";
});
const options = settings.parse({
    preset: "knowledge",
    script: fs.readFileSync("fixtures/knowledge/pond.txt", "utf8"),
  }),
  board = plan(options);
const sheet = createCanvas(1200, 1230),
  c = sheet.getContext("2d"),
  textures = new Textures();
box(c, 0, 0, 1200, 1230, p.cloud);
for (const [i, v] of ["front", "right", "back"].entries()) {
  const rig = await prepareRig(textures, "character/grandpa", v);
  drawRig(c, textures, rig, { x: 72 + i * 108, y: 181, dir: 1, scale: 0.92 });
}
for (const [i, id] of [
  "animals/duck",
  "animals/fish_carp",
  "props/book",
  "plants/lotus",
  "buildings/house_detailed",
  "effects/arrow_right",
].entries()) {
  const paint = await sprite(id),
    [, , w, h] = pack.assets[id].viewBox;
  at(c, 408 + 136 * i, 100, 132 / Math.max(w, h), () => {
    c.translate(-w / 2, -h / 2);
    paint(c, 0);
  });
}
for (const [i, id] of Object.keys(bible.profiles).entries()) {
  const { background, mid, accent } = profile(id),
    x = (i * 1200) / 7;
  box(c, x, 202, 172, 95, background);
  oval(c, x + 45, 245, 24, 24, mid, p.ink, 3);
  shape(c, `M${x + 80} 237h34v-13l28 21-28 21v-13h-34Z`, accent, p.ink, 3);
}
const rows = [];
for (const short of [720, 1080])
  for (const vertical of [false, true]) {
    const long = (short / 9) * 16,
      w = vertical ? short : long,
      h = vertical ? long : short,
      stage = vietStage(w, h);
    const shots = resolve(board, options);
    for (const [j, i] of [0, 2, 3].entries()) {
      const { s, cast } = shots[i];
      assert.ok(s.pond.duck);
      s.beats.forEach((b, k) =>
        Object.assign(b, { from: k * 40, end: (k + 1) * 40 }),
      );
      await stage.prepare(s, cast);
      stage.draw(s, cast, 0.58, 1.3, 0, s.text);
      const name = w + "x" + h + "-" + i + ".png";
      fs.writeFileSync(dir + name, stage.canvas.toBuffer("image/png"));
      const x = vertical ? (short === 720 ? 0 : 600) + j * 200 : j * 400,
        y = vertical ? 760 : short === 720 ? 302 : 531;
      c.drawImage(
        stage.canvas,
        x,
        y,
        vertical ? 200 : 400,
        vertical ? 356 : 225,
      );
      rows.push({ name, styleId, asset: "animals/duck", width: w, height: h });
    }
  }
c.fillStyle = p.ink;
c.font = "bold 22px Arial";
c.fillText(
  "Mây Studio   /   " + styleId + "    •    720p + 1080p    •    16:9 + 9:16",
  36,
  1172,
);
fs.writeFileSync(dir + "proof.jpg", sheet.toBuffer("image/jpeg", 94));
fs.writeFileSync(
  dir + "style.json",
  JSON.stringify({ bible, contrast, rows }, null, 2),
);
console.log("OK", rows.length, contrast);
