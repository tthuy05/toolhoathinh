import test from "node:test";
import assert from "node:assert/strict";
import { buildBatch } from "../lib/production/batch.js";
import { catalog } from "../lib/story/engine.js";
const rows = [0, 1, 2, 0].map((i, n) => ({
  series: "new",
  id: String(n),
  titleVi: catalog[i].topic,
}));
rows.push({ series: "new", id: "4", titleVi: "Một hòn đảo chưa có tài liệu" });
test("opt-in batch gates sparse and duplicate titles before queuing, reuses both aspect plans", () => {
  const { entries, batch } = buildBatch({
    rows,
    preset: { autoStory: true, storySeconds: 95, aspects: ["wide", "tall"] },
  });
  assert.equal(entries.length, 6, JSON.stringify(batch.episodes.at(-1)));
  assert.ok(entries.every((j) => j.board.story.score.total >= 85));
  assert.equal(entries[0].o.script, entries[1].o.script);
  assert.notEqual(
    entries[0].board.story.signature.form,
    entries[2].board.story.signature.form,
  );
  assert.equal(batch.episodes.at(-1).variants[0].status, "invalid");
  assert.match(batch.episodes[3].variants[0].error, /trùng/);
  assert.equal(buildBatch({ rows }).entries.length, 0);
});
test("mixed-language material cannot borrow the wrong track", () => {
  const { entries, batch } = buildBatch({
    rows: [{ ...rows[0], titleEn: catalog[3].topic }],
    preset: { autoStory: true, languages: "both" },
  });
  assert.equal(entries.length, 0);
  assert.ok(batch.episodes[0].variants.every((v) => v.status === "invalid"));
});
