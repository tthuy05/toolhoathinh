import { BinaryReader, BinaryWriter, WireType } from "@bufbuild/protobuf/wire";
import {
  files,
  readModel,
  neuralIds,
  englishId,
  englishFiles,
} from "./voice-model.js";

const durationName = "/Ceil_output_0";
const message = WireType.LengthDelimited;
// In this pinned VITS export the input of ReduceSum is the per-token
// duration in mel hops. Expose that existing tensor alongside the waveform.
// Only ModelProto.graph (7) and GraphProto.output (12) need to be touched.
function exposeDurations(bytes) {
  const r = new BinaryReader(bytes);
  while (r.pos < r.len) {
    const start = r.pos,
      [field, wire] = r.tag();
    if (field !== 7) {
      r.skip(wire);
      continue;
    }
    const graph = r.bytes();
    if (
      !Buffer.from(graph.buffer, graph.byteOffset, graph.length).includes(
        durationName,
      )
    )
      throw Error("Thiếu tensor thời lượng của Piper.");
    const output = new BinaryWriter()
      .tag(12, message)
      .fork()
      .tag(1, message)
      .string(durationName)
      .tag(2, message)
      .fork() // ValueInfoProto.type
      .tag(1, message)
      .fork() // TypeProto.tensor_type
      .tag(1, WireType.Varint)
      .uint32(1) // FLOAT
      .tag(2, message)
      .fork(); // shape [batch, 1, tokens]
    for (const n of ["batch_size", 1, "phonemes"]) {
      output.tag(1, message).fork();
      if (n === 1) output.tag(1, WireType.Varint).uint32(n);
      else output.tag(2, message).string(n);
      output.join();
    }
    const extra = output.join().join().join().join().finish();
    const header = new BinaryWriter()
      .tag(7, message)
      .uint32(graph.length + extra.length)
      .finish();
    return Buffer.concat([
      bytes.subarray(0, start),
      header,
      graph,
      extra,
      bytes.subarray(r.pos),
    ]);
  }
  throw Error("Không đọc được mô hình Piper.");
}
const sessions = new Map();
async function initialize(english) {
  const bundle = english ? englishFiles : files;
  const config = JSON.parse(readModel(bundle[0]));
  if (
    config.audio.sample_rate !== 22050 ||
    config.espeak.voice !== (english ? "en" : "vi")
  )
    throw Error("Cấu hình Piper không phù hợp");
  const raw = readModel(bundle[1]);
  const model = english ? raw : exposeDurations(raw);
  const ort = await import("onnxruntime-node");
  const session = await ort.InferenceSession.create(model, {
    graphOptimizationLevel: "basic",
    executionProviders: ["cpu"],
    intraOpNumThreads: 4,
    interOpNumThreads: 1,
    extra: {
      session: {
        "intra_op.allow_spinning": "0",
        "inter_op.allow_spinning": "0",
      },
    },
  });
  return { session, config, Tensor: ort.Tensor };
}
// eSpeak's Vietnamese IPA includes a tone digit or ɜ after a vowel.
// Keep those codepoints in the model input, and preserve phone boundaries.
export function tokenize(text, ipa) {
  const sentences = [];
  let tokens = [];
  for (const match of text
    .normalize()
    .replace(/[<>\[\]]/g, " ")
    .matchAll(/([^,;:.!?…]+)([,;:.!?…]*)/gu)) {
    const chunk = match[1].trim();
    if (!chunk) continue;
    const punctuation = match[2][0]?.replace("…", ".") || "";
    if (tokens.length) tokens.push(" ");
    const words = ipa(chunk)
      .normalize("NFD")
      .replace(/\([^)]+\)/g, "")
      .trim()
      .split(/\s+/);
    for (const [i, word] of words.entries()) {
      if (i) tokens.push(" ");
      tokens.push(...word.split("_").filter((x) => x && x !== "|"));
    }
    if (punctuation) tokens.push(punctuation);
    if (/[.?!]/.test(punctuation)) {
      sentences.push(tokens);
      tokens = [];
    }
  }
  if (tokens.length) sentences.push(tokens);
  return sentences;
}
export async function releaseVoice() {
  const active = Array.from(sessions.values());
  sessions.clear();
  for (const session of active) await (await session).session.release();
}
export async function infer(text, voice, speed, ipa, pitch = 50) {
  const english = voice === englishId;
  const sid = neuralIds.indexOf(voice);
  if (sid < 0 && !english) throw Error("Sai giọng Piper");
  if (!sessions.has(english))
    sessions.set(
      english,
      initialize(english).catch((e) => {
        sessions.delete(english);
        throw e;
      }),
    );
  const { session, config, Tensor } = await sessions.get(english);
  const map = config.phoneme_id_map;
  const parts = [],
    phones = [];
  const pitchRatio =
    1 + Math.min(0.105, Math.max(-0.064, (pitch - 50) * 0.0045));
  let length = 0;
  for (const sentence of tokenize(text, ipa)) {
    const ids = [...map["^"], ...map["_"]],
      ranges = [];
    for (const phone of sentence) {
      const start = ids.length;
      for (const symbol of phone)
        if (map[symbol]) ids.push(...map[symbol], ...map["_"]);
      if (ids.length > start) ranges.push({ phone, start, end: ids.length });
    }
    if (!ranges.length) continue;
    ids.push(...map["$"]);
    const long = (values, shape) =>
      new Tensor("int64", BigInt64Array.from(values, BigInt), shape);
    const result = await session.run({
      input: long(ids, [1, ids.length]),
      input_lengths: long([ids.length], [1]),
      ...(english ? {} : { sid: long([sid], [1]) }),
      scales: new Tensor(
        "float32",
        Float32Array.of(
          0.62,
          (english ? 1.06 : [1.36, 1.69, 1.51, 1.66, 1.08][sid]) *
            pitchRatio *
            Math.pow(155 / speed, 1.25),
          0.58,
        ),
        [3],
      ),
    });
    const samples = result.output.data;
    if (english) {
      // Single-speaker export. No token timings are claimed for this model.
      if (parts.length) {
        const pause = new Float32Array(3308);
        parts.push(pause);
        length += pause.length;
      }
      parts.push(samples);
      length += samples.length;
      continue;
    }
    const durations = result[durationName].data;
    const offsets = [0];
    for (const d of durations)
      offsets.push(offsets.at(-1) + d * config.hop_length);
    if (durations.length !== ids.length || offsets.at(-1) !== samples.length)
      throw Error("Thời lượng âm vị Piper lệch với âm thanh.");
    if (parts.length) {
      const pause = new Float32Array(3308);
      parts.push(pause);
      length += pause.length;
    }
    for (const { phone, start, end } of ranges)
      phones.push({
        phone,
        start: length + offsets[start],
        end: length + offsets[end],
      });
    parts.push(samples);
    length += samples.length;
  }
  const pcm = new Int16Array(Math.round(length / pitchRatio));
  let peak = 0;
  for (const part of parts)
    for (const x of part) peak = Math.max(peak, Math.abs(x));
  if (!(peak > 0.0001)) throw Error("Không tạo được giọng đọc Piper.");
  // A small pitch change differentiates the characters sharing a voice.
  // Warp the exact same sample clock for both the audio and its phone spans.
  const raw = new Float32Array(length);
  let offset = 0;
  for (const part of parts) {
    raw.set(part, offset);
    offset += part.length;
  }
  for (let i = 0; i < pcm.length; i++) {
    const at = i * pitchRatio,
      j = Math.floor(at),
      fraction = at - j;
    pcm[i] = Math.round(
      ((raw[j] * (1 - fraction) + (raw[j + 1] || 0) * fraction) * 28000) / peak,
    );
  }
  for (const p of phones) {
    p.start = Math.round(p.start / pitchRatio);
    p.end = Math.round(p.end / pitchRatio);
  }
  return { pcm, phones };
}
