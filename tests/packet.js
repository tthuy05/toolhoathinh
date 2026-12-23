import { publish } from "../lib/production/publish.js";
import fs from "node:fs";
import assert from "node:assert/strict";
import { checksum } from "../lib/knowledge/qa.js";
const base = "data/v4/",
  root = fs.mkdtempSync(base + "packets-");
const topics = JSON.parse(fs.readFileSync(base + "topics.json", "utf8"));
console.log(root);
globalThis.fetch = () => {
  throw Error("Offline");
};
for (const [id, lang, run] of [
  ["001", "vi", "g01-vi9"],
  ["001", "en", "g01-en4"],
  ["103", "vi", "g11-1"],
]) {
  const topic = topics.find((t) => t.id === id);
  const title = topic[lang];
  const { name, manifest: m } = await publish({
    dir: base + run,
    root,
    id,
    series: topic.series,
    options: {
      title,
      sources:
        id === "001"
          ? [
              ...fs
                .readFileSync(base + "requirements.md", "utf8")
                .split("Nguồn để đối chiếu kiến thức")
                .at(-1)
                .matchAll(/https:\/\/\S+/gu),
            ].map((m) => m[0])
          : [],
    },
  });
  assert.equal(m.title, title);
  assert.equal(m.locale, lang);
  const dir = root + "/" + name + "/";
  for (const [f, info] of Object.entries(m.files))
    assert.equal(info.sha256, await checksum(dir + f));
  assert.equal(
    m.files["film.mp4"].sha256,
    await checksum(base + run + "/film.mp4"),
  );
  assert.ok(
    fs.readFileSync(dir + "title-description.txt", "utf8").startsWith(title),
  );
  assert.doesNotMatch(JSON.stringify(m), /OPENAI_API_KEY|[A-Z]:\\\\|cache\//);
  const meta = JSON.parse(fs.readFileSync(dir + "metadata.json", "utf8"));
  assert.equal(meta.locale, lang);
  assert.equal(meta.sources.length, id === "001" ? 4 : 0);
  assert.ok(meta.hashtags.length <= 3);
  console.log(meta.description, meta.hashtags);
  console.log(name, Object.keys(m.files).length, m.video.duration);
}
console.log("PASS");
