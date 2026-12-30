// Find a quiet valley before voiced sound. Never cut samples or move phoneme timestamps.
export function softOnset(raw, phones, hz) {
  const start = phones[0]?.start;
  if (!(start > hz * 0.075)) return 0;
  const block = Math.round(hz * 0.01);
  const limit = Math.min(raw.length - block, start + hz * 0.55, hz * 0.88);
  function energy(i) {
    let sum = 0;
    for (let j = i; j < i + block; j++) sum += raw[j] ** 2;
    return Math.sqrt(sum / block);
  }
  let at = 0,
    breath = 0;
  while (at < limit) {
    const rms = energy(at);
    if (rms >= 385) break;
    if (rms > 62) breath++;
    at += block;
  }
  if (at >= limit || breath < 5) return 0;
  for (let i = at - block; i > Math.max(block * 5, at - 15 * block); i -= block)
    if (energy(i) < 30) return i;
  return at > block * 17 ? at - 9 * block : 0;
}
