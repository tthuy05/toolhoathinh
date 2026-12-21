import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { vietnameseIPA, utterance, synthesize } from "../lib/audio.js";
import {
  installed,
  voiceFor,
  neuralIds,
  verify,
  files,
} from "../lib/voice-model.js";
import { tokenize, releaseVoice } from "../lib/piper.js";
test("Piper Vietnamese IPA preserves tones and sentence punctuation", () => {
  const sentences = tokenize(
    "Cháu cảm ơn ông! Mình đi thăm vườn trước nhé?",
    vietnameseIPA,
  );
  assert.deepEqual(
    sentences.map((t) => t.join("")),
    ["tʃˈaɜw kˈaː4m ˈəːn ˈoŋ!", "mˈi2ɲ ɗˈi tˈam vˈyə2n tʃˈyəɜc ɲˈɛɜ?"],
  );
  assert.equal(voiceFor("vi", "piper", "character/grandpa"), neuralIds[2]);
  assert.equal(voiceFor("vi", "piper"), neuralIds[0]);
  assert.equal(voiceFor("vi-VN-x-central", "piper"), "vi-VN-x-central");
  assert.equal(voiceFor("en-us", "piper"), "en-us");
  assert.throws(() => verify(files[0], Buffer.alloc(files[0].size)), /Sai mã/);
});
test(
  "all five Piper voices synthesize offline with aligned cache",
  { skip: !installed() },
  async (t) => {
    t.mock.method(globalThis, "fetch", () => {
      throw Error("network");
    });
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "studio-audio-"));
    t.after(async () => {
      await releaseVoice();
      fs.rmSync(dir, { recursive: true, force: true });
    });
    const settings = { rate: 155, voice: true };
    const hashes = new Set();
    for (const sound of neuralIds) {
      const s = { sound, text: "Mẹ bảo bé Phương mím môi.", pitch: 60 };
      const a = await utterance(s, settings, dir);
      assert.ok(a.raw.length > 10000);
      assert.ok(a.phones.some((p) => p.phone === "m"));
      assert.ok(
        a.phones.every(
          (p, i) =>
            p.start < p.end &&
            p.end <= a.raw.length &&
            (!i || p.start >= a.phones[i - 1].end),
        ),
      );
      const cached = await utterance(s, settings, dir);
      assert.deepEqual(a, cached);
      hashes.add(a.digest);
    }
    assert.equal(hashes.size, 5);
    const s = { sound: neuralIds[0], text: "Kiểm tra giọng Việt.", pitch: 50 };
    const a = await utterance(s, settings, dir);
    const f = fs
      .readdirSync(dir)
      .find(
        (f) =>
          f.endsWith(".json") &&
          JSON.parse(fs.readFileSync(path.join(dir, f))).digest === a.digest,
      );
    fs.writeFileSync(path.join(dir, f), "{");
    assert.ok((await utterance(s, settings, dir)).phones.length);
    assert.equal(fetch.mock.callCount(), 0);
    assert.ok(
      (await synthesize(s.text, s.sound, 50, 110)).audio.length >
        (await synthesize(s.text, s.sound, 50, 210)).audio.length,
    );
  },
);
