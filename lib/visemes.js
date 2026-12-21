// Timings are integer samples relative to the start of a shot. Empty
// visemes restore the current expression, including during sentence gaps.
export function shapeFor(phone) {
  const sound = phone.normalize("NFD").replace(/[\p{M}ˈˌːˑ0-9-]/gu, "");
  if (!sound || /^[\s.,;:!?…|]+$/u.test(sound)) return "";
  if (/^[mbpɓ]/u.test(sound)) return "MBP";
  if (/^[fvɸβʋ]/u.test(sound)) return "FV";
  if (/^[aɑɐæʌ]/u.test(sound)) return "A";
  if (/^[ɛeəɜɤɘ]/u.test(sound)) return "E";
  if (/^[iɪjɨɯy]/u.test(sound)) return "I";
  if (/^[oɔɒ]/u.test(sound)) return "O";
  if (/^[uʊw]/u.test(sound)) return "U";
  return "small";
}
export function articulate(phones, frames, fps, rate, lead, speaker) {
  const phonemes = phones.map(({ phone, start, end }) => ({
    ipa: phone,
    start: start + lead,
    end: end + lead,
    viseme: shapeFor(phone),
  }));
  const visemes = Array(frames).fill("");
  const step = rate / fps;
  const scores = new Float64Array(frames);
  if (speaker)
    for (const [index, p] of phonemes.entries()) {
      if (!p.viseme) continue;
      // A sub-frame word separator is not a pause in the performance.
      const gap = phonemes[index + 1];
      const end =
        gap?.ipa === " " &&
        gap.end - p.end <= rate * 0.044 &&
        phonemes[index + 2]?.viseme
          ? gap.end
          : p.end;
      for (
        let f = Math.floor(p.start / step);
        f < frames && f * step < end;
        f++
      ) {
        const overlap =
          Math.min(end, (f + 1) * step) - Math.max(p.start, f * step);
        if (overlap <= 0) continue;
        // Reserve a single frame for short closures that would otherwise
        // disappear between two vowels when sampling at 24 or 30 fps.
        const closure = p.viseme === "MBP" || p.viseme === "FV";
        const center = Math.floor((p.start + p.end) / 2 / step);
        const score = overlap + (closure && f === center ? step : 0);
        if (score > scores[f]) {
          scores[f] = score;
          visemes[f] = p.viseme;
        }
      }
    }
  return { phonemeRate: rate, phonemes, visemes };
}
