import fs from "node:fs";
import { plan, settings } from "./lib/plan.js";
import { render } from "./lib/render.js";
for (let file of fs
  .readdirSync("fixtures/scripts")
  .filter((x) => x.includes(process.argv[2] || ""))) {
  let o = settings.parse({
      script: fs.readFileSync("fixtures/scripts/" + file, "utf8"),
      height: +process.argv[3] || (file.startsWith("english") ? 1080 : 720),
      portrait: file.startsWith("modern"),
      style: file.startsWith("educ") ? "educational" : "vietnamese_story",
    }),
    board = plan(o),
    root = "data/samples/" + file.split(".")[0];
  let info = await render(o, board, root, root, (p) => {
    if (p.stage !== "Dựng hình") console.log(p.stage, p.index);
  });
  fs.writeFileSync(root + "/storyboard.json", JSON.stringify(board, null, 2));
  console.log(root, "Skia eSpeak NG paid_requests=0", info, board.warning);
}
