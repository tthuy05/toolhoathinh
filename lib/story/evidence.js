import { z } from "zod";
import { readFileSync } from "node:fs";
import { languageOf } from "../knowledge/language.js";
export const catalog = JSON.parse(
  readFileSync(new URL("./library.json", import.meta.url), "utf8"),
);
export const input = z.object({
  topic: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .regex(/^[^\r\n]+$/),
  language: z.enum(["auto", "vi", "en"]).default("auto"),
  local: z.boolean().optional(),
  notes: z.string().max(30000).default(""),
  source: z.string().trim().max(300).default(""),
  seconds: z.number().int().min(90).max(300).default(96),
  audience: z.enum(["auto", "family", "kids", "adult"]).default("auto"),
  style: z
    .enum([
      "auto",
      "discovery",
      "timeline",
      "practical",
      "contrast",
      "journey",
      "human",
    ])
    .default("auto"),
  goal: z.string().trim().max(200).default(""),
});
export const lower = (s) => s.slice(0, 1).toLowerCase() + s.slice(1);
export const upper = (s) => s.slice(0, 1).toUpperCase() + s.slice(1);
export const words = (s) => s.trim().split(/\s+/u).filter(Boolean);
const ignore = new Set(
  words(
    "gì như thế nào vì sao tại sao một có đâu làm từ đó này thì và tại khi của với vẫn đi có thể người cái những trong được trên là mà ra lại đến hơn rất các không hay dưới cho it in the a an of about our are is to with on and at do does how why what that for as its by this into from or be can we you they when where",
  ),
);
export const key = (s) =>
  s
    .normalize()
    .toLowerCase()
    .match(/[\p{L}\d]+/gu)
    ?.join(" ") || "";
export const tokens = (s) =>
  new Set(words(key(s)).filter((w) => !ignore.has(w)));
export const common = (a, b) => [...a].filter((t) => b.has(t)).length;
export const overlap = (a, b) =>
  common(a, b) / Math.max(1, Math.min(a.size, b.size));
export const count = (s) => words(s).length;
export const relations = {
  contrast:
    /\b(but|yet|instead|whereas|unlike|although|despite)\b|nhưng|trái lại|thế mà|tuy |ngược lại|trong khi|khác với|vậy mà/iu,
  cause:
    /vì |do |nhờ |bởi |khiến |giúp |nguyên nhân|because|due to|allows? |enables? /iu,
  effect:
    /vì thế|nên |thế là|dẫn đến|kết quả|như vậy|as a result|therefore|which means|so that/iu,
  process:
    /khi |lúc |rồi |sau |trước |tiếp |bắt đầu|chuyển |đầu tiên|during|when |then |next |after |before |moves? |starts? /iu,
  discovery: /thực ra|hóa ra|chính là|hoá ra|actually|in fact|turns out/iu,
  scene: /bạn |nhìn |thấy |look |see |you |watch /iu,
};
export const relation = (t) =>
  Object.keys(relations).find((k) => relations[k].test(t)) || "detail";
const sensitive =
  /thuốc|bệnh|điều trị|chữa |triệu chứng|chẩn đoán|sức khoẻ|sức khỏe|liều |y tế|vắc xin|pháp luật|pháp lý|quy định|luật |đầu tư|cổ phiếu|tài chính|tiền ảo|vay |bảo hiểm|tín dụng|sơ cứu|an toàn|nguy hiểm|điện giật|\b(medical|medication|dose|cure|cancer|health|disease|treatments?|legal|law|tax|financial|investment|stocks?|crypto|loans?|safety|danger|hazard|emergency)\b/iu;
const doubtful =
  /nghe nói|đồn rằng|chưa xác minh|chưa kiểm chứng|đảm bảo 100|tin đồn|chắc chắn 100|rumou?r|unverified|guaranteed|supposedly|chưa rõ nguồn/iu;
const filler =
  /^(xin chào|chào mừng|hôm nay chúng ta|hãy cùng tìm hiểu|bạn sẽ không tin|sự thật sẽ khiến|điều bất ngờ vẫn|welcome|hello |today we|let.s find out|you won.t believe|stay tuned|subscribe|hãy đăng ký)/iu;
// Identify the topic of a clause without dropping qualifiers from the spoken claim.
const predicate =
  / (?=(?:đã|sẽ|đang|có thể|là|gồm|vẫn|được|không|thường|bắt đầu|trở thành|tạo|làm|giúp|chuyển|khiến|chứa|phát|tắt|đi|đến|rơi|mở|dùng|kéo|giữ|nằm|cần|is|are|was|were|will|may|can|has|have|does|moves?|makes?|begins?|turns?|becomes?|creates?|forms?) )/iu;
