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
      "Sai mã kiểm tra giọng " + file.name + ". Chạy " + installCommand(file),
    );
  return bytes;
}
export function readModel(file) {
  const name = path.join(modelDir, file.name);
  if (!fs.existsSync(name))
    throw Error("Thiếu giọng Piper. Chạy " + installCommand(file));
  return verify(file, fs.readFileSync(name));
}
function installCommand(file) {
  return (
    "npm.cmd run voices:install" + (englishFiles.includes(file) ? ":en" : "")
  );
}
export function installed(bundle = files) {
  return bundle.every(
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

export const englishId = "en-piper-bryce";
export const englishSource =
  "https://huggingface.co/rhasspy/piper-voices/resolve/97f2183611472245675bc257b5849a85ad0e853e/en/en_US/bryce/medium/en_US-bryce-medium.onnx";
export const englishFiles = [
  {
    name: "bryce.json",
    suffix: ".json",
    size: 4966,
    sha: "7ceb1bc4af6d4e41b6d1edbb86c67e91e01eaa71f66db4cd0ae92ac704d415be",
  },
  {
    name: "bryce.onnx",
    suffix: "",
    size: 63531379,
    sha: "dc9caa6c313199ffb5ac698b6e542fa6cba388aeaf2731e25262e33b9810aef1",
  },
];
export const narrators = {
  vi: {
    language: "vi",
    locale: "vi-VN",
    provider: "piper-cpu",
    name: voiceNames[2],
    voice: neuralIds[2],
    sampleRate: 22050,
    license: "MIT",
    model: "CakeByVPBank v3",
    revision: files[1].sha,
    sample: "Một con vịt đang thả mình trên mặt nước.",
    preset: { rate: 129, pitch: 50 },
    lexicon: "vi-narration-3",
  },
  en: {
    language: "en",
    locale: "en-US",
    provider: "piper-cpu",
    name: "Bryce",
    voice: englishId,
    sampleRate: 22050,
    license: "Public domain",
    model: "en_US-bryce-medium",
    revision: englishFiles[1].sha,
    sample: "When a duck floats at rest, the upward force balances its weight.",
    preset: { rate: 152, pitch: 50 },
    lexicon: "en-1",
  },
};
export function voiceRegistry() {
  return Object.values(narrators).map((entry) => ({
    ...entry,
    installed: installed(entry.language === "en" ? englishFiles : files),
  }));
}
