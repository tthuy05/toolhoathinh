import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { checkDirectory } from "./storage.js";
export const version = "8.1";
export function workspaceId(directory = "data") {
  const location = fs.realpathSync.native(directory);
  return createHash("sha256")
    .update(process.platform === "win32" ? location.toLowerCase() : location)
    .digest("hex")
    .slice(0, 24);
}
const root = path.resolve(import.meta.dirname, "../..");
const fingerprint = createHash("sha256");
for (const directory of ["lib", "web", "."]) {
  const folder = path.join(root, directory);
  for (const name of fs
    .readdirSync(folder, { recursive: directory !== "." })
    .filter((x) => /\.(js|css|html)$/.test(x))
    .sort())
    fingerprint.update(name).update(fs.readFileSync(path.join(folder, name)));
}
export const build = fingerprint.digest("hex").slice(0, 16);
export function localFile(root, ...items) {
  let dir = path.resolve(root);
  if (!items.length) throw Error("Thiếu tên tệp.");
  for (const item of items) {
    checkDirectory(dir);
    if (!item || item === "." || item === ".." || /[\\/:\0]/.test(item))
      throw Error("Tên tệp không hợp lệ.");
    dir = path.join(dir, item);
  }
  if (!fs.lstatSync(dir, { throwIfNoEntry: false })?.isFile())
    throw Error("Không tìm thấy tệp hợp lệ.");
  return dir;
}
export function limits(clock = Date.now) {
  let until = 0;
  const counters = new Map();
  return (req, res, next) => {
    const cost =
      req.path === "/api/storyboard"
        ? "preview"
        : req.path === "/api/doctor"
          ? "doctor"
          : req.method === "POST"
            ? req.path === "/api/voice"
              ? "voice"
              : req.path.startsWith("/api/production/")
                ? "batch"
                : "write"
            : null;
    if (!cost) return next();
    const now = clock();
    if (now >= until) {
      until = now + 60000;
      counters.clear();
    }
    const n = (counters.get(cost) || 0) + 1;
    counters.set(cost, n);
    if (
      n > { preview: 40, doctor: 30, voice: 50, batch: 120, write: 420 }[cost]
    )
      return res
        .status(429)
        .json({ error: "Quá nhiều yêu cầu. Đợi một phút rồi thử lại." });
    next();
  };
}
