import test from "node:test";
import assert from "node:assert/strict";
import {
  voiceRegistry,
  narrators,
  englishFiles,
  verify,
  installed,
} from "../lib/voice-model.js";
import { synthesize, preRoll, mix } from "../lib/audio.js";
import { releaseVoice } from "../lib/piper.js";
import { plan, settings } from "../lib/plan.js";
import { narration, normalize } from "../lib/knowledge/speech.js";
import { preflight } from "../lib/knowledge/qa.js";

test("one voice per locale, no substitution on missing model or unsupported locale", () => {
  const o = settings.parse({
    preset: "knowledge",
    language: "en",
    script:
      "The pulley changes the direction of a pull.\n\nOne fixed pulley guides the rope.",
  });
  const b = plan(o);
  assert.equal(b.lang, "en");
  assert.equal(preflight(b, o).voice, narrators.en.voice);
  assert.equal(b.shots[0].lesson.locale, "en");
  assert.ok(b.shots[0].extra > b.shots.at(-1).extra);
  assert.throws(() => settings.parse({ ...o, language: "fr" }));
  assert.throws(
    () => verify(englishFiles[0], Buffer.from("missing")),
    /voices:install:en/,
  );
  assert.equal(installed([{ name: "missing.onnx", size: 105 }]), false);
  assert.equal(voiceRegistry().length, 2);
  b.shots[1].voice = narrators.vi.voice;
  assert.throws(() => preflight(b, o), /Giọng đọc/);
});
test("units, abbreviations, dictionary, accents and paragraphs stay mapped to source", () => {
  const src = "Dr. Matt measured 5.05 cm.\n\nA 2% change?";
  const parts = narration(src, "en", { Matt: "Matthew" });
  assert.equal(parts.length, 2);
  assert.equal(
    parts[0].spoken,
    "Doctor Matthew measured 5 point 0 5 centimeters.",
  );
  assert.equal(parts[1].spoken, "A 2 percent change?");
  for (const s of parts)
    assert.equal(src.slice(s.sourceStart, s.sourceEnd), s.text);
  assert.equal(
    normalize("Bé đếm 3,2 kg.").normalize("NFC"),
    "Bé đếm 3 phẩy 2 ki lô gam.",
  );
  assert.equal(
    normalize("1 km/h at 1 °C", "en"),
    "1 kilometer per hour at 1 degree Celsius",
  );
  assert.equal(
    normalize("Ví dụ A+B", "vi", { "A+B": "a cộng bê" }),
    "Ví dụ a cộng bê",
  );
});
test("onset detector leaves voiced attacks and dialogue untouched", () => {
  const raw = new Int16Array(22050).fill(170);
  const phones = [{ phone: "m", start: 6100, end: 9800 }];
  raw.fill(2, 7200, 8200);
  raw.fill(4000, 8200);
  assert.ok(preRoll(raw, phones) >= 7200);
  raw[100] = 13000;
  assert.equal(preRoll(raw, phones), 0);
  assert.equal(preRoll(raw, []), 0);
});
for (const voice of voiceRegistry())
  test("real offline " + voice.name, { skip: !voice.installed }, async () => {
    try {
      const { audio, phones } = await synthesize(
        voice.sample,
        voice.voice,
        50,
        voice.preset.rate,
      );
      const raw = new Int16Array(
        audio.buffer,
        audio.byteOffset + 44,
        (audio.length - 44) / 2,
      );
      assert.ok(raw.length > 22050 && raw.some((a) => a > 2048));
      assert.equal(audio.readUInt32LE(24), 22050);
      assert.equal(!!phones.length, voice.language === "vi");
      const opts = settings.parse({
        preset: "knowledge",
        language: voice.language,
        script: voice.sample,
      });
      const track = mix(plan(opts).shots[0], opts, null, {
        raw,
        phones,
        digest: "test",
      });
      assert.ok(
        track.sync.speechSamples + track.sync.lead <=
          (track.frames * 22050) / opts.fps,
      );
      assert.deepEqual(track.mouth, []);
    } finally {
      await releaseVoice();
    }
  });
