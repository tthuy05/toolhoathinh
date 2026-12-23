import fs from "node:fs";
import { plan, settings } from "./lib/plan.js";
import { render } from "./lib/render.js";
const [name = "A", height = "720", aspect = "wide"] = process.argv.slice(2);
if (!/^[A-Z]+$/.test(name)) throw Error("A, B, C, D");
const script = [...name]
  .map((id) => fs.readFileSync("fixtures/knowledge/" + id + ".txt", "utf8"))
  .join("\n\n");
if (!["wide", "vertical"].includes(aspect)) throw Error("wide/vertical");
const started = performance.now();
global.fetch = () => {
  throw Error("Offline");
};
const o = settings.parse({
    preset: "knowledge",
    script,
    height: +height,
    portrait: aspect === "vertical",
  }),
  board = plan(o);
const base =
  "data/samples/v3-" + name.toLowerCase() + "-" + height + "-" + aspect;
const out = fs.existsSync(base) ? base + "-" + Date.now() : base;
const planMs = performance.now() - started;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(
  out + "/storyboard.json",
  JSON.stringify({ options: o, board }, null, 2),
);
console.log(
  out,
  board.shots.length,
  board.actors.map((a) => a.name),
);
const report = await render(o, board, "data", out, (p) => {
  if (p.key) console.log(p.index, p.frames, p.hits, p.elapsed);
});
const stats = {
  ...report,
  planMs,
  peakRSS: process.resourceUsage().maxRSS * 1024,
};
const log = out + "/benchmark.json";
if (fs.existsSync(log) && !fs.existsSync(out + "/first-run.json"))
  fs.copyFileSync(log, out + "/first-run.json");
fs.writeFileSync(log, JSON.stringify(stats, null, 2));
console.log(JSON.stringify(stats));
