import fs from "node:fs";
import path from "node:path";
import { randomUUID, createHash } from "node:crypto";
import { running } from "./queue.js";
export function checkDirectory(dir) {
  const s = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (s?.isSymbolicLink())
    throw Error("Không dùng liên kết thư mục cho dữ liệu dự án.");
}
export function publishCache(file, body, copy = false) {
  const temp = file + "." + randomUUID() + ".part";
  try {
    if (copy) fs.copyFileSync(body, temp, fs.constants.COPYFILE_EXCL);
    else fs.writeFileSync(temp, body, { flag: "wx" });
    fs.renameSync(temp, file);
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}
const format =
  /^((?:final-)?[0-9a-f]{64})\.(?:wav|mp4|ok|sha256|jpg|timing\.json|phones\.json)$/;
export function cachePlan(root, j, { days = 7, mb = 0, keep = true } = {}) {
  const dir = path.join(root, "cache");
  checkDirectory(root);
  checkDirectory(dir);
  const groups = new Map();
  const active = path.join(dir, "current.json");
  let live;
  if (keep && fs.lstatSync(active, { throwIfNoEntry: false })?.isFile()) {
    try {
      const keys = JSON.parse(fs.readFileSync(active, "utf8"));
      if (Array.isArray(keys) && keys.length) live = new Set(keys);
    } catch {}
  }
  let total = 0;
  for (const name of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const key = name.match(format)?.[1];
    if (!key) continue;
    const s = fs.lstatSync(path.join(dir, name));
    if (!s.isFile() || s.nlink !== 1) continue;
    total += s.size;
    const group = groups.get(key) || { key, bytes: 0, used: 0, files: [] };
    group.files.push([name, s.size, s.mtimeMs, s.ino]);
    group.bytes += s.size;
    group.used = Math.max(group.used, s.mtimeMs, s.atimeMs);
    groups.set(key, group);
  }
  const remove = [];
  let bytes = 0,
    count = 0;
  if (!j.cachePinned && !running(j) && j.status !== "paused") {
    for (const g of [...groups.values()].sort((a, b) => a.used - b.used)) {
      if (keep && (!live || live.has(g.key))) continue;
      if (
        g.used > Date.now() - days * 864e5 ||
        (mb && total - bytes <= mb * 1e6)
      )
        continue;
      remove.push(g);
      bytes += g.bytes;
      count += g.files.length;
    }
  }
  const token = createHash("sha256")
    .update(
      JSON.stringify([j.id, j.rev, days, mb, keep, remove.map((g) => g.files)]),
    )
    .digest("hex");
  return { token, remove, total, bytes, count };
}
export function cleanCache(root, j, opts) {
  const p = cachePlan(root, j, opts);
  if (p.token !== opts.token || !p.count)
    throw Error("Danh sách đã thay đổi hoặc được bảo vệ. Hãy xem trước lại.");
  for (const g of p.remove)
    for (const [name] of g.files) fs.unlinkSync(path.join(root, "cache", name));
  return p.remove.map((g) => g.key);
}
