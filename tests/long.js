import { settings, plan } from "../lib/plan.js";
import { render } from "../lib/render.js";
import fs from "node:fs";
const dir = "data/long";
const scene = fs.readFileSync(
  "fixtures/scripts/vietnamese_rural_story.txt",
  "utf8",
);
const o = settings.parse({ script: scene.repeat(7), height: 540, music: true }),
  board = plan(o);
const info = await render(o, board, dir, dir);
console.log(info);
if (info.duration < 120 || info.hits < 20)
  throw Error("Unexpected duration or cache count");
