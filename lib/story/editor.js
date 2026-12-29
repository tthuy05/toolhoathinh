import {
  count,
  upper,
  lower,
  key,
  words,
  tokens,
  common,
  relation,
} from "./evidence.js";
const bureaucratic =
  /^(?:(?:như chúng ta đã biết|có thể thấy rằng|bên cạnh đó|ngoài ra|trước hết|tiếp theo|cuối cùng|theo đó|có một thực tế là|điều đáng kinh ngạc là|it should be noted that|it is important to note that|as we all know|moreover|in addition|furthermore|in conclusion|firstly|finally)[, ]+)+/iu;
const clutter =
  /tiến hành |thực hiện việc |trong quá trình |một cách nhanh chóng|in order to |due to the fact that |at this point in time|for the purpose of /iu;
const stock =
  /không thể tin|kỳ diệu|thật kinh ngạc|hãy cùng|bí mật động trời|you won't believe|mind.blown|let.s dive|amazing fact/iu;
const generic =
  /tóm lại|kết luận|cảm ơn|đăng ký|như vậy là|in summary|in conclusion|that.s all|subscribe/iu;
const limit = (n, v) => Math.max(0, Math.min(n, Math.round(v)));
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
export function assessLine(l, i, lines, analysis) {
  const flags = [];
  const prev = lines[i - 1],
    n = count(l.text);
  if (bureaucratic.test(l.text) || clutter.test(l.text) || stock.test(l.text))
    flags.push("dry");
  if (
    n > (analysis.audience === "kids" ? 21 : 28) ||
    l.text.length > 158 ||
    l.text.split(/[,;]/).length > 3
  )
    flags.push("dense");
  if (i === 0 && n > 15) flags.push("slow");
  if (
    i > 1 &&
    lines
      .slice(i - 2, i)
      .every(
        (x) =>
          key(x.text).split(" ").slice(0, 2).join(" ") ===
          key(l.text).split(" ").slice(0, 2).join(" "),
      )
  )
    flags.push("repeat");
  if (prev && l.link === "cut" && !common(tokens(l.text), tokens(prev.text)))
    flags.push("gap");
  if (i === lines.length - 1 && generic.test(l.text)) flags.push("flat");
  if (lines.slice(0, i).some((x) => x.text === l.text)) flags.push("duplicate");
  return flags;
}
export function review(lines, a) {
  const faults = lines
    .map((l, i) => ({ i, flags: assessLine(l, i, lines, a) }))
    .filter((x) => x.flags.length);
  const bad = (flag) => faults.filter((f) => f.flags.includes(flag)).length;
  const unresolved = lines
    .filter(
      (l, i) =>
        l.opens && !lines.slice(i + 1).some((x) => x.answers === l.opens),
    )
    .map((l) => l.opens);
  if (!lines.some((l) => l.answers === "main")) unresolved.push("main");
  const n = lines.length,
    first = lines[0],
    last = lines.at(-1);
  const durations = lines.map(
    (l) => count(l.text) / (a.language === "vi" ? 4.45 : 2.73) + 0.54,
  );
  const seconds = Math.round(sum(durations));
  const seen = new Set();
  let stale = 0,
    run = 0,
    longest = 0,
    time = 0;
  const risks = [];
  for (const [i, l] of lines.entries()) {
    const terms = tokens(l.text);
    const fresh = [...terms].filter((t) => !seen.has(t));
    if (!fresh.length && !l.opens) {
      stale++;
      risks.push({ i, time: Math.round(time), issue: "stale" });
    }
    for (const t of terms) seen.add(t);
    run = i && lines[i - 1].role === l.role ? run + durations[i] : durations[i];
    longest = Math.max(longest, run);
    if (run > 20) risks.push({ i, time: Math.round(time), issue: "monotony" });
    time += durations[i];
  }
  const pivot = lines.findIndex((l) => l.answers === "main");
  const ten = durations.findIndex(
    (_, i) => sum(durations.slice(0, i + 1)) >= 10,
  );
  const rhythm = new Set(durations.map((x) => Math.round(x))).size;
  const parts = {
    hook: limit(
      15,
      15 -
        5 * bad("slow") -
        (!first || stock.test(first.text) || bureaucratic.test(first.text)
          ? 9
          : 0) -
        (first?.opens || first?.role === "hook" ? 0 : 5),
    ),
    curiosity: limit(
      15,
      15 -
        6 * unresolved.length -
        2 * stale -
        (pivot < 2 ? 4 : 0) -
        (longest > 20 ? 3 : 0) -
        (ten < 0 ? 4 : 0),
    ),
    natural: limit(
      15,
      15 -
        bad("dry") * 3 -
        bad("repeat") * 2 -
        bad("duplicate") * 5 -
        (rhythm < 3 ? 4 : 0),
    ),
    cohesion: limit(
      15,
      15 - 2 * bad("gap") - 3 * bad("duplicate") - (n < 5 ? 6 : 0),
    ),
    clarity: limit(10, 10 - bad("dense") * 2 - (n < 2 ? 5 : 0)),
    accuracy: !n || a.conflict ? 0 : a.curated ? 9 : a.attributed ? 7 : 5,
    visuals: limit(
      10,
      9 - lines.filter((l) => !l.focus || !l.evidence.length).length * 3,
    ),
    pacing: limit(
      5,
      5 - Math.floor(Math.abs(seconds - a.seconds) / 8) - (rhythm < 3 ? 2 : 0),
    ),
    ending:
      !last || bad("flat") || unresolved.length || last.role !== "ending"
        ? 0
        : 5,
  };
  return {
    parts,
    total: sum(Object.values(parts)),
    seconds,
    faults,
    unresolved,
    engagement: {
      opening: first?.text,
      afterTen: lines[ten]?.text,
      risks,
      pivot,
      ending: last?.text,
      newInformation: n - stale,
    },
  };
}
function polish(text) {
  return upper(
    text
      .replace(bureaucratic, "")
      .replace(/tiến hành |thực hiện việc /giu, "")
      .replace(/trong quá trình /giu, "khi ")
      .replace(/một cách nhanh chóng/giu, "nhanh")
      .replace(/in order to |for the purpose of /giu, "to ")
      .replace(/due to the fact that /giu, "because ")
      .replace(/at this point in time/giu, "now"),
  );
}
function revise(lines, faults, a) {
  const en = a.language === "en";
  return lines.flatMap((l, i) => {
    const flags = faults.find((f) => f.i === i)?.flags;
    if (!flags) return [l];
    let text = flags.includes("dry") ? polish(l.text) : l.text;
    if (flags.includes("dense")) {
      const m =
        /;\s+|,\s+(?=(?:nhưng|còn |rồi |vì thế|trong khi đó|but |yet |so |then ))/iu.exec(
          text,
        );
      if (
        m &&
        count(text.slice(0, m.index)) > 4 &&
        count(text.slice(m.index)) > 4
      )
        return [
          {
            ...l,
            text: text.slice(0, m.index) + ".",
            answers: undefined,
            role: l.role === "ending" ? "detail" : l.role,
          },
          {
            ...l,
            role: l.role === "hook" ? "detail" : l.role,
            opens: undefined,
            text: upper(text.slice(m.index + m[0].length)),
            link: "continuation",
          },
        ];
    }
    if (
      flags.includes("repeat") &&
      relation(text) === "contrast" &&
      !/^(nhưng|but)/iu.test(text)
    )
      text = (en ? "But " : "Thế mà ") + lower(text);
    return [{ ...l, text }];
  });
}
export function edit(draft, a) {
  let lines = draft,
    score = review(lines, a),
    best = { lines, score };
  const attempts = [{ total: score.total, changed: [] }];
  for (let pass = 1; pass <= 3 && score.faults.length; pass++) {
    const next = revise(lines, score.faults, a).filter(
      (x, i, all) =>
        x.answers ||
        x.opens ||
        all.findIndex((l) => key(l.text) === key(x.text)) === i,
    );
    if (
      next.map((x) => x.text).join("\n") === lines.map((x) => x.text).join("\n")
    )
      break;
    const changed = score.faults
      .map((f) => f.i)
      .filter((i) => next[i]?.text !== lines[i].text);
    lines = next;
    score = review(lines, a);
    attempts.push({ total: score.total, changed });
    if (
      score.total > best.score.total ||
      (score.total === best.score.total &&
        score.faults.length < best.score.faults.length)
    )
      best = { lines, score };
  }
  return { ...best, attempts };
}
