import fs from "node:fs";
import assert from "node:assert/strict";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { settings, plan } from "../lib/plan.js";
import { preflight } from "../lib/knowledge/qa.js";
import { vietStage } from "../lib/v2/scene.js";
import { libraryEntries } from "../lib/science/catalog.js";
const base = "data/v4/",
  dir = base + "coverage/";
fs.mkdirSync(dir, { recursive: true });
globalThis.fetch = () => {
  throw Error("offline");
};
const topics = JSON.parse(fs.readFileSync(base + "topics.json"));
const lines = fs
  .readdirSync(base)
  .filter((f) => /^mini-\d{2,3}\.txt$/.test(f))
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
  .flatMap((f) =>
    fs
      .readFileSync(base + f, "utf8")
      .trim()
      .split(/\r?\n/),
  );
const valid = new Set([
  ...libraryEntries.map((x) => x.id),
  "fish",
  "water",
  "sun",
  "moon",
  "earth",
  "arrow",
]);
const results = [];
const first = Number(process.argv[2] || 1),
  last = Number(process.argv[3] || lines.length);
const rows = Array.from({ length: last - first + 1 }, (_, j) => first + j);
for (const i of rows) {
  const topic = topics[i - 1];
  const [expected, script] = lines[i - 1].split("|"),
    [action, ...entities] = expected.split(" ");
  const item = {
    id: topic.id,
    series: topic.series,
    script,
    expected: { action, entities },
    fallback: "review",
    shots: [],
    warnings: [],
    status: "FAIL",
  };
  results.push(item);
  try {
    const o = settings.parse({
      script,
      preset: "knowledge",
      language: "vi",
      height: 540,
    });
    const b = plan(o);
    const qa = preflight(b, o);
    item.warnings = qa.warnings;
    item.coverage = qa.coverage;
    const stage = vietStage(640, 360),
      sheet = createCanvas(1280, b.shots.length * 360),
      c = sheet.getContext("2d");
    for (const [j, row] of b.shots.entries()) {
      const s = structuredClone(row),
        m = s.lesson;
      s.beats.forEach((b, k) => {
        b.from = Math.floor((k * 96) / s.beats.length);
        b.end = Math.floor(((k + 1) * 96) / s.beats.length);
      });
      const observed = {
        kind: m?.kind || s.target,
        actual: m?.action || m?.motion?.action || s.waterAction || s.action,
        locale: m?.locale || o.language,
        mapped: script.slice(s.sourceStart, s.sourceEnd) === s.text,
        assets: m?.components || s.assets,
      };
      item.shots.push(observed);
      await stage.prepare(s, b.actors);
      const known = new Set([
        ...observed.assets,
        ...(s.graph?.nodes || []).map((n) => n.asset),
      ]);
      if (s.target === "pond" && s.pond?.duck) known.add("animals/duck");
      if (m?.kind === "gills") known.add("fish");
      observed.assets = [...known];
      observed.labels = s.graph?.labels?.flatMap((l) => l.rows) || [];
      let a;
      for (const [k, t] of [0.18, 0.79].entries()) {
        stage.draw(s, b.actors, t, 3 * t, 0, "", o.style, null);
        c.drawImage(stage.canvas, k * 640, j * 360);
        const pixels = stage.canvas
          .getContext("2d")
          .getImageData(0, 0, 640, 360).data;
        if (a) {
          let delta = 0,
            ink = 0;
          for (let x = 0; x < a.length; x += 4) {
            if (
              Math.abs(pixels[x] - a[x]) +
                Math.abs(pixels[x + 1] - a[x + 1]) +
                Math.abs(pixels[x + 2] - a[x + 2]) >
              26
            )
              delta++;
            if (pixels[x] < 120 && pixels[x + 1] < 140) ink++;
          }
          observed.changed = delta;
          observed.ink = ink;
        } else a = pixels;
      }
      // Still cutaways explicitly kept on screen while the narrator names them.
      observed.hold =
        (m?.kind === "gecko" &&
          m.action === "foot" &&
          observed.labels.includes("Bàn chân tắc kè")) ||
        (m?.kind === "forest" &&
          m.action === "bare" &&
          observed.labels.includes("Giả định · Đất trống"));
      observed.match =
        (observed.kind === action || observed.actual === action) &&
        entities.every((id) => known.has(id)) &&
        observed.mapped &&
        observed.locale === "vi" &&
        observed.ink > 300 &&
        (observed.hold ? observed.changed === 0 : observed.changed > 90) &&
        s.target !== "excerpt" &&
        (!m?.components || m.components.every((id) => valid.has(id)));
    }
    item.evidence = topic.id + ".jpg";
    fs.writeFileSync(dir + item.evidence, sheet.toBuffer("image/jpeg", 89));
    item.status =
      qa.coverage === 100 &&
      item.shots.length >= 2 &&
      item.shots.some((s) => !s.hold) &&
      item.shots.every((s) => s.match)
        ? "PASS"
        : "PARTIAL";
  } catch (e) {
    item.error = e.message.slice(0, 150);
  }
  if (item.status !== "PASS")
    console.log(
      i,
      item.status,
      item.error ||
        item.shots
          .map((s) =>
            [s.actual, s.kind, s.assets.join(","), s.changed].join("/"),
          )
          .join(" "),
    );
}
for (let start = first; start <= last; start += 10) {
  const sheet = createCanvas(1280, 900),
    c = sheet.getContext("2d");
  c.fillStyle = "#22536a";
  c.fillRect(0, 0, 1280, 900);
  for (let j = 0; j < 10 && start + j <= last; j++) {
    const item = results[start + j - first];
    if (!item.evidence) continue;
    const image = await loadImage(dir + item.evidence);
    for (let k = 0; k < 2; k++)
      c.drawImage(
        image,
        k * 640,
        0,
        640,
        360,
        (j % 2) * 640 + k * 320,
        Math.floor(j / 2) * 180,
        320,
        180,
      );
  }
  fs.writeFileSync(
    dir + "sheet-" + start + ".jpg",
    sheet.toBuffer("image/jpeg", 93),
  );
}
fs.writeFileSync(
  dir + "report-" + first + "-" + last + ".json",
  JSON.stringify(results, null, 2),
);
console.log(
  "PASS",
  results.filter((x) => x.status === "PASS").length,
  "/",
  results.length,
);
if (last === 150 && first === 1) assert.equal(results.length, 150);
