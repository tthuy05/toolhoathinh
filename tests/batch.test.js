import test from "node:test";
import assert from "node:assert/strict";
import { manifest, addFile, exportManifest } from "../web/manifest.js";
import { buildBatch } from "../lib/production/batch.js";
const csv =
  '\uFEFFSTT,Series,Tiêu đề tiếng Việt,Tiêu đề tiếng Anh\r\n1,1,"Một, hai","One, two"\r\n2,1,Nhà,Home';
test("UTF-8 title lists have no narration even with 150 rows", () => {
  const rows = manifest(csv, "csv");
  assert.equal(rows[0].titleVi, "Một, hai");
  assert.equal(rows[0].vi, "");
  assert.deepEqual(manifest(exportManifest(rows), "json"), rows);
  assert.throws(() =>
    manifest('[{"script_vi":{"script":"not text"}}]', "json"),
  );
  assert.throws(() => manifest(csv + "\n1,2,x,y", "csv"));
  const full = Array.from({ length: 150 }, (_, i) => ({
    id: String(i + 1).padStart(3, "0"),
    series: String(1 + Math.floor(i / 10)),
    vi: "Tên tập",
    en: "Title",
  }));
  const batch = buildBatch({ rows: manifest(JSON.stringify(full), "json") });
  assert.equal(batch.entries.length, 0);
  assert.equal(
    batch.batch.episodes.filter((e) => e.status === "waiting").length,
    150,
  );
});
test("pairs follow explicit filenames, partial issues stay isolated and no API can be requested", () => {
  const rows = manifest(csv, "csv");
  addFile(rows, "001.vi.md", "Một con vịt nổi trên mặt ao.", "en");
  addFile(rows, "001.en.txt", "A duck floats in a pond.", "vi");
  assert.throws(() => addFile(rows, "001.en.txt", "Another script.", "en"));
  addFile(rows, "002.vi.txt", "a".repeat(480), "vi");
  const data = {
    rows,
    preset: { languages: "both", aspects: ["wide", "tall"] },
  };
  const { entries, batch } = buildBatch(data);
  assert.equal(entries.length, 4);
  assert.equal(new Set(entries.map((e) => e.board.master.id)).size, 1);
  assert.ok(entries.every((e) => e.mode === "local" && !e.usage.length));
  assert.deepEqual(
    batch.episodes[1].variants.map((v) => v.status),
    ["invalid", "invalid", "waiting", "waiting"],
  );
  assert.throws(() => buildBatch({ ...data, payment: { mode: "openai" } }));
  assert.throws(() => buildBatch({ rows, preset: { mode: "openai" } }));
  const jobs = entries.map((e) => ({ ...e, status: "done" }));
  assert.equal(buildBatch(data, jobs).entries.length, 0);
  assert.equal(buildBatch({ ...data, repeat: true }, jobs).entries.length, 4);
  data.preset.height = 1080;
  const changed = buildBatch(data, jobs);
  assert.equal(changed.entries.length, 4);
  assert.notEqual(changed.batch.preset.version, batch.preset.version);
  assert.equal(entries[0].o.height, 720);
});
test("multi-line CSV preserves speech, standalone English uses Bryce", () => {
  const rows = manifest(
    'topic_id,series_id,title_en,script_en\n9,1,Title,"A duck floats.\r\nIt swims."',
    "csv",
  );
  const {
    entries: [e],
  } = buildBatch({ rows });
  assert.equal(e.o.narrator, "en-piper-bryce");
  assert.equal(e.o.script, "A duck floats.\r\nIt swims.");
});
