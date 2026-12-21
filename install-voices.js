import fs from "node:fs";
import path from "node:path";
import {
  modelSource,
  files,
  modelDir,
  verify,
  readModel,
} from "./lib/voice-model.js";
fs.mkdirSync(modelDir, { recursive: true });
for (const file of files) {
  try {
    readModel(file);
    console.log("Đã kiểm tra", file.name);
    continue;
  } catch {}
  console.log("Đang tải", file.name);
  const res = await fetch(modelSource + file.suffix, {
    signal: AbortSignal.timeout(180000),
  });
  if (!res.ok) throw Error("Không tải được giọng Việt. HTTP " + res.status);
  const bytes = verify(file, Buffer.from(await res.arrayBuffer()));
  const target = path.join(modelDir, file.name);
  fs.writeFileSync(target + ".part", bytes);
  fs.renameSync(target + ".part", target);
}
console.log("Đã cài 5 giọng Piper tiếng Việt.");
