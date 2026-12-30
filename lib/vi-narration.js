import { infer } from "./piper.js";
import { softOnset } from "./story/onset.js";
import { narrators } from "./voice-model.js";
const hz = narrators.vi.sampleRate;
const units =
  /\b(?:ki lô|trăm|nghìn|triệu|phẩy|mi li|xăng ti)|độ xê|mét|ô xi|trên giây/iu;
const numeric =
  /^(?:không|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mốt|lăm|phẩy|nghìn|mươi|mười|trăm|triệu|tỷ|lẻ|ki|lô|gam|mét|xăng|ti|mi|li|giây|độ|xê|phần|trên|giờ|đến)$/iu;
const joinLeft =
  /^(?:và|nhưng|với|khi|những|các|một|vì|để|từ|trong|của|đang|sẽ|được|về|có|đã|rất|cho|trên|đến|ở|là|theo|thì|mà|bị|cả|nên|tại|càng|nếu|do)$/iu;
const link =
  /^(?:nhưng|vì|nên|khi|thì|để|khiến|còn|thay|và|nếu|rồi|trong|từ|dù|giúp)$/iu;
function breakAt(words) {
  let best = -Infinity,
    cut = 0;
  for (let i = 5; i <= Math.min(24, words.length - 5); i++) {
    const l = words[i - 1],
      r = words[i];
    let score = -Math.abs(i - Math.min(16, words.length / 2));
    if (/[,;:]$/.test(l)) score += 40;
    else {
      if (
        joinLeft.test(l) ||
        (numeric.test(l) && numeric.test(r)) ||
        (/^\p{Lu}/u.test(l) && /^\p{Lu}/u.test(r)) ||
        /^(?:áp suất|ô xi|mặt trời|trái đất|mặt trăng|sao kim|pít tông|không khí|xích đạo|hải ly|phân tử|quang hợp)$/iu.test(
          l + " " + r,
        )
      )
        score -= 45;
      if (link.test(r)) score += 15;
    }
    if (score > best) {
      best = score;
      cut = i;
    }
  }
  return cut;
}
// Break up synthesis, never the shot, subtitle text, or source offsets.
export function phrasePlan(text, rate, pitch) {
  const out = [];
  for (const sentence of text.match(/[^.!?…]+[.!?…]*/gu) || []) {
    const words = sentence.trim().split(/\s+/u);
    while (words.length) {
      const line = words
        .splice(0, words.length > 24 ? breakAt(words) : words.length)
        .join(" ");
      if (!line) continue;
      const question = /\?$/.test(line),
        emphasis = /!$/.test(line);
      const factor = /(?:^|\s)chấm(?!\p{L})/iu.test(line)
        ? 0.92
        : units.test(line)
          ? 0.94
          : question
            ? 0.975
            : 1;
      out.push({
        text: line,
        rate: Math.min(240, Math.max(100, Math.round(rate * factor))),
        pitch: Math.max(
          0,
          Math.min(
            99,
            pitch + (question ? 3 : emphasis ? 2 : factor < 0.97 ? -1 : 0),
          ),
        ),
        pause: question
          ? 0.25
          : /[.!…]$/.test(line)
            ? 0.17
            : /[,;:]$/.test(line)
              ? 0.105
              : 0.08,
      });
    }
  }
  return out;
}

function trimBreath({ pcm, phones }) {
  const onset = softOnset(pcm, phones, hz);
  if (onset < hz * 0.24) return { pcm, phones };
  // Keep a guard before the first audible attack, and keep every phoneme.
  const cut = Math.max(
    0,
    Math.min(onset - Math.round(hz * 0.055), phones[0].end - 1),
  );
  const data = pcm.subarray(cut);
  for (let i = 0; i < Math.min(300, data.length); i++)
    data[i] = Math.round((data[i] * i) / 300);
  return {
    pcm: data,
    phones: phones.map((p) => ({
      ...p,
      start: Math.max(0, p.start - cut),
      end: p.end - cut,
    })),
  };
}
function crowded({ phones }) {
  const starts = [
    phones[0]?.start,
    ...phones.filter((p) => p.phone === " ").map((p) => p.end),
  ];
  // Check sustained syllable rate rather than a single short vowel.
  return starts.some((s, j) => j >= 5 && s - starts[j - 5] < hz * 0.69);
}
export async function narrateVi(text, voice, pitch, rate, ipa) {
  const phrases = phrasePlan(text, rate, pitch);
  const parts = [],
    phones = [];
  let length = 0;
  const huy = voice === narrators.vi.voice;
  // The pinned male Piper voice frequently elides "chấm". Reinforce its
  // sắc marker in the IPA input only, without adding a syllable or a gap.
  const phonetic = huy
    ? (chunk) => {
        const value = ipa(chunk);
        if (!/(?:^|\s)chấm(?!\p{L})/iu.test(chunk)) return value;
        return value.replaceAll("tʃ_ˈəɜ_m_", "tʃ_ˈəɜɜɜɜ_m_");
      }
    : ipa;
  for (const [i, p] of phrases.entries()) {
    const run = async (speed) =>
      trimBreath(await infer(p.text, voice, speed, phonetic, p.pitch));
    let part = await run(p.rate);
    if (huy && p.rate > 105 && crowded(part)) {
      const retry = await run(Math.max(100, Math.round(p.rate * 0.9)));
      if (!crowded(retry) || retry.pcm.length > part.pcm.length) part = retry;
    }
    if (i) {
      const prev = phrases[i - 1],
        pause = Math.round(hz * prev.pause);
      if (!/[.!?…]$/.test(prev.text))
        phones.push({ phone: " ", start: length, end: length + pause });
      parts.push(new Int16Array(pause));
      length += pause;
    }
    for (const item of part.phones)
      phones.push({
        ...item,
        start: item.start + length,
        end: item.end + length,
      });
    parts.push(part.pcm);
    length += part.pcm.length;
  }
  if (!length) throw Error("Không có lời tiếng Việt để đọc.");
  const pcm = new Int16Array(length);
  let offset = 0;
  for (const a of parts) {
    pcm.set(a, offset);
    offset += a.length;
  }
  return { pcm, phones };
}
