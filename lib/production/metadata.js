import { z } from "zod";
const source = z
  .string()
  .trim()
  .max(700)
  .refine((s) => {
    try {
      const u = new URL(s);
      return (
        /^https?:\/\//i.test(s) &&
        !/[\s<>]/u.test(s) &&
        !u.username &&
        !u.password &&
        !/[?&](?:token|access_token|key|api_key|signature)=/i.test(s)
      );
    } catch {
      return false;
    }
  });
export const inputs = {
  description: z.string().trim().min(1).max(2000).optional(),
  credits: z.string().trim().max(1000).default(""),
  sources: z.array(source).max(10).optional(),
};
// Quoted opening sentences keep the locale and qualifications of the supplied narration.
function opening(text, lang) {
  const matches = [
    ...new Intl.Segmenter(lang, { granularity: "sentence" }).segment(text),
  ];
  let excerpt = "";
  for (const { segment } of matches.slice(0, 2)) {
    if (excerpt && excerpt.length + segment.length > 250) break;
    excerpt += segment;
  }
  return excerpt.trim();
}
const words = {
  vi: [
    "lực đẩy",
    "lông vũ",
    "vịt",
    "mặt nước",
    "ròng rọc",
    "bánh xe",
    "sợi dây",
    "mặt trời",
    "mặt trăng",
    "cầu vồng",
    "ánh sáng",
    "đàn kiến",
    "mạch gỗ",
    "cá",
    "rễ cây",
    "nước ngầm",
    "dầu",
    "tắc kè",
    "hạt gạo",
    "rừng",
    "giọt nước",
    "mưa",
    "gió",
  ],
  en: [
    "buoyancy",
    "feathers",
    "duck",
    "water",
    "pulley",
    "wheel",
    "rope",
    "moon",
    "eclipse",
    "sun",
    "rainbow",
    "light",
    "ants",
    "fish",
    "roots",
    "groundwater",
    "oil",
    "gecko",
    "rice",
    "forest",
    "rain",
    "wind",
  ],
};
const tag = (s) =>
  "#" +
  s
    .split(" ")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("");
export function metadata({ title, lang, timeline, o }, fields) {
  const text = timeline
    .map((s) => s.text)
    .join(" ")
    .replace(/\s+/gu, " ");
  const corpus = (" " + text + " ")
    .toLocaleLowerCase(lang)
    .replace(/[^\p{L}\p{M}]+/gu, " ");
  const keywords = words[lang]
    .filter(
      (w) =>
        corpus.includes(" " + w + " ") ||
        (lang === "en" && corpus.includes(" " + w + "s ")),
    )
    .slice(0, 5);
  const found = [...o.script.matchAll(/https?:\/\/[^\s<>]+/gi)]
    .map((m) => m[0].replace(/[.,;!]+$/, ""))
    .filter((link) => source.safeParse(link).success);
  return {
    locale: lang,
    title,
    description: fields.description || opening(text, lang),
    keywords,
    hashtags: [
      lang === "vi" ? "#HoạtHình2D" : "#2DAnimation",
      ...keywords.slice(0, 2).map(tag),
    ],
    sources: [...new Set(fields.sources ?? found)].slice(0, 10),
    credits: fields.credits || "",
  };
}
export const caption = (m) =>
  [m.description, m.sources.join("\n"), m.credits, m.hashtags.join(" ")]
    .filter(Boolean)
    .join("\n\n");