export function subjectOf(text) {
  const main = text.replace(
    /^(?:khi |ở |sau |vào |năm |in |when |after )[^,]{1,68}, /iu,
    "",
  );
  const match = predicate.exec(main + " ");
  if (!match || match.index > 64) return;
  const subject = main.slice(0, match.index);
  if (!subject.includes(",") && count(subject) <= 10) return subject;
}

function extract(notes, language) {
  const parts = notes
    .normalize()
    .split(
      /\r?\n+|(?<=[!?。])\s+|(?<!\b(?:Mr|Mrs|Dr|Ms|TS|GS|TP)\.)(?<=\.)\s+(?=[\p{Lu}\d“])/u,
    );
  const facts = [],
    excluded = [],
    seen = new Set(),
    claims = new Map();
  let conflict = false;
  for (const [index, line] of parts.entries()) {
    const text = line
      .trim()
      .replace(/^([-•*]\s+|\d+[.)]\s+)/u, "")
      .replace(/\s+/gu, " ");
    const id = key(text);
    if (!id) continue;
    if (
      filler.test(text) ||
      doubtful.test(text) ||
      /[?]|https?:|^#/.test(text) ||
      count(text) < 4 ||
      seen.has(id)
    ) {
      excluded.push(index);
      continue;
    }
    seen.add(id);
    // Only compare like-for-like statements. Keep dates and measurements in context.
    const skeleton = id
      .replace(/\d+/g, "#")
      .replace(/(^| )(?:không |not |never )/gu, "$1");
    if (claims.has(skeleton) && claims.get(skeleton) !== id) conflict = true;
    claims.set(skeleton, id);
    const next = relation(text);
    facts.push({
      id: index,
      kind: next,
      subject: subjectOf(text),
      text: text.replace(/[.!]+$/u, ""),
      terms: tokens(text),
    });
  }
  return {
    facts,
    excluded,
    conflict,
    wrongLanguage: !!facts.length && languageOf(notes) !== language,
  };
}
// Score full phrases and individual terms. A single generic word must not retrieve a neighbouring article.
function retrieve(topic, language) {
  const q = tokens(topic);
  const matches = catalog
    .filter((c) => c.language === language)
    .map((c) => {
      const title = tokens(c.topic),
        index = tokens(c.topic + " " + c.keywords);
      const hit = common(index, q);
      return {
        c,
        score:
          key(c.topic) === key(topic)
            ? 3
            : hit >= 2 &&
                hit / q.size >= 0.78 &&
                common(title, q) >= Math.min(title.size, 2)
              ? hit / q.size + common(title, q) / title.size
              : 0,
      };
    })
    .sort((a, b) => b.score - a.score);
  return matches[0]?.score && matches[0].score !== matches[1]?.score
    ? matches[0].c
    : null;
}
export function research(req) {
  const language = languageOf(req.topic + " " + req.notes, req.language);
  const risk = sensitive.test(req.topic + " " + req.notes);
  const card = req.notes.trim() || risk ? null : retrieve(req.topic, language);
  const sources = card?.sources || (req.source ? [req.source] : []);
  const issues = [];
  let facts = [],
    excluded = [];
  if (card) {
    facts = card.facts.map(([kind, subject, predicate], id) => {
      const text = subject + " " + predicate;
      return { id, kind, subject, predicate, text, terms: tokens(text) };
    });
  } else {
    const parsed = extract(req.notes, language);
    facts = parsed.facts;
    excluded = parsed.excluded;
    if (parsed.conflict) issues.push("conflict");
    if (parsed.wrongLanguage) issues.push("language");
    if (risk) issues.push("expert");
    const q = tokens(
      req.topic.replace(
        /^(lịch sử |hành trình (?:của )?|history of |the journey of )/iu,
        "",
      ),
    );
    if (!facts.length) issues.push("missing");
    else if (!q.size || common(q, tokens(req.notes)) / q.size < 0.45)
      issues.push("unrelated");
    // Keep the connected component anchored on the question, allowing adjacent references.
    const links = new Set(q),
      keep = new Set();
    for (let pass = 0; pass < 3; pass++)
      for (const f of facts)
        if (common(f.terms, links)) {
          keep.add(f.id);
          for (const t of f.terms) if (t.length > 1) links.add(t);
        }
    facts = facts.filter((f) => {
      if (keep.has(f.id)) return true;
      excluded.push(f.id);
      return false;
    });
  }
  return {
    facts,
    excluded,
    sources,
    language,
    issues,
    curated: !!card,
    question: card?.topic,
  };
}
