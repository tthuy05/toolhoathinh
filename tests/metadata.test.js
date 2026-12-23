import { metadata, inputs, caption } from "../lib/production/metadata.js";
import test from "node:test";
import assert from "node:assert/strict";
test("metadata stays in narration language and never invents references", () => {
  const text = "A duck is on the pond. The duck floats.";
  const ctx = {
    o: { script: text },
    lang: "en",
    timeline: [{ text }],
    title: "The pond",
  };
  const info = metadata(ctx, {});
  assert.deepEqual(info.sources, []);
  assert.equal(info.description, text);
  assert.ok(info.keywords.includes("duck"));
  assert.ok(info.hashtags.length <= 3);
  ctx.o.script += " https://example.com/page";
  assert.match(caption(metadata(ctx, {})), /https:\/\/example.com\/page/);
  assert.deepEqual(metadata(ctx, { sources: [] }).sources, []);
  for (const url of [
    "file:///test",
    "javascript:alert(1)",
    "https://a:b@example.org",
    "https://example.org?token=secret",
  ])
    assert.ok(!inputs.sources.safeParse([url]).success);
});
