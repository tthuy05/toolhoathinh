import fs from "node:fs";
import path from "node:path";
import {
  modelSource,
  englishSource,
  englishFiles,
  files,
  modelDir,
  verify,
  readModel,
} from "./lib/voice-model.js";
const english = process.argv.includes("--english");
if (english && !process.argv.includes("--consent"))
  throw Error(
    "Cần đồng ý tải Bryce (~64 MB). Sau khi đồng ý, chạy npm.cmd run voices:install:en",
  );
fs.mkdirSync(modelDir, { recursive: true });
const bundle = english ? englishFiles : files;
const { bavail, bsize } = fs.statfsSync(modelDir);
if (
  !bundle.every((f) => fs.existsSync(path.join(modelDir, f.name))) &&
  bavail * bsize < bundle.reduce((sum, f) => sum + f.size, 0) * 2
)
  throw Error("Không đủ dung lượng cài giọng.");
for (const file of bundle) {
  try {
    readModel(file);
    console.log("Đã kiểm tra", file.name);
    continue;
  } catch {}
  console.log("Đang tải", file.name);
  const res = await fetch(
    (english ? englishSource : modelSource) + file.suffix,
    {
      signal: AbortSignal.timeout(180000),
    },
  );
  if (!res.ok) throw Error("Không tải được mô hình. HTTP " + res.status);
  const bytes = verify(file, Buffer.from(await res.arrayBuffer()));
  const target = path.join(modelDir, file.name);
  fs.writeFileSync(target + ".part", bytes);
  fs.renameSync(target + ".part", target);
}
console.log(
  english ? "Đã cài Bryce tiếng Anh." : "Đã cài 5 giọng Piper tiếng Việt.",
);
