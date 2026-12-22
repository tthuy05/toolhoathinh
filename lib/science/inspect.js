import { DOMParser } from "@xmldom/xmldom";
import assert from "node:assert/strict";
import { pack, svg, validate } from "../v2/pack.js";
import { generate } from "../knowledge/factory.js";
import { drawings } from "./drawings.js";
import { catalog, painter, domains, findAsset } from "./catalog.js";
import { styleId } from "./style.js";
import { createCanvas } from "@napi-rs/canvas";
const tags = new Set("svg g circle rect path ellipse polygon".split(" "));
const props = new Set(
  "xmlns viewBox width height fill stroke stroke-width stroke-linecap stroke-linejoin id cx cy r x y rx d ry points transform opacity stroke-dasharray".split(
    " ",
  ),
);
const bad = () => {
  throw Error("SVG chứa dữ liệu không hợp lệ");
};
const bounded = (v) => Number.isFinite(v) && Math.abs(v) <= 16384;
const numeric = /^-?(?:\d+\.?\d*|\.\d+)$/;
function numbers(text) {
  const list = text.trim().split(/[ ,]+/);
  if (!list.every((n) => numeric.test(n) && bounded(+n))) bad();
  return list.map(Number);
}
// Closed subset used by the pack and authored recipes. No CSS, entities or remote references.
export function inspectSvg(source, expected) {
  if (
    typeof source !== "string" ||
    source.length > 200000 ||
    !/^<svg\s/.test(source) ||
    /<[!?]|&|url\s*\(|javascript:|data:/i.test(source)
  )
    bad();
  if ((source.match(/</g) || []).length > 1200) bad();
  const doc = new DOMParser({
    errorHandler: { warning: bad, error: bad, fatalError: bad },
  }).parseFromString(source, "image/svg+xml");
  const root = doc.documentElement;
  if (
    doc.childNodes.length !== 1 ||
    root.tagName !== "svg" ||
    root.getAttribute("xmlns") !== "http://www.w3.org/2000/svg"
  )
    bad();
  const view = numbers(root.getAttribute("viewBox") || "");
  if (
    view.length !== 4 ||
    view[0] !== 0 ||
    view[1] !== 0 ||
    view[2] <= 0 ||
    view[3] <= 0
  )
    bad();
  if (expected) assert.deepEqual(view, expected);
  const ids = new Set();
  let count = 0;
  function check(node, depth) {
    if (node.nodeType === 3 && !node.nodeValue.trim()) return;
    if (
      ++count > 600 ||
      depth > 16 ||
      !tags.has(node.tagName) ||
      (depth && node.tagName === "svg")
    )
      bad();
    for (const { name, value } of Array.from(node.attributes)) {
      if (!props.has(name) || !value || value.length > 32768) bad();
      if (name === "xmlns" || name === "viewBox") {
        if (depth) bad();
      } else if (name === "id") {
        if (!/^[\w-]+$/.test(value) || ids.has(value)) bad();
        ids.add(value);
      } else if (name === "d") {
        if (!/^[Mm][MmLlHhVvZzCcQqSsTtAa0-9.,\s+-]+$/.test(value)) bad();
        const parts = value.match(/[+-]?(?:\d+\.?\d*|\.\d+)/g);
        if (!parts || parts.length > 4000 || parts.some((n) => !bounded(+n)))
          bad();
      } else if (name === "fill" || name === "stroke") {
        if (!/^(?:none|#[a-f0-9]{6})$/i.test(value)) bad();
      } else if (name.startsWith("stroke-line")) {
        if (!/^(?:round|butt|square|miter|bevel)$/.test(value)) bad();
      } else if (name === "transform") {
        if (
          !/^translate\([-., 0-9]+\)$/.test(value) ||
          numbers(value.slice(10, -1)).length > 2
        )
          bad();
      } else {
        const a = numbers(value);
        if (name === "points") {
          if (a.length < 6 || a.length % 2) bad();
        } else if (name !== "stroke-dasharray" && a.length !== 1) bad();
        if (
          ["width", "height", "rx", "ry", "r", "stroke-width"].includes(name) &&
          a[0] < 0
        )
          bad();
      }
    }
    for (const child of Array.from(node.childNodes)) check(child, depth + 1);
  }
  check(root, 0);
  if (!(
    Number(root.getAttribute("width")) > 0 &&
    Number(root.getAttribute("height")) > 0
  ))
    bad();
  return ids;
}
export function checkRecord(r) {
  assert.ok(
    r.styleId === styleId &&
      r.revision &&
      r.origin &&
      ["review-pack", "project"].includes(r.license),
  );
  const [left, top, w, h] = r.viewBox;
  assert.ok(
    left === 0 && top === 0 && w > 0 && h > 0 && w <= 4096 && h <= 4096,
  );
  assert.ok(
    [r.anchor, ...Object.values(r.pivots)].every(
      (pair) =>
        pair.length === 2 &&
        pair.every((n, k) => Number.isFinite(n) && n >= 0 && n <= [w, h][k]),
    ),
  );
  for (const locale of ["vi", "en"]) {
    assert.ok(r.alias[locale].length > 0);
    for (const word of r.alias[locale])
      assert.equal(findAsset(word, r.series)?.id, r.id);
  }
  if (pack.assets[r.id]) {
    assert.equal(pack.assets[r.id].file, r.resource);
    const names = inspectSvg(svg(r.resource), r.viewBox);
    for (const key of Object.keys(r.pivots)) assert.ok(names.has(key), key);
  } else if (r.resource.startsWith("diagram:")) {
    assert.equal(r.resource, "diagram:" + r.id);
    inspectSvg(generate(r.id).svg, r.viewBox);
  } else {
    assert.equal(r.resource, "vector:" + r.id);
    assert.equal(typeof drawings[r.id]?.draw, "function");
  }
}
export async function inspectCatalog() {
  const report = {
    pack: validate(),
    checkedAt: new Date().toISOString(),
    styleId,
    domains: {},
    issues: [],
    review: [],
    assets: [],
  };
  const canvas = createCanvas(256, 256),
    ctx = canvas.getContext("2d");
  const seen = new Set();
  for (const r of catalog) {
    try {
      assert.ok(!seen.has(r.id));
      seen.add(r.id);
      checkRecord(r);
      const paint = await painter(r.id),
        [, , w, h] = r.viewBox;
      const samples = [];
      for (const time of [0, 0.25, 0.6, 1, 1.25, 1.7, 2.5]) {
        ctx.clearRect(0, 0, 256, 256);
        paint(ctx, 128, 128, (220 * w) / Math.max(w, h), time);
        let count = 0,
          left = 256,
          right = -1,
          top = 256,
          bottom = -1;
        const bytes = canvas.data();
        for (let i = 3; i < bytes.length; i += 4)
          if (bytes[i] > 25) {
            const k = (i - 3) / 4,
              x = k % 256,
              y = Math.floor(k / 256);
            count++;
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
          }
        assert.ok(
          count >= 100 && left > 2 && top > 2 && right < 253 && bottom < 253,
          "Vượt khung hoặc trống tại " + time,
        );
        samples.push([left, top, right, bottom]);
      }
      report.assets.push({ id: r.id, key: r.key, bounds: samples });
      if (r.license === "review-pack") report.review.push(r.id);
      report.domains[r.series] = (report.domains[r.series] || 0) + 1;
    } catch (e) {
      report.issues.push({ id: r.id, message: e.message });
    }
  }
  for (const series of domains)
    if (!report.domains[series])
      report.issues.push({ series, message: "Thiếu hình" });
  return report;
}
