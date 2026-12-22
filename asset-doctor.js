import { inspectCatalog } from "./lib/science/inspect.js";
import fs from "node:fs";
const report = await inspectCatalog();
fs.mkdirSync("data/v4", { recursive: true });
fs.writeFileSync("data/v4/asset-doctor.json", JSON.stringify(report, null, 2));
console.log(
  report.assets.length,
  "đã kiểm",
  report.review.length,
  "nguồn cần xem quyền",
  report.issues,
);
if (report.issues.length) process.exitCode = 1;
