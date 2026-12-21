import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

export const modelDir = path.resolve(import.meta.dirname, "../data/voices");
export const modelSource =
  "https://huggingface.co/CakeByVPBank/piper-pgl-v4-vi_VN-version39_epoch39/resolve/8ea50134bea762f6a1faac671e1a33c41871289c/vi_VN-csa-voice-piper-v3-medium.onnx";
export const files = [
  {
    name: "vi.json",
    suffix: ".json",
    size: 4917,
    sha: "919c6f45f16e6549e5f72ae4961bf191abbb661830574e7786ab13da496a408e",
  },
  {
    name: "vi.onnx",
    suffix: "",
    size: 77100991,
    sha: "99424831c88afec929eba3aef83a1b3d92f261b0bdc771bc2458f7f1ba63b6d2",
  },
];
export function verify(file, bytes) {
  if (
    bytes.length !== file.size ||
    createHash("sha256").update(bytes).digest("hex") !== file.sha
  )
    throw Error(
      "Sai mã kiểm tra giọng Việt " +
        file.name +
        ". Chạy npm.cmd run voices:install.",
    );
  return bytes;
}
export function readModel(file) {
  const name = path.join(modelDir, file.name);
  if (!fs.existsSync(name))
    throw Error(
      "Thiếu giọng Piper. Chạy npm.cmd run voices:install hoặc chọn eSpeak NG.",
    );
  return verify(file, fs.readFileSync(name));
}
export function installed() {
  return files.every(
    (f) =>
      fs.statSync(path.join(modelDir, f.name), { throwIfNoEntry: false })
        ?.size === f.size,
  );
}
export const voiceNames = [
  "Ngọc Lan",
  "Minh Anh",
  "Quang Huy",
  "Thu Hà",
  "Yến Nhi",
];
export const neuralIds = voiceNames.map((_, i) => "vi-piper-" + i);
export function voiceFor(id, tts, character) {
  if (id !== "vi" || tts !== "piper") return id;
  if (!character) return neuralIds[0];
  const name = character.split("/").at(-1);
  if (
    [
      "grandpa",
      "farmer",
      "father",
      "fisherman",
      "uncle",
      "elder_man",
      "builder",
      "young_man",
      "gardener",
    ].includes(name)
  )
    return neuralIds[2];
  if (["grandma", "teacher", "elder_woman", "aunt"].includes(name))
    return neuralIds[1];
  return neuralIds[3];
}
