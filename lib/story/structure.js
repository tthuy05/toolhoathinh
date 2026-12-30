import { tokens, common, count, upper, lower, key } from "./evidence.js";

function date(f) {
  const m = /^(?:vào |in |by |năm |đến năm |in the year )*(\d{3,4})\b/iu.exec(
    f.text,
  );
  return m ? Number(m[1]) : null;
}
function carry(f) {
  return /^(?:nó |chúng |họ |điều này |vì thế|nhưng |còn |it |they |this |but |so |then |as a result)/iu.test(
    f.text,
  );
}
export function arrangeEvidence(facts, a) {
  if (a.curated || facts.length < 3) return facts;
  // Move paragraphs as units. A pronoun, result or elaboration stays with its antecedent.
  const groups = [];
  for (const f of facts) {
    const prev = groups.at(-1);
    if (
      prev &&
      date(f) == null &&
      (carry(f) ||
        f.kind === "effect" ||
        (f.kind === "detail" && common(prev.at(-1).terms, f.terms)))
    )
      prev.push(f);
    else groups.push([f]);
  }
  if (a.style === "timeline" && groups.every((g) => date(g[0]) !== null))
    return groups.sort((a, b) => date(a[0]) - date(b[0])).flat();
  if (a.style === "journey" || a.style === "human" || a.style === "timeline")
    return facts;
  // Only reorder a loose list of independent claims. Keep a chain with time markers in source order.
  if (
    groups.length < 4 ||
    facts.some((f) => date(f) != null || f.kind === "process")
  )
    return facts;
  const chain = [groups.shift()],
    tail = groups.pop(),
    goal = tokens(a.goal);
  while (groups.length) {
    const prev = chain.at(-1).at(-1);
    const score = (g, i) =>
      common(prev.terms, g[0].terms) * 2 +
      Math.min(2, common(goal, g[0].terms)) -
      i * 0.7;
    let best = 0;
    for (let j = 1; j < Math.min(5, groups.length); j++)
      if (score(groups[j], j) > score(groups[best], best)) best = j;
    chain.push(...groups.splice(best, 1));
  }
  return [...chain, tail].flat();
}
export function isExplanation(f, a) {
  if (a.curated) return true;
  if (!/^(vì sao|tại sao|why )/iu.test(a.central)) return true;
  return (
    ["discovery", "effect", "cause"].includes(f.kind) ||
    /để |do đó|là do|xuất phát từ|làm cho|vì |bởi |dẫn tới|cho phép|nhờ |causes? |makes? |means |which |so |explains? |results? |leads? |helps? |comes? from /iu.test(
      f.text,
    )
  );
}
export function openDetail(plan, a) {
  if (a.curated || plan.length < 13) return;
  const en = a.language === "en";
  for (let i = Math.floor(plan.length * 0.46); i < plan.length - 2; i++) {
    const line = plan[i],
      f = line.fact;
    if (line.opens || line.answers || !f.subject || !isExplanation(f, a))
      continue;
    const pair = f.text.split(en ? / because /iu : / vì /iu);
    if (
      pair.length !== 2 ||
      count(pair[0]) > 12 ||
      count(pair[0]) < 3 ||
      count(pair[1]) < 4 ||
      pair[0].includes(",") ||
      /^(nhưng|vì|khi|nếu|although|if |when )/iu.test(pair[0])
    )
      continue;
    let question;
    if (en) {
      const m = /^(.+?) (is|are|can|will|was|were) (.*)$/iu.exec(pair[0]);
      if (!m) continue;
      question =
        "Why " +
        lower(m[2]) +
        " " +
        m[1].replace(/^(The|A|An) /, (s) => lower(s)) +
        " " +
        m[3] +
        "?";
    } else
      question =
        "Vì sao " +
        pair[0].replace(/^(Một|Cái|Những|Các|Chiếc|Dòng|Lớp|Từng|Mỗi) /, (s) =>
          lower(s),
        ) +
        "?";
    const answer = (en ? "Because " : "Vì ") + pair[1];
    const id = "detail-" + f.id;
    plan.splice(
      i,
      1,
      {
        fact: f,
        link: line.link,
        role: "question",
        opens: id,
        wording: question,
      },
      {
        ...line,
        role: "explain",
        answers: id,
        link: "answer",
        wording: answer + ".",
      },
    );
    break;
  }
}
export function alternateQuestion(q, history) {
  if (
    !history.some((h) => h.question === key(q).split(" ").slice(0, 3).join(" "))
  )
    return q;
  if (/^vì sao /iu.test(q)) return q.replace(/^vì sao /iu, "Tại sao ");
  if (/^tại sao /iu.test(q)) return q.replace(/^tại sao /iu, "Vì sao ");
  return q;
}
