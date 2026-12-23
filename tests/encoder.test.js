import assert from "node:assert/strict";
import test from "node:test";
import { detectEncoder, requireSpace } from "../lib/production/encoder.js";
import { readModel, verify, englishFiles } from "../lib/voice-model.js";
test("check CPU codecs even when hardware appears in the encoder list", () => {
  const list = "libx264 aac h264_nvenc";
  assert.throws(
    () =>
      detectEncoder(null, () => {
        throw Error();
      }),
    /PATH/,
  );
  assert.throws(() => detectEncoder(null, () => "h264_nvenc"), /AAC/);
  assert.equal(detectEncoder("cpu", () => list).name, "libx264");
  assert.equal(detectEncoder(null, () => "libx264 aac ").name, "libx264");
  assert.equal(
    detectEncoder(null, (a) => {
      if (a.length > 1) throw Error("driver");
      return list;
    }).name,
    "libx264",
  );
  const calls = [];
  assert.equal(
    detectEncoder(null, (a) => {
      calls.push(a);
      return list;
    }).name,
    "h264_nvenc",
  );
  assert.equal(calls.length, 2);
  assert.ok(calls[1].includes("testsrc2=size=1280x720:rate=24"));
});
test("insufficient workspace and unavailable or invalid model stop before synthesis", () => {
  assert.throws(
    () => requireSpace({ bavail: 2, bsize: 4096 }, 100),
    /Dung lượng/,
  );
  assert.throws(() => readModel({ name: "absent-test.onnx" }), /Thiếu giọng/);
  assert.throws(
    () => verify(englishFiles[0], Buffer.from("bad")),
    /voices:install:en/,
  );
});
