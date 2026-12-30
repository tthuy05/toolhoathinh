import { normalize } from "./knowledge/speech.js";
import { viNumbers } from "./vi-text.js";
import { narrateVi } from "./vi-narration.js";
import { inspectVoice } from "./voice-quality.js";
import { softOnset } from "./story/onset.js";
import init from "@echogarden/espeak-ng-emscripten";
import fs from "node:fs";
import { publishCache } from "./production/storage.js";
import { hash } from "./plan.js";
import { createHash } from "node:crypto";
import {
  neuralIds,
  files,
  englishId,
  englishFiles,
  narrators,
} from "./voice-model.js";
import { infer } from "./piper.js";
import { articulate } from "./visemes.js";
const m = await init(),
  engine = new m.eSpeakNGWorker(),
  rate = engine.samplerate;
export const voices = engine.list_voices().map((v) => v.identifier);
export const effects = {
  walk: 108,
  run: 142,
  jump: 370,
  give: 612,
  point: 810,
  read: 240,
  write: 410,
  nod: 194,
  sit: 120,
  wave: 630,
  bird: 1850,
  pick_up: 522,
};
function wav(pcm) {
  const b = Buffer.alloc(44 + pcm.byteLength);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(pcm.byteLength, 40);
  Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength).copy(b, 44);
  return b;
}
export function speech(text, voice, pitch, speed, phones = []) {
  if (engine.set_voice(voice === "en-gb" ? "en" : voice) !== 0)
    throw Error("Thiếu giọng " + voice);
  engine.pitch = pitch;
  engine.rate = speed;
  let chunks = [];
  const events = [];
  engine.synthesize(text.replace(/[<>\[\]]/g, " "), (a, markers) => {
    chunks.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
    for (const marker of markers)
      if (marker.type === "phoneme")
        events.push({
          phone: marker.id || "",
          at: Math.round((marker.audio_position * rate) / 1000),
        });
    return 0;
  });
  let b = Buffer.concat(chunks);
  if (!b.length || !b.some(Boolean))
    throw Error("Không tạo được giọng cho câu này.");
  for (const [i, e] of events.entries()) {
    const end = Math.min(events[i + 1]?.at ?? b.length / 2, b.length / 2);
    if (end > e.at) phones.push({ phone: e.phone, start: e.at, end });
  }
  return wav(new Int16Array(b.buffer, b.byteOffset, b.length / 2));
}
export function vietnameseIPA(text) {
  return phonetic(text, "vi");
}
function phonetic(text, lang) {
  if (engine.set_voice(lang) !== 0) throw Error("Thiếu bộ phát âm " + lang);
  const ptr = engine.convert_to_phonemes(text, true).ptr;
  const end = m.HEAPU8.indexOf(0, ptr);
  if (!ptr || end < ptr) throw Error("Không phân tích được âm vị.");
  return Buffer.from(m.HEAPU8.subarray(ptr, end)).toString("utf8");
}
export async function synthesize(
  text,
  voice,
  pitch,
  speed,
  { prepared = false, narration = true } = {},
) {
  const vi =
    neuralIds.includes(voice) || voice === "vi" || voice.startsWith("vi-VN-");
  if (vi) text = viNumbers(prepared ? text : normalize(text, "vi"));
  if (voice !== englishId && !neuralIds.includes(voice)) {
    const phones = [];
    return { audio: speech(text, voice, pitch, speed, phones), phones };
  }
  if (vi && narration) {
    const { pcm, phones } = await narrateVi(
      text,
      voice,
      pitch ?? 50,
      speed,
      vietnameseIPA,
    );
    return { audio: wav(pcm), phones };
  }
  const { pcm, phones } = await infer(
    text,
    voice,
    speed,
    voice === englishId ? (chunk) => phonetic(chunk, "en") : vietnameseIPA,
    pitch,
  );
  return { audio: wav(pcm), phones };
}
// Neural synthesis varies a little on each pass. Cache the timing and waveform
// as a pair and include their checksum in the key of the associated video.
export async function utterance(s, o, dir, metrics) {
  if (!o.voice) return { raw: new Int16Array(), phones: [], digest: "silent" };
  const vi =
    neuralIds.includes(s.sound) ||
    s.sound === "vi" ||
    s.sound.startsWith("vi-VN-");
  const narration = o.preset === "knowledge";
  const revision =
    s.sound === englishId
      ? ["bryce-1", ...englishFiles.map((f) => f.sha)]
      : neuralIds.includes(s.sound)
        ? ["piper-1", ...files.map((f) => f.sha)]
        : "espeak035-ipa";
  const spoken = s.spoken ?? s.text;
  const base =
    dir +
    "/" +
    hash([
      revision,
      ...(vi ? [narrators.vi.lexicon, narration] : []),
      ...(s.spoken ? [narrators[o.language]?.lexicon || "vi-normal-1"] : []),
      spoken,
      s.sound,
      s.pitch,
      o.rate,
    ]);
  const checksum = (b, phones) =>
    createHash("sha256").update(b).update(JSON.stringify(phones)).digest("hex");
  let audio, meta;
  if (fs.existsSync(base + ".wav") && fs.existsSync(base + ".phones.json")) {
    try {
      const b = fs.readFileSync(base + ".wav");
      meta = JSON.parse(fs.readFileSync(base + ".phones.json", "utf8"));
      if (
        b.length > 44 &&
        b.readUInt32LE(40) === b.length - 44 &&
        Array.isArray(meta.phones) &&
        checksum(b, meta.phones) === meta.digest
      )
        audio = b;
    } catch {
      /* interrupted cache write */
    }
  }
  if (metrics) {
    metrics.ttsHit = !!audio;
    metrics.speechKey = base.slice(-64);
  }
  if (!audio) {
    const result = await synthesize(spoken, s.sound, s.pitch, o.rate, {
      prepared: !!s.spoken,
      narration,
    });
    audio = result.audio;
    meta = { phones: result.phones, digest: checksum(audio, result.phones) };
    publishCache(base + ".wav", audio);
    publishCache(base + ".phones.json", JSON.stringify(meta));
  }
  return {
    ...meta,
    raw: new Int16Array(
      audio.buffer,
      audio.byteOffset + 44,
      (audio.length - 44) / 2,
    ),
  };
}
// A VITS leading breath may extend into the first phone. Require a quiet
// boundary following low-level noise. Preserve the entire sample clock.
export function preRoll(raw, phones) {
  const first = phones?.[0]?.start;
  if (!first || first < rate * 0.11) return 0;
  const block = Math.floor(rate * 0.012);
  let low = 0;
  for (
    let i = 0;
    i + block < Math.min(raw.length, first + rate * 0.245, rate * 0.85);
    i += block
  ) {
    let sum = 0;
    for (let j = i; j < i + block; j++) sum += raw[j] * raw[j];
    const rms = Math.sqrt(sum / block);
    if (rms > 330) break;
    if (rms > 65) low++;
    if (low >= 5 && rms < 28 && i > first - rate * 0.11) return i;
  }
  return 0;
}
function breathGain(at, end) {
  return at >= end ? 1 : Math.max(0.06, 1 + (at - end) / (rate * 0.023));
}
export function previewNarration({ audio, phones }) {
  const raw = new Int16Array(
    audio.buffer,
    audio.byteOffset + 44,
    (audio.length - 44) / 2,
  );
  const end = preRoll(raw, phones);
  for (let i = 0; i < end; i++) raw[i] *= breathGain(i, end);
  return audio;
}
export function mix(s, o, key, { raw, phones, digest }) {
  const narration = o.preset === "knowledge";
  const voiceQuality =
    narration && o.language === "vi"
      ? inspectVoice(raw, phones, rate, s.sourceIndex ?? 0)
      : undefined;
  const lead = Math.round(rate * (narration ? 0.045 : 0.1));
  let frames = Math.ceil(
    (Math.max(
      narration ? 0.65 : 1.8,
      raw.length / rate + (narration ? 0.14 : 0.32),
      narration ? 0 : s.text.length / (o.voice ? 22 : 14),
    ) +
      s.extra) *
      o.fps,
  );
  let pcm = new Int16Array(Math.round((frames * rate) / o.fps)),
    mouth = [],
    energy = 0,
    peak = 1;
  let squares = 0,
    active = 0;
  for (let a of raw) {
    peak = Math.max(peak, Math.abs(a));
    if (Math.abs(a) > 240) {
      squares += a * a;
      active++;
    }
  }
  const gain = narration
    ? (Math.min(
        41000 / peak,
        6130 / Math.max(1, Math.sqrt(squares / Math.max(1, active))),
      ) *
        o.volume) /
      100
    : 25300 / peak;
  const onset =
    o.story && o.language === "vi"
      ? softOnset(raw, phones, rate) || preRoll(raw, phones)
      : narration
        ? preRoll(raw, phones)
        : 0;
  let tone = effects[/chim|bird/i.test(s.text) ? "bird" : s.action];
  for (let i = 0; i < pcm.length; i++) {
    let t = i / rate,
      f = Math.floor(t * o.fps),
      v = (raw[i - lead] || 0) * gain;
    if (onset && i >= lead) v *= breathGain(i - lead, onset);
    energy = energy * 0.993 + Math.abs(v) * 0.007;
    mouth[f] = Math.max(mouth[f] || 0, Math.min(8, Math.floor(energy / 400)));
    if (o.music) {
      let freq = (
        o.style === "educational"
          ? [330, 392, 494, 440, 392, 330]
          : [262, 330, 392, 523, 440, 392]
      )[Math.floor(t * 2) % 6];
      v +=
        Math.sin(t * 6.283 * freq) *
        Math.sin(Math.PI * ((t * 2) % 1)) ** 2 *
        (energy > 250 ? 380 : 980);
    }
    if (o.sfx && tone && (!narration || t < 0.7)) {
      let u = t % (tone > 1000 ? 0.42 : 0.68);
      if (u < 0.16)
        v +=
          (narration ? 550 : 1350) *
          Math.sin(u * 6.283 * (tone + u * tone * 0.9)) *
          Math.sin((u / 0.16) * Math.PI) ** 2;
    }
    // Preserve the quiet syllables. Roll off only loud peaks before resampling and AAC.
    if (narration && Math.abs(v) > 14800)
      v =
        Math.sign(v) * (14800 + 8700 * Math.tanh((Math.abs(v) - 14800) / 8700));
    pcm[i] = v * Math.min(1, t * 25, ((pcm.length - i) / rate) * 25);
  }
  const audio = wav(pcm);
  if (key) fs.writeFileSync(key + ".wav", audio);
  const sync = narration
    ? {
        speechSamples: raw.length,
        lead,
        sampleRate: rate,
        speechDigest: digest,
        ...(voiceQuality ? { voiceQuality } : {}),
      }
    : o.style === "viet_v2" && phones.length
      ? articulate(phones, frames, o.fps, rate, lead, s.speaker)
      : {};
  return {
    frames,
    mouth: narration ? [] : mouth,
    sync,
    ...(!key ? { audio } : {}),
  };
}
export function sampleEffect(action) {
  let a = new Int16Array(rate);
  for (let i = 0; i < rate; i++) {
    let t = (i / rate) % 0.42;
    if (t < 0.16)
      a[i] =
        9000 *
        Math.sin(t * 6.283 * effects[action] * (1 + t * 0.9)) *
        Math.sin((t / 0.16) * Math.PI) ** 2;
  }
  return wav(a);
}
