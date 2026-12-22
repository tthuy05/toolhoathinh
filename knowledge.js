import fs from "node:fs";
import { plan, settings } from "./lib/plan.js";
import { render } from "./lib/render.js";
const [name = "A", height = "720", aspect = "wide"] = process.argv.slice(2);
if (!/^[A-Z]+$/.test(name)) throw Error("A, B, C, D");
const script = [...name]
  .map((id) => fs.readFileSync("fixtures/knowledge/" + id + ".txt", "utf8"))
  .join("\n");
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
const out =
  "data/samples/v3-" + name.toLowerCase() + "-" + height + "-" + aspect;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(out + "/storyboard.json", JSON.stringify(board, null, 2));
console.log(
  out,
  board.shots.length,
  board.actors.map((a) => a.name),
);
const report = await render(o, board, "data", out, (p) => {
  if (p.key) console.log(p.index, p.frames, p.hits, p.elapsed);
});
console.log(JSON.stringify(report));
