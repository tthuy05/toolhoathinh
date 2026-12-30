import {
  arrangeEvidence,
  isExplanation,
  openDetail,
  alternateQuestion,
} from "./structure.js";
import { localSource } from "./sources.js";
import {
  research,
  input,
  tokens,
  count,
  words,
  lower,
  upper,
  key,
  common,
  overlap,
  catalog,
} from "./evidence.js";
import { edit, review } from "./editor.js";
export { review, catalog, input };
const starts = (text, n = 3) => words(key(text)).slice(0, n).join(" ");
function centralQuestion(subject, en, style) {
  const short = subject.replace(
    /^(?:lịch sử |hành trình (?:của )?|history of |(?:the )?journey of )/iu,
    "",
  );
  if (en) {
    if (/^how to /iu.test(subject))
      return "How do you " + subject.slice(7) + "?";
    if (style === "timeline") return "How did " + short + " change over time?";
    if (style === "journey" || /journey of /i.test(subject))
      return "Where does " + short + " go?";
    if (style === "human") return "What happened in " + subject + "?";
    return (
      "How does " + subject.replace(/^(The|A|An) /, (v) => lower(v)) + " work?"
    );
  }
  if (style === "timeline" || /^lịch sử /iu.test(subject))
    return upper(short) + " đã thay đổi ra sao qua thời gian?";
  if (/^hành trình /iu.test(subject))
    return upper(short) + " đi qua những đâu?";
  if (
    /^(vẽ |làm |xây |tạo |nấu |trồng |dùng |viết |chọn |giữ )/iu.test(subject)
  )
    return "Muốn " + lower(subject) + ", ta bắt đầu từ đâu?";
  if (/^cách /iu.test(subject))
    return "Làm thế nào để " + subject.slice(5) + "?";
  if (style === "journey") return subject + " đi đâu?";
  if (style === "human")
    return (
      "Chuyện gì đã xảy ra với " +
      short.replace(/^câu chuyện (?:của |về )?/iu, "") +
      "?"
    );
  return (
    "Điều gì khiến " +
    subject.replace(/^(Các|Những|Một) /, (v) => lower(v)) +
    " đặc biệt?"
  );
}
function analyze(req, source, history) {
  const { facts, language, curated, sources, issues } = source;
  const en = language === "en";
  const subject = req.topic.replace(/[?.!]+$/, "");
  const text = facts.map((f) => f.text).join(" ");
  const freq = (k) =>
    facts.filter((f) => f.kind === k).length / Math.max(1, facts.length);
  const audience =
    req.audience !== "auto"
      ? req.audience
      : /trẻ em|thiếu nhi|cho bé|children|kids/i.test(subject)
        ? "kids"
        : /chuyên sâu|người lớn|advanced|adults/i.test(subject)
          ? "adult"
          : "family";
  const complexity =
    count(text) / Math.max(1, facts.length) > 19 || /\d.*\d/.test(text)
      ? "high"
      : freq("cause") + freq("process") > 0.2
        ? "medium"
        : "low";
  const affinity = {
    discovery: 1 + 3 * freq("discovery") + freq("cause"),
    timeline:
      (text.match(/\b(?:1\d{3}|20\d\d)\b/g) || []).length +
      (/lịch sử|ra đời|phát minh|history|invent|giai đoạn|century/i.test(
        subject,
      )
        ? 3
        : 0),
    contrast:
      6 * freq("contrast") +
      (/khác|so với|vẫn|thay vì|vs\b|difference|versus|but /iu.test(subject)
        ? 2
        : 0),
    practical:
      freq("effect") * 4 +
      (/cách |làm sao|giúp |phơi |how to|use |tips|solve/iu.test(subject)
        ? 2
        : 0),
    journey:
      freq("process") * 5 +
      (/đi đâu|đường đi|hành trình|where|journey|từ .*đến/iu.test(subject)
        ? 2
        : 0),
    human:
      (
        text.match(
          /(?:\bI | tôi | chúng tôi | cô ấy | anh ấy | she | he )/gu,
        ) || []
      ).length + (/câu chuyện|ai đã|who |story of/iu.test(subject) ? 3 : 0),
  };
  const order = Object.keys(affinity).sort((a, b) => affinity[b] - affinity[a]);
  const style =
    req.style !== "auto"
      ? req.style
      : history.at(-1)?.style === order[0] && affinity[order[1]] > 0.8
        ? order[1]
        : order[0];
  const q =
    source.question ||
    (/^how to /i.test(subject)
      ? ""
      : /[?]$/.test(req.topic) ||
          /^(ai |tại sao|vì sao|từ đâu|điều gì|khi nào|làm sao|bằng cách nào|why |what |how |where |who |when )/iu.test(
            req.topic,
          )
        ? upper(subject) + "?"
        : "");
  const interesting =
    facts.find((f) => f.kind === "contrast") ||
    facts.find((f) => f.kind === "discovery") ||
    facts[0];
  const central = q || centralQuestion(subject, en, style);
  return {
    language,
    style,
    secondary: order.find((k) => k !== style && affinity[k] > 1),
    audience,
    complexity,
    seconds: req.seconds,
    central: alternateQuestion(central, history),
    interesting: interesting?.text,
    goal: req.goal || (en ? "Understand " : "Hiểu được ") + subject,
    curated,
    attributed: !!sources.length,
    conflict: issues.includes("conflict"),
  };
}
const openings = {
  discovery: ["question", "paradox", "finding", "scene"],
  timeline: ["scene", "event", "question", "contrast"],
  practical: ["familiar", "condition", "scene", "question"],
  contrast: ["paradox", "contrast", "question", "finding"],
  journey: ["scene", "condition", "question", "familiar"],
  human: ["event", "familiar", "contrast", "question"],
};
function outline(facts, a, history) {
  if (!facts.length) return [];
  const last = facts.length - 1,
    early = facts.slice(0, Math.min(5, last));
  const first = facts[0];
  const opposed = early.find((f) => f.kind === "contrast");
  const choose = {
    question: first,
    scene: first,
    familiar: first,
    event: first,
    condition: early.find((f) => /^(if |when |nếu |khi )/iu.test(f.text)),
    contrast: opposed,
    paradox: opposed && first,
    finding: early.find((f) => f.kind === "discovery" || f.kind === "effect"),
  };
  const allowed = [
    ...new Set([...openings[a.style], ...Object.keys(choose)]),
  ].filter(
    (k) =>
      choose[k] &&
      (k !== "contrast" ||
        !/^(nhưng|thế mà|but |yet |instead )/iu.test(choose[k].text)),
  );
  const cost = (k) =>
    history
      .slice(-8)
      .reduce(
        (n, h) =>
          n +
          (h.form === k ? 3 : 0) +
          (h.hook === starts(k === "question" ? a.central : choose[k].text)
            ? 5
            : 0),
        0,
      );
  const form =
    !a.curated && count(first.text) > 15 && count(a.central) <= 15
      ? "question"
      : allowed.sort((a, b) => cost(a) - cost(b))[0];
  const lead = choose[form],
    intro = form === "paradox" ? [lead, opposed] : [lead];
  const rank = (f) =>
    ({
      detail: 0,
      context: 1,
      process: 3,
      contrast: 4,
      cause: 5,
      discovery: 5,
      effect: 3,
      result: 6,
      takeaway: 6,
    })[f.kind] ?? 2;
  const tail = facts[last];
  const middle = facts.filter((f) => !intro.includes(f) && f !== tail);
  // Preserve chronology within an explanation. Prune secondary details first.
  const budget = (a.seconds - 2) * (a.language === "vi" ? 3.93 : 2.48);
  const required = middle.filter((f) => rank(f) > 0);
  const weight = (f) => count(f.text) + 1;
  let size = facts.reduce((s, f) => s + weight(f), count(a.central));
  const drop = new Set();
  for (const f of [...middle].sort((x, y) => rank(x) - rank(y))) {
    if (size < budget || rank(f) >= 4) break;
    if (f.kind === "process" && required.length < 12) continue;
    drop.add(f);
    size -= weight(f);
  }
  const body = middle.filter((f) => !drop.has(f));
  const marker = {
    timeline: ["result", "effect"],
    contrast: ["discovery", "cause"],
    practical: ["effect", "result"],
    journey: ["discovery", "result"],
    human: ["result", "effect"],
    discovery: ["cause", "discovery"],
  }[a.style];
  const qTerms = tokens(a.central);
  const ranked = body
    .map((f, i) => ({
      f,
      score:
        (marker.includes(f.kind) ? 3 : 0) +
        rank(f) / 4 +
        overlap(qTerms, f.terms) * 2 +
        (i >= body.length * 0.2 ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score);
  const pivot = ranked.find(({ f }) => isExplanation(f, a))?.f;
  const plan = [];
  function add(f, role, opts = {}) {
    const prev = plan.at(-1);
    const link = !prev
      ? "open"
      : prev.opens
        ? "clue"
        : f.kind !== "detail"
          ? f.kind
          : common(prev.fact.terms, f.terms)
            ? "continuation"
            : "cut";
    plan.push({ fact: f, role, link, ...opts });
  }
  const question = () =>
    add(lead, plan.length ? "question" : "hook", { opens: "main", form });
  if (form === "question") question();
  for (const f of intro) add(f, plan.length ? "setup" : "hook", { form });
  if (form !== "question") question();
  for (const [i, f] of body.entries()) {
    const role =
      f === pivot
        ? "reveal"
        : f.kind === "process" && a.style === "journey"
          ? "step"
          : f.kind === "contrast"
            ? "turn"
            : f.kind === "effect"
              ? "consequence"
              : f.kind === "discovery"
                ? "discovery"
                : f.kind === "cause"
                  ? "explain"
                  : i % 4 === 2
                    ? "detail"
                    : "clue";
    add(f, role, f === pivot ? { answers: "main" } : {});
  }
  if (!intro.includes(tail)) add(tail, "ending");
  openDetail(plan, a);
  return plan;
}
function draft(plan, a, history) {
  const en = a.language === "en";
  const used = new Set(history.slice(-3).flatMap((h) => h.transitions || []));
  function once(options) {
    const value = options.find((x) => !used.has(x));
    if (value) used.add(value);
    return value || "";
  }
  return plan.map(
    ({ fact: f, role, link, form, opens, answers, wording }, i) => {
      let text = upper(f.text) + ".",
        transition = "";
      const prev = plan[i - 1]?.fact;
      if (wording) text = wording;
      else if (opens) text = a.central;
      else if (
        !a.curated &&
        a.style === "timeline" &&
        /^Năm \d{3,4}, /u.test(text) &&
        i > 1
      ) {
        text = text.replace(
          /^Năm (\d{3,4}), (tại |ở )?([^,]{2,36}), (.+)$/u,
          (_, year, at, place, rest) =>
            i % 2 && at
              ? upper(at) + place + ", năm " + year + ", " + rest
              : "Năm " + year + ", " + (at || "") + place + ", " + rest,
        );
      } else if (f.subject) {
        const canLower =
          /^(một |các |những |từng |từ |trên |ngay |để |mặt |khi |trong |giọt |tia |chỉ |sau |phần |bên |nước |dòng |chiếc |mỗi |ở |với |lớp |đầu |phía |cả |ngoài |rễ |hai |cùng |lá |hạt |cá |tấm |the |a |an |this |that |one |each |in |water |on |as |at |if |with |from |to |some |most |light )/iu.test(
            text,
          );
        if (
          canLower &&
          role !== "hook" &&
          f.kind === "contrast" &&
          !/nhưng|lại |thế mà|but |yet |instead /iu.test(text)
        )
          transition = once(en ? ["But ", "Yet "] : ["Nhưng ", "Còn "]);
        else if (canLower && role === "reveal" && count(text) < 19)
          transition = once(en ? ["In fact, "] : ["Thật ra, "]);
        else if (canLower && role === "ending" && f.kind === "result")
          transition = once(en ? ["So "] : ["Vậy là ", "Thế là "]);
        else if (
          canLower &&
          role === "step" &&
          prev?.kind === "process" &&
          count(text) < 15
        )
          transition = once(en ? ["Now ", "Then "] : ["Lúc này, ", "Rồi "]);
        if (transition) text = transition + lower(text);
      }
      return {
        text,
        role,
        link,
        form,
        transition,
        opens,
        answers,
        focus: f.subject || [...f.terms].slice(0, 4).join(" "),
        evidence: [f.id],
        purpose: opens ? a.central : f.kind,
        priority: ["cause", "result", "discovery", "takeaway"].includes(f.kind)
          ? "main"
          : "support",
      };
    },
  );
}
export const reasons = {
  missing: "Chưa có tài liệu cho chủ đề. Thêm ghi chép cùng ngôn ngữ.",
  unrelated: "Tư liệu chưa khớp chủ đề.",
  language: "Tư liệu khác ngôn ngữ lời đọc.",
  conflict: "Có dữ kiện mâu thuẫn.",
  expert: "Chủ đề nhạy cảm cần thẩm định chuyên môn.",
  short: "Thiếu dữ kiện để kể đủ thời lượng.",
  long: "Quá nhiều dữ kiện thiết yếu cho thời lượng đã chọn.",
  quality: "Điểm biên tập dưới 85.",
  open: "Chưa có lời giải cho câu hỏi.",
  overlap: "Nội dung trùng phần lớn với tập trước.",
  fragmented: "Nhiều ý thiếu liên kết.",
};
export function composeStory(request, history = []) {
  const req = localSource(input.parse(request));
  const source = research(req),
    analysis = analyze(req, source, history);
  const plan = outline(
    arrangeEvidence(source.facts, analysis),
    analysis,
    history,
  );
  const recent = history.slice(-8);
  const repeated = new Set(recent.flatMap((h) => h.comparisons || []));
  const repetition = {
    ending:
      !!plan.length &&
      recent.some((h) => h.ending === starts(plan.at(-1).fact.text)),
    comparisons: plan
      .filter((p) => repeated.has(key(p.fact.text)))
      .map((p) => p.fact.id),
  };
  // Never remove a premise or an answer to vary the delivery. Only omit optional analogies.
  for (let i = plan.length - 2; i > 0; i--) {
    const step = plan[i];
    if (
      !step.opens &&
      !step.answers &&
      step.role !== "setup" &&
      repetition.comparisons.includes(step.fact.id) &&
      step.fact.kind === "detail" &&
      !/^(nó|chúng|điều này|this|they|it) /iu.test(plan[i + 1].fact.text)
    )
      plan.splice(i, 1);
  }
  const raw = draft(plan, analysis, history);
  if (repetition.ending) {
    const last = raw.at(-1);
    // Move a trailing location or time to the front, keeping the claim's meaning.
    last.text = last.text
      .replace(
        /^(Trong|Ở|Khi|Sau|Trước|At|In|After|Before) ([^,]+), ([\p{Ll}].+)\.$/u,
        (_, prep, place, clause) =>
          upper(clause) + " " + lower(prep) + " " + place + ".",
      )
      .replace(
        /^((?:Khu|Con|Chiếc|Cả|Một|Các|Những) [^,]{1,28}?) ([^,]+) trở lại\.$/u,
        "$1 lại $2.",
      );
  }
  const { lines, score, attempts } = edit(raw, analysis);
  const issues = [...source.issues];
  if (score.seconds < Math.max(73, req.seconds * 0.74)) issues.push("short");
  if (score.seconds > req.seconds * 1.23) issues.push("long");
  if (score.total < 85) issues.push("quality");
  if (score.unresolved.length) issues.push("open");
  if (
    lines.length > 400 ||
    lines.some((l) => l.text.length > 400) ||
    lines.map((l) => l.text).join("\n").length > 30000
  )
    issues.push("long");
  if (
    score.faults.filter((x) => x.flags.includes("gap")).length >
    lines.length * 0.3
  )
    issues.push("fragmented");
  const signature = {
    form: plan[0]?.form,
    style: analysis.style,
    hook: starts(lines[0]?.text || ""),
    question: starts(analysis.central),
    ending: starts(lines.at(-1)?.text || ""),
    transitions: lines.map((l) => l.transition).filter(Boolean),
    comparisons: lines
      .filter((l) => /giống như|tựa như|\blike a\b/iu.test(l.text))
      .map((l) => key(l.text)),
    claims: source.facts.map((f) => key(f.text)),
  };
  if (
    signature.claims.length > 3 &&
    history.some(
      (h) =>
        h.claims?.length &&
        overlap(new Set(signature.claims), new Set(h.claims)) > 0.7,
    )
  )
    issues.push("overlap");
  const outlineData = plan.map(({ fact, role, link, opens, answers }) => ({
    id: fact.id,
    role,
    link,
    opens,
    answers,
  }));
  return {
    analysis,
    outline: outlineData,
    lines,
    score,
    attempts,
    ready: !issues.length,
    issues,
    messages: issues.map((k) => reasons[k]),
    signature,
    repetition,
    sources: source.sources,
    excluded: source.excluded,
    script: lines.map((l) => l.text).join("\n"),
  };
}
