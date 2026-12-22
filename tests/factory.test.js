import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { checkRecord, inspectSvg } from "../lib/science/inspect.js";
import { catalog, findAsset } from "../lib/science/catalog.js";
import {
  materializeVisual,
  resolveVisual,
  illustrationFor,
} from "../lib/science/factory.js";
import { plan, settings } from "../lib/plan.js";
import { preflight } from "../lib/knowledge/qa.js";

test("only local primitives, bounded view, unique names, no CSS, event or resource references", () => {
  const wrap = (x) =>
    '<svg xmlns="http://www.w3.org/2000/svg" width="50" height="40" viewBox="0 0 50 40">' +
    x +
    "</svg>";
  assert.ok(
    inspectSvg(wrap('<circle id="eye" cx="4" cy="3" r="1"/>')).has("eye"),
  );
  for (const bad of [
    "<script/>",
    '<g onload="x"/>',
    '<use href="file:///x"/>',
    '<image href="https://example.invalid"/>',
    '<g style="font:12px url(x)"/>',
    '<path fill="url(#a)"/>',
    '<rect width="1e9999"/>',
    '<path d="MNaN 0"/>',
    '<g id="dup"/><g id="dup"/>',
    "<g>".repeat(19) + "</g>".repeat(19),
    "<g/>".repeat(601),
    '<g transform="translate(1 99999)"/>',
  ])
    assert.throws(() => inspectSvg(wrap(bad)), bad);
  assert.throws(() => inspectSvg(wrap("<g/>"), [0, 0, 20, 10]));
  assert.throws(() => inspectSvg("<!DOCTYPE svg>" + wrap("<g/>")));
  for (const change of [
    { anchor: [3, -1] },
    { pivots: { x: [1, 9999] } },
    { resource: "../file" },
    { license: "unknown" },
  ])
    assert.throws(() => checkRecord({ ...catalog[0], ...change }));
});
test("asset resolution prefers an exact species and an applicable category, warns on simplified and unknown", () => {
  assert.equal(findAsset("rong roc").id, "pulley");
  assert.equal(findAsset("cá voi").id, "whale");
  assert.equal(findAsset("glass", "production").id, "bottle");
  assert.equal(resolveVisual({ term: "giun đất" }).level, "exact");
  assert.equal(resolveVisual({ term: "white duck" }).level, "variant");
  assert.equal(
    resolveVisual({ term: "cactus", category: "fish" }).level,
    "text",
  );
  assert.equal(resolveVisual({ term: "võng mạc" }).level, "diagram");
  assert.equal(resolveVisual({ term: "bộ cộng hưởng" }).level, "text");
  assert.equal(illustrationFor("Không có hoa."), undefined);
  for (const req of [
    { term: "../x" },
    { term: "<script>" },
    { term: "rock", seed: -1 },
    { term: "rock", url: "xyz" },
  ])
    assert.throws(() => resolveVisual(req));
});
test("immutable generated recipe, shared VI and EN cache, parallel requests, damaged preview", async () => {
  fs.mkdirSync("data", { recursive: true });
  const root = fs.mkdtempSync("data/asset-test-");
  const proposal = illustrationFor("Một bãi sỏi", 9);
  assert.equal(proposal.level, "compose");
  const en = resolveVisual({ term: "gravel", seed: 9 });
  assert.equal(en.key, proposal.key);
  assert.notEqual(en.key, resolveVisual({ term: "gravel", seed: 10 }).key);
  const all = await Promise.all(
    Array.from({ length: 8 }, () => materializeVisual(proposal, root)),
  );
  assert.equal(new Set(all.map((a) => a.png)).size, 1);
  assert.equal(fs.readdirSync(path.join(root, "vectors")).length, 2);
  const first = fs.readFileSync(all[0].png);
  assert.ok((await materializeVisual({ term: "gravel", ...en }, root)).hit);
  fs.writeFileSync(all[0].png, "partial");
  assert.equal((await materializeVisual(proposal, root)).hit, false);
  assert.deepEqual(fs.readFileSync(all[0].png), first);
  await assert.rejects(materializeVisual({ ...proposal, key: "../x" }, root));
});
test("preflight restores altered exhibit from the source, unknown subject stays a warning", () => {
  const o = settings.parse({
    preset: "knowledge",
    script: "Một khóm hoa. Một bộ cộng hưởng.",
  });
  const b = plan(o);
  b.shots[0].exhibit.parts[0].x = 999;
  const qa = preflight(b, o);
  assert.equal(qa.fixes.length, 1);
  assert.ok(b.shots[0].exhibit.parts[0].x < 1);
  assert.deepEqual(qa.unresolved, [2]);
});
