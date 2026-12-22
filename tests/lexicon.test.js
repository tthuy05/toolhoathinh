import test from "node:test";
import assert from "node:assert/strict";
import { readDictionary } from "../web/lexicon.js";
import { normalize } from "../lib/knowledge/speech.js";
test("locale dictionary reads longer matches first and rejects duplicate keys after normalization", () => {
  const d = readDictionary("AI = ây ai\nAI Lab = ây ai láp\n\nTP. = thành phố");
  assert.equal(
    normalize("AI Lab. AI TP. HCM", "vi", d),
    "ây ai láp. ây ai thành phố HCM",
  );
  assert.equal(readDictionary("  "), undefined);
  for (const s of [
    "thuật = cách đọc\n" + "thuật".normalize("NFD") + " = từ",
    "__proto__ = x",
    "x = <break/>",
    "x = y = z",
    "A",
    "B = ",
    " = text",
    Array.from({ length: 101 }, (_, i) => i + " = foo").join("\n"),
  ])
    assert.throws(() => readDictionary(s));
});
