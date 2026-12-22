import { voiceSource } from "./speech.js";
// Shared by the browser and planner. Scores determine one locale per narration.
const english = new Set(
  "a an the and or if for of on in into with its their to from is are it they we can has have there here no when why what how where this that as then look at will does do you your it not through these after before hello water air light small up down moves turns rises".split(
    " ",
  ),
);
const vietnamese = new Set(
  "toi ban mot chao khong nuoc hay chiec qua la gi khi nay an ong va cho di tren trong duoc den tu thay".split(
    " ",
  ),
);
export function sourceLanguage(input) {
  let text = input;
  try {
    text = voiceSource(input).text;
  } catch {
    /* Partial input while editing a fenced block. */
  }
  const words =
    text
      .normalize()
      .toLowerCase()
      .match(/\p{L}+/gu) || [];
  let vi = 0,
    en = 0;
  for (const word of words) {
    if (/[ăâđêôơưàáãảạèéẻẹẽìíĩỉịòóõỏọùúũủụỳýỷỹỵ\u1ea0-\u1ef9]/u.test(word))
      vi += 2;
    else if (english.has(word))
      en += ["an", "to", "do", "in", "a", "on"].includes(word) ? 0.25 : 1;
    else if (vietnamese.has(word)) vi += 0.45;
  }
  const mixed = vi >= 3 && en >= 3;
  const detected =
    en > vi ||
    (en === 0 &&
      vi === 0 &&
      words.length >= 3 &&
      words.every((w) => /^[a-z]+$/.test(w)))
      ? "en"
      : "vi";
  return { detected, mixed };
}
export const languageOf = (input, requested) =>
  requested === "vi" || requested === "en"
    ? requested
    : sourceLanguage(input).detected;
