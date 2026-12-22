// Local, offline acceptance renders. Use a fresh run name to preserve every prior export.
import fs from "node:fs";
import { settings, plan } from "../lib/plan.js";
import { render } from "../lib/render.js";
const [source, run, height = "720", aspect = "wide", cache = "shared"] =
  process.argv.slice(2);
if (
  !/^[a-z0-9_-]+$/i.test(run || "") ||
  !/^[a-z0-9_-]+$/i.test(cache) ||
  !["wide", "vertical"].includes(aspect)
)
  throw Error("Sai tên bản chạy");
const dir = "data/v4/" + run,
  root = "data/v4/cache-" + cache;
if (fs.existsSync(dir)) throw Error("Chọn tên mới để bảo toàn bản dựng.");
fs.mkdirSync(root, { recursive: true });
fs.mkdirSync(dir);
let calls = 0;
global.fetch = () => {
  calls++;
  throw Error("Chế độ ngoại tuyến");
};
const script = fs.readFileSync(source, "utf8");
const begin = performance.now();
const options = settings.parse({
  preset: "knowledge",
  script,
  height: +height,
  quality: process.env.STUDIO_TEST_PROFILE || undefined,
  visualSource: process.argv[9]
    ? fs.readFileSync(process.argv[9], "utf8")
    : undefined,
  language: process.argv[8] || "vi",
  rate: process.argv[7] ? Number(process.argv[7]) : undefined,
  portrait: aspect === "vertical",
});
const board = plan(options);
const write = (key, obj) =>
  fs.writeFileSync(dir + "/" + key + ".json", JSON.stringify(obj, null, 2));
write("storyboard", { options, board });
const planMs = performance.now() - begin;
const report = await render(options, board, root, dir, (e) => {
  if (e.key) console.log(e.index, e.total, e.frames, e.hits, e.elapsed);
});
const stats = {
  ...report,
  planMs,
  wall: (performance.now() - begin) / 1000,
  peakMiB: process.resourceUsage().maxRSS / 1024,
  calls,
};
write("benchmark", stats);
console.log("OK", dir, stats.wall, stats.peakMiB, calls);
