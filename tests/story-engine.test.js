import test from "node:test";
import assert from "node:assert/strict";
import { composeStory, review, catalog } from "../lib/story/engine.js";
const topic = "Vì sao cầu vồng có nhiều màu?";
test("outline links the question to a sourced reveal before storyboarding", () => {
  const story = composeStory({ topic });
  assert.ok(story.ready, JSON.stringify([story.issues, story.score]));
  assert.equal(story.analysis.language, "vi");
  assert.equal(Object.keys(story.score.parts).length, 9);
  assert.ok(story.score.total >= 85);
  assert.ok(story.lines.some((l) => l.answers && l.role !== "hook"));
  assert.ok(story.sources.some((s) => s.includes("weather.gov")));
  assert.ok(!story.script.includes("http"));
  assert.ok(story.lines.every((l) => l.evidence.length));
  assert.ok(story.outline.length > 4);
  assert.deepEqual(composeStory({ topic }), story);
});
test("unsupported, unrelated or risky requests cannot pass by score or fake links", () => {
  for (const req of [
    { topic: "Zerafin chưa có tài liệu" },
    { topic: "Chữa bệnh bằng cầu vồng", notes: "https://example.gov" },
    { topic: "Sửa xe", notes: "Cầu vồng có nhiều màu." },
    { topic, notes: "Cầu vồng có 4 màu. Cầu vồng có 8 màu." },
  ]) {
    const s = composeStory(req);
    assert.equal(s.ready, false);
    assert.ok(s.issues.length);
  }
});
test("reject misleading claims even in a long submission and edit only weak passages", () => {
  const notes = catalog[0].facts
    .map((r) => r.slice(1).join(" ") + ".")
    .join("\n");
  const bad = composeStory({
    topic,
    notes: notes + "\nCầu vồng có 4 màu. Cầu vồng có 8 màu.",
  });
  assert.ok(bad.issues.includes("conflict"));
  const s = composeStory({
    topic,
    notes:
      "Xin chào các bạn!\n" +
      notes.replace("Từng giọt nước", "Có thể thấy rằng từng giọt nước") +
      "\n" +
      notes,
  });
  assert.doesNotMatch(s.script, /Xin chào|Có thể thấy rằng/iu);
  assert.ok(s.attempts.length > 1 && s.attempts.length <= 4);
  assert.equal(s.score.total, Math.max(...s.attempts.map((a) => a.total)));
  assert.equal(new Set(s.lines.map((x) => x.text)).size, s.lines.length);
  assert.ok(s.script.includes("tia sáng đổi hướng"));
});
test("question with missing answer and a repetitive ending lose points", () => {
  const s = composeStory({ topic });
  const broken = review([s.lines[0], s.lines[0], s.lines[0]], s.analysis);
  assert.ok(broken.total < s.score.total && broken.total < 85);
  assert.ok(broken.unresolved.length);
});
test("batch memory changes form and detects recycled source material", () => {
  const a = composeStory({ topic });
  const b = composeStory({ topic }, [a.signature]);
  assert.notEqual(a.lines[0].text, b.lines[0].text);
  assert.ok(b.issues.includes("overlap"));
  assert.throws(() => composeStory({ topic, seconds: 45 }));
});
test("recycled comparisons and identical wrap-ups are diagnosed for separate subjects", () => {
  const notes =
    "Gió làm lá rung trong khu vườn. Chiếc lá giống như một chiếc quạt xếp nhỏ. Khi gió ngừng, chiếc lá cũng dừng. Khu vườn yên tĩnh trở lại.";
  const a = composeStory({ topic: "Gió trong vườn", notes });
  const b = composeStory(
    {
      topic: "Lá trong vườn",
      notes: notes
        .replace(
          "Gió làm lá rung trong khu vườn.",
          "Một chiếc lá xanh trên ngọn cây.",
        )
        .replace(
          "Khi gió ngừng, chiếc lá cũng dừng.",
          "Lá đón ánh sáng từ mặt trời.",
        ),
    },
    [a.signature],
  );
  assert.ok(b.repetition.comparisons.length);
  assert.ok(b.repetition.ending);
  assert.notEqual(b.lines.at(-1).text, a.lines.at(-1).text);
});
