import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { catalog, plan } from "./lib/plan.js";
import { effects } from "./lib/audio.js";
for (let dir of [".", "web", "lib", "tests"])
  for (let f of fs.readdirSync(dir).filter((x) => x.endsWith(".js")))
    execFileSync(process.execPath, ["--check", dir + "/" + f], {
      windowsHide: true,
    });
for (let file of fs.readdirSync("fixtures/scripts"))
  plan({ script: fs.readFileSync("fixtures/scripts/" + file, "utf8") });
fs.mkdirSync("data", { recursive: true });
fs.writeFileSync(
  "data/manifest.json",
  JSON.stringify(
    {
      version: 1,
      catalog,
      rig: ["adult", "woman", "child", "elder"],
      effects,
      licenses: "docs/ASSET_LICENSES.md",
    },
    null,
    2,
  ),
);
console.log("OK · web modules, fixtures, data/manifest.json");
