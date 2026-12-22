import { unzipSync } from "fflate";
import mammoth from "mammoth";
import { loadImage, createCanvas } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import fs from "node:fs";
export function archive(b) {
  let total = 0,
    count = 0;
  return unzipSync(b, {
    filter: (e) => {
      if (
        ++count > 500 ||
        !e.name ||
        e.name.startsWith("/") ||
        /[\\:\0]/.test(e.name) ||
        e.name
          .split("/")
          .some((x) => ["..", "__proto__", "constructor"].includes(x)) ||
        (total += e.originalSize) > 15000000
      )
        throw Error("Gói không an toàn hoặc quá lớn.");
      return true;
    },
  });
}
export async function readScript(b, type) {
  if (!(b instanceof Uint8Array) || !b.length)
    throw Error("Tệp kịch bản trống.");
  if (b.length > 6000000) throw Error("Tệp kịch bản vượt quá 6 MB.");
  const script = await decodeScript(b, type);
  if (!script.trim()) throw Error("Kịch bản trống.");
  if (script.length > 30000) throw Error("Kịch bản vượt quá 30.000 ký tự.");
  if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/u.test(script))
    throw Error("Tệp chứa dữ liệu nhị phân. Chọn TXT, MD hoặc DOCX.");
  return script;
}
async function decodeScript(b, type) {
  if (type === "docx") {
    let files;
    try {
      files = archive(b);
    } catch {
      throw Error("DOCX không hợp lệ hoặc quá lớn.");
    }
    if (
      !files["word/document.xml"] ||
      Object.keys(files).some((k) => /vbaProject/i.test(k))
    )
      throw Error("DOCX không hợp lệ");
    try {
      return (await mammoth.extractRawText({ buffer: Buffer.from(b) })).value;
    } catch {
      throw Error("Không đọc được nội dung DOCX.");
    }
  }
  if (!["txt", "md"].includes(type)) throw Error("Chỉ nhận TXT, MD, DOCX");
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(b);
  } catch {
    throw Error(
      "Tệp không phải UTF-8. Hãy lưu lại bằng UTF-8 để giữ dấu tiếng Việt.",
    );
  }
}
export async function assets(b, type) {
  let items = [];
  if (type === "zip") {
    let files = archive(b),
      manifest = JSON.parse(new TextDecoder().decode(files["manifest.json"]));
    if (
      !Array.isArray(manifest.images) ||
      !manifest.images.length ||
      manifest.images.length > 16
    )
      throw Error("Thiếu danh sách ảnh.");
    items = manifest.images.map((name) => files[name]);
  } else if (type === "png") items = [b];
  else throw Error("Chỉ nhận PNG hoặc ZIP");
  let pack = [];
  for (let bytes of items) {
    if (!bytes) throw Error("Thiếu ảnh trong gói");
    let buf = Buffer.from(bytes);
    if (
      buf.toString("hex", 0, 8) !== "89504e470d0a1a0a" ||
      buf.readUInt32BE(16) > 3000 ||
      buf.readUInt32BE(20) > 3000
    )
      throw Error("PNG không hợp lệ hoặc quá 3000 px");
    let img = await loadImage(buf),
      c = createCanvas(400, 300);
    c.getContext("2d").drawImage(img, 0, 0, 400, 300);
    pack.push([
      createHash("sha256").update(buf).digest("hex"),
      c.toBuffer("image/png"),
    ]);
  }
  for (let [id, png] of pack)
    fs.writeFileSync("data/assets/" + id + ".png", png);
  return pack.map(([id]) => id);
}
