import init from "@echogarden/espeak-ng-emscripten";
import fs from "node:fs";
import { hash } from "./plan.js";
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
export function speech(text, voice, pitch, speed) {
  if (engine.set_voice(voice === "en-gb" ? "en" : voice) !== 0)
    throw Error("Thiếu giọng " + voice);
  engine.pitch = pitch;
  engine.rate = speed;
  let chunks = [];
  engine.synthesize(text.replace(/[<>\[\]]/g, " "), (a) => {
    chunks.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
    return 0;
  });
  let b = Buffer.concat(chunks);
  if (!b.length || !b.some(Boolean))
    throw Error("Không tạo được giọng cho câu này.");
  return wav(new Int16Array(b.buffer, b.byteOffset, b.length / 2));
}
export function mix(s, o, dir, key) {
  let raw = new Int16Array();
  if (o.voice) {
    let f =
      dir +
      "/" +
      hash(["espeak035", s.text, s.sound, s.pitch, o.rate]) +
      ".wav";
    let b = fs.existsSync(f) && fs.readFileSync(f);
    if (
      !b ||
      b.length < 46 ||
      b.readUInt32LE(40) !== b.length - 44 ||
      b.toString("ascii", 0, 4) !== "RIFF"
    ) {
      b = speech(s.text, s.sound, s.pitch, o.rate);
      fs.writeFileSync(f, b);
    }
    raw = new Int16Array(b.buffer, b.byteOffset + 44, (b.length - 44) / 2);
  }
  let frames = Math.ceil(
    (Math.max(
      1.8,
      raw.length / rate + 0.32,
      s.text.length / (o.voice ? 22 : 14),
    ) +
      s.extra) *
      o.fps,
  );
  let pcm = new Int16Array(Math.round((frames * rate) / o.fps)),
    mouth = [],
    energy = 0,
    peak = 1;
  for (let a of raw) peak = Math.max(peak, Math.abs(a));
  let tone = effects[/chim|bird/i.test(s.text) ? "bird" : s.action];
  for (let i = 0; i < pcm.length; i++) {
    let t = i / rate,
      f = Math.floor(t * o.fps),
      v = ((raw[i - 2205] || 0) * 25300) / peak;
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
    if (o.sfx && tone) {
      let u = t % (tone > 1000 ? 0.42 : 0.68);
      if (u < 0.16)
        v +=
          1350 *
          Math.sin(u * 6.283 * (tone + u * tone * 0.9)) *
          Math.sin((u / 0.16) * Math.PI) ** 2;
    }
    pcm[i] = v * Math.min(1, t * 25, ((pcm.length - i) / rate) * 25);
  }
  fs.writeFileSync(key + ".wav", wav(pcm));
  return { frames, mouth };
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
