import test from "node:test";
import assert from "node:assert/strict";
import { articulate, shapeFor } from "../lib/visemes.js";
import { synthesize } from "../lib/audio.js";
import { perform } from "../lib/v2/motion.js";
import { pack, rig } from "../lib/v2/pack.js";
import { detailsAt } from "../web/lips.js";

test("inspector tracks the selected speaker, closure and frame offset", () => {
  const shot = {
    speaker: "a",
    cast: [{ id: "a", name: "An" }],
    start: 10,
    frames: 2,
    phonemeRate: 22050,
    phonemes: [
      { ipa: "a", viseme: "A", start: 0, end: 805 },
      { ipa: "m", viseme: "MBP", start: 805, end: 920 },
    ],
    visemes: ["MBP", ""],
  };
  assert.equal(detailsAt([shot], 9, 24), null);
  const hit = detailsAt([shot], 10, 24);
  assert.equal(hit.actor, "An");
  assert.equal(hit.ipa, "m");
  assert.match(hit.shape, /Khép môi/);
  assert.equal(detailsAt([shot], 11, 24).shape, "Nghỉ");
});

test("Vietnamese IPA maps consonants, tones and vowels to existing mouth artwork", () => {
  const table = {
    b: "MBP",
    m: "MBP",
    p: "MBP",
    ɓ: "MBP",
    v: "FV",
    f: "FV",
    ˈaː4: "A",
    ˌɛ6: "E",
    ˈi2: "I",
    ˈoɜ: "O",
    ˈuə: "U",
    tʃ: "small",
    t̪: "small",
    " ": "",
    ",": "",
    "": "",
  };
  for (const [ipa, name] of Object.entries(table)) {
    assert.equal(shapeFor(ipa), name);
    if (name)
      for (const view of ["front", "right"])
        assert.ok(pack.faces[view].mouths[name]);
  }
});
for (const fps of [24, 30])
  test(
    "Piper short closures, silence and the audio lead at " + fps + " fps",
    () => {
      const rate = 22050;
      const phones = [
        { phone: "a", start: 0, end: 2010 },
        { phone: "m", start: 2010, end: 2280 },
        { phone: "o", start: 2280, end: 5500 },
        { phone: ".", start: 5500, end: 9100 },
        { phone: "v", start: 9700, end: 10000 },
        { phone: "i", start: 10000, end: 13000 },
      ];
      const a = articulate(phones, fps, fps, rate, 2205, "c1");
      assert.equal(a.phonemes[0].start, 2205);
      assert.equal(a.visemes[0], "");
      assert.ok(a.visemes.includes("MBP") && a.visemes.includes("FV"));
      assert.equal(a.visemes[Math.floor(0.43 * fps)], "");
      assert.equal(a.visemes.at(-1), "");
      for (const [i, v] of a.visemes.entries())
        if (v)
          assert.ok(
            a.phonemes.some(
              (p) =>
                p.viseme === v &&
                p.start < ((i + 1) * rate) / fps &&
                p.end > (i * rate) / fps,
            ),
          );
      assert.ok(
        !articulate(phones, fps, fps, rate, 2205, "").visemes.some(Boolean),
      );
    },
  );
test("only the visible speaking face articulates and restores its expression", () => {
  const actor = { id: "c0", recipe: 5 };
  const s = { action: "talk", speaker: "c0", focus: "c0", mood: "smile" };
  const pose = (view, id, viseme) =>
    perform(
      rig("character/child", view),
      { ...actor, id },
      s,
      0.2,
      0.3,
      viseme,
      0,
    );
  assert.equal(pose("front", "c0", "MBP").mouth, "MBP");
  assert.equal(pose("right", "c0", "U").mouth, "U");
  assert.equal(pose("back", "c0", "MBP").mouth, undefined);
  assert.equal(pose("front", "c1", "O").mouth, undefined);
  assert.equal(pose("right", "c0", "").mouth, undefined);
  assert.equal(pose("right", "c0", "").expression, "happy");
});
test("eSpeak fallback supplies timed phonemes, even across two sentences", async () => {
  const { phones, audio } = await synthesize(
    "Bà và mẹ gặp Phương. Môi bé Minh.",
    "vi",
    50,
    155,
  );
  assert.ok(phones.some((p) => p.phone === "f"));
  assert.ok(phones.some((p) => p.phone === "m"));
  assert.ok(
    phones.every(
      (p) =>
        p.start >= 0 && p.end > p.start && p.end <= (audio.length - 44) / 2,
    ),
  );
  const a = articulate(phones, 120, 30, 22050, 2205, "c1");
  for (const v of ["A", "E", "I", "O", "FV", "MBP", ""])
    assert.ok(a.visemes.includes(v), v);
});
