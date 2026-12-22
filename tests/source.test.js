import test from "node:test";
import assert from "node:assert/strict";
import { readScript } from "../lib/import.js";
import { narration, voiceSource } from "../lib/knowledge/speech.js";
import { settings, plan } from "../lib/plan.js";
import { preflight } from "../lib/knowledge/qa.js";
import { sourceLanguage } from "../lib/knowledge/language.js";
import { align } from "../lib/knowledge/master.js";

test("TXT keeps NFD, CRLF and Vietnamese questions with mapped NFC speech", async () => {
  const source =
    "Vì sao lại có mưa?\r\n\r\nNước trong lọ cao 2,5 cm.".normalize("NFD");
  const script = await readScript(Buffer.from("\ufeff" + source), "txt");
  assert.equal(script, source);
  const opts = settings.parse({ preset: "knowledge", script }),
    board = plan(opts);
  assert.equal(opts.language, "vi");
  assert.equal(preflight(board, opts).coverage, 100);
  assert.deepEqual(
    board.shots.map((r) => r.spoken),
    ["Vì sao lại có mưa?", "Nước trong lọ cao 2 phẩy 5 xăng ti mét."],
  );
  for (const r of board.shots)
    assert.equal(script.slice(r.sourceStart, r.sourceEnd), r.text);
});
test("empty, binary, unsupported and corrupt files fail before planning", async () => {
  for (const [bytes, type] of [
    [Buffer.from([255]), "txt"],
    [Buffer.from("a\0"), "txt"],
    [Buffer.from("   \n"), "md"],
    [Buffer.from("a".repeat(30001)), "txt"],
    [Buffer.from("bad"), "docx"],
    [Buffer.from("hello"), "xlsx"],
    [Buffer.alloc(6100000), "txt"],
  ])
    await assert.rejects(readScript(bytes, type));
});
test("one narrator per script, user choice wins and mixed input is reported", () => {
  const script = "Why is the water moving? The wind is blowing across it.";
  const auto = settings.parse({ script, preset: "knowledge" });
  assert.equal(auto.narrator, "en-piper-bryce");
  assert.equal(
    settings.parse({ ...auto, language: "vi" }).narrator,
    "vi-piper-2",
  );
  const mixed = script + " Gió đang thổi qua trên mặt nước.";
  assert.ok(sourceLanguage(mixed).mixed);
  const b = plan({ script: mixed, preset: "knowledge" });
  assert.equal(new Set(b.shots.map((s) => s.voice)).size, 1);
  assert.ok(b.warning.some((s) => s.includes("cả tiếng Việt")));
});
test("explicit Markdown headings and fenced code are recorded as non-speech, plain first lines survive", () => {
  const text =
    "# Header\r\nWhy does rain fall?\r\n~~~js\r\nthrow 1;\r\n~~~\r\nWater **falls**.";
  assert.equal(voiceSource(text).notes.length, 4);
  const rows = narration(text, "en");
  assert.deepEqual(
    rows.map((r) => r.spoken),
    ["Why does rain fall?", "Water falls."],
  );
  for (const r of rows)
    assert.equal(text.slice(r.sourceStart, r.sourceEnd), r.text);
  assert.equal(
    align({
      script: text,
      language: "en",
      visualSource: "Vì sao có mưa?\nNước rơi.",
    }).source.length,
    2,
  );
  for (const bad of [
    "[00:02] Hello.",
    "00:02 --> 00:20",
    "[Camera] move",
    "~~~txt\nfoo",
  ])
    assert.throws(() => narration(bad));
});
