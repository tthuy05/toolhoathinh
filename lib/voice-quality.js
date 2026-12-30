// Inspect the voice stem before mixing. Effects can mask a missing line.
export function inspectVoice(raw, phones, hz, index) {
  const fail = (message) => {
    throw Error("Lỗi thuyết minh ở cảnh " + (index + 1) + ". " + message);
  };
  // Piper delimits Vietnamese syllables with spaces. Only flag a span
  // whose entire signal is near the noise floor, never an isolated stop.
  let at = 0,
    start = -1,
    syllable = 0;
  const checkSyllable = () => {
    if (start < 0) return;
    syllable++;
    if (at - start >= hz * 0.08) {
      let energy = 0;
      for (let i = start; i < at; i++) energy += raw[i] ** 2;
      if (energy < (at - start) * 45 ** 2)
        fail("Mất tiếng ở âm tiết " + syllable + ". Hãy kiểm tra cách đọc.");
    }
    start = -1;
  };
  for (const p of phones) {
    if (
      !Number.isInteger(p.start) ||
      !Number.isInteger(p.end) ||
      p.start < at ||
      p.end <= p.start ||
      p.end > raw.length
    )
      fail("Mốc âm vị không khớp với bản thu.");
    if (/^[ ,.!?…:;]$/u.test(p.phone)) checkSyllable();
    else if (start < 0) start = p.start;
    at = p.end;
  }
  checkSyllable();
  let peak = 0,
    clips = 0,
    power = 0,
    first = -1,
    last = 0,
    gap = 0;
  const step = Math.round(hz * 0.01);
  for (let i = 0; i < raw.length; i += step) {
    const end = Math.min(raw.length, i + step);
    let sum = 0;
    for (let j = i; j < end; j++) {
      const a = Math.abs(raw[j]);
      peak = Math.max(a, peak);
      sum += a * a;
      if (a >= 32760) clips++;
    }
    power += sum;
    if (sum > (end - i) * 160 ** 2) {
      if (first < 0) first = i;
      else gap = Math.max(gap, i - last);
      last = end;
    }
  }
  const rmsDb = 10 * Math.log10(power / (raw.length * 32768 ** 2));
  if (
    first < 0 ||
    peak < 480 ||
    !Number.isFinite(rmsDb) ||
    rmsDb < -52 ||
    last - first < hz * 0.04
  )
    fail(
      "Thiếu tiếng nói hoặc mức thu quá nhỏ. Hãy kiểm tra văn bản và cách đọc.",
    );
  if (clips > raw.length * 0.001) fail("Bản thu bị vỡ tiếng.");
  if (gap > hz * 1.8)
    fail("Khoảng lặng bất thường giữa câu. Hãy kiểm tra và chia lại câu.");
  return {
    peak,
    rmsDb: +rmsDb.toFixed(2),
    start: first,
    end: last,
    maxGapMs: Math.round((gap * 1000) / hz),
  };
}
