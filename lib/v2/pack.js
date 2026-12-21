import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { DOMParser } from "@xmldom/xmldom";
import lock from "../../packs/viet-v2.lock.json" with { type: "json" };
const root = fs.realpathSync.native(
  path.resolve(import.meta.dirname, "../../packs/viet-v2"),
);
export const revision = "viet-v2-" + lock.archive.slice(0, 12);
const memory = new Map();
export function read(file) {
  if (
    !Object.hasOwn(lock.files, file) ||
    !/^[\w./-]+$/.test(file) ||
    file.split("/").includes("..")
  )
    throw Error("Đường dẫn ngoài gói V2");
  if (!memory.has(file)) {
    const resolved = fs.realpathSync.native(path.resolve(root, file));
    assert.ok(resolved.startsWith(root + path.sep), "Liên kết ngoài thư viện");
    const b = fs.readFileSync(resolved);
    assert.equal(
      createHash("sha256").update(b).digest("hex"),
      lock.files[file],
      "Sai checksum " + file,
    );
    memory.set(file, b);
  }
  return memory.get(file);
}
const json = (file) => JSON.parse(read(file));
export const pack = json("ASSETS_V2.json"),
  legacy = json("ASSETS.json"),
  motions = json(pack.motion_templates.file).motions;
export const identity = (id) =>
  Object.hasOwn(pack.legacy.id_mapping, id) ? pack.legacy.id_mapping[id] : id;
export const rig = (id, view) =>
  json(pack.characters[identity(id)].views[view].rig);
export const scene = (id, aspect) => json(pack.scenes[id][aspect].manifest);
export function svg(file) {
  const source = read(file).toString();
  assert.ok(
    file.endsWith(".svg") &&
      !/<(?:script|foreignObject|image|!DOCTYPE)\b|\bon\w+\s*=|\bhref\s*=|url\(\s*[^#]/i.test(
        source,
      ),
    file,
  );
  return source;
}
export function documentOf(file) {
  const fail = (msg) => {
    throw Error(file + " " + msg);
  };
  return new DOMParser({
    errorHandler: { warning: fail, error: fail, fatalError: fail },
  }).parseFromString(svg(file), "image/svg+xml");
}
function checkSvg(file, box) {
  const doc = documentOf(file),
    el = doc.documentElement;
  assert.equal(el.tagName, "svg");
  assert.deepEqual(
    el.getAttribute("viewBox").split(/[ ,]+/).map(Number),
    box,
    file,
  );
  const ids = Array.from(doc.getElementsByTagName("*"), (e) =>
    e.getAttribute("id"),
  ).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, file);
  return new Set(ids);
}
function point(a, [w, h]) {
  assert.ok(
    Array.isArray(a) &&
      a.length === 2 &&
      a.every((x, i) => Number.isFinite(x) && x >= 0 && x <= [w, h][i]),
    JSON.stringify(a),
  );
}
export function checkRig(r) {
  const ids = new Map(r.layers.map((l) => [l.id, l]));
  assert.equal(ids.size, r.layers.length, "Trùng ID khớp");
  point(r.root_pivot, r.canvas);
  point(r.baseline, r.canvas);
  for (const layer of r.layers) {
    point(layer.pivot_rest_xy, r.canvas);
    const chain = new Set([layer.id]);
    for (let p = layer.parent; p !== "root"; p = ids.get(p).parent) {
      assert.ok(ids.has(p) && !chain.has(p), "Sai cây khớp");
      chain.add(p);
    }
  }
  for (const slot of Object.values(r.slots)) {
    assert.ok(ids.has(slot.parent));
    point(slot.rest_xy, r.canvas);
  }
}
export function validate() {
  const start = performance.now();
  let bytes = 0,
    layers = 0;
  for (const f of Object.keys(lock.files)) bytes += read(f).length;
  assert.equal(pack.schema_version, 2);
  const ids = new Set();
  for (const [file, digest] of Object.entries(pack.legacy.files_sha256))
    assert.equal(lock.files[file], digest);
  for (const [id, a] of Object.entries(legacy.assets)) {
    assert.equal(pack.assets["legacy/" + id].file, a.file);
    if (id.startsWith("characters/"))
      assert.equal(pack.characters[identity(id)].legacy_source, a.file);
  }
  for (const [id, a] of Object.entries(pack.assets)) {
    assert.ok(!ids.has(id));
    ids.add(id);
    checkSvg(a.file, a.viewBox);
    point(a.anchor, a.viewBox.slice(2));
  }
  const canvas = [0, 0, 200, 200];
  for (const [id, c] of Object.entries(pack.characters)) {
    assert.ok(c.identity_locked && c.id === id && !ids.has(id));
    ids.add(id);
    for (const v of ["front", "right", "back"]) {
      let r = rig(id, v);
      assert.equal(r.view, v);
      assert.equal(r.character_id, id);
      checkRig(r);
      assert.deepEqual(r.baseline, c.baseline);
      assert.equal(r.layers.length, c.views[v].parts);
      checkSvg(c.views[v].preview, canvas);
      for (const layer of r.layers) {
        checkSvg(layer.sprite, canvas);
        layers++;
      }
    }
  }
  for (const face of Object.values(pack.faces)) {
    for (const e of Object.values(face.expressions)) {
      checkSvg(e.file, canvas);
      assert.ok(face.mouths[e.suggested_mouth]);
    }
    for (const f of Object.values(face.mouths)) checkSvg(f, canvas);
  }
  for (const id in pack.scenes)
    for (const aspect of ["16x9", "9x16"]) {
      const s = scene(id, aspect),
        box = [0, 0, ...s.canvas];
      assert.equal(s.id, "scene/" + id + "/" + aspect);
      assert.equal(
        s.canvas[0] / s.canvas[1],
        aspect === "16x9" ? 16 / 9 : 9 / 16,
      );
      checkSvg(s.preview, box);
      const groups = new Map(
        s.layers.map((l) => [l.name, checkSvg(l.file, box)]),
      );
      assert.equal(groups.size, s.layers.length);
      for (const a of Object.values(s.anchors)) point(a.xy, s.canvas);
      assert.equal(
        new Set(s.placements.map((p) => p.id)).size,
        s.placements.length,
      );
      for (const p of s.placements)
        assert.ok(
          pack.assets[p.asset_id] && groups.get(p.layer)?.has(p.id),
          s.id + " " + p.id,
        );
    }
  assert.equal(layers, pack.counts.rig_layers);
  return {
    revision,
    files: memory.size,
    bytes,
    layers,
    ms: Math.round(performance.now() - start),
  };
}
export function library() {
  const items = [];
  const add = (group, id, label, files, detail) =>
    items.push({ group, id, label, files, detail });
  for (const [id, c] of Object.entries(pack.characters))
    add(
      "Nhân vật",
      id,
      c.label_vi,
      Object.values(c.views).map((v) => v.preview),
      "× " + c.recommended_scene_scale + " · " + c.role_tags.join(" · "),
    );
  for (const [id, layouts] of Object.entries(pack.scenes))
    add(
      "Bối cảnh",
      id,
      layouts["16x9"].label_vi,
      [layouts["16x9"].preview, layouts["9x16"].preview],
      "16:9 · 9:16",
    );
  const groups = {
    animals: "Động vật",
    buildings: "Công trình",
    effects: "Hiệu ứng",
    plants: "Cây cối",
    props: "Đạo cụ",
    legacy: "Bản gốc",
    hand: "Bàn tay",
  };
  for (const [id, a] of Object.entries(pack.assets))
    add(
      groups[id.split("/")[0]],
      id,
      a.label_vi || a.label || id.split("/")[1],
      [a.file],
      a.viewBox.slice(2).join(" × ") + " · " + a.tags.join(" · "),
    );
  for (const [id, e] of Object.entries(pack.faces.front.expressions))
    add(
      "Biểu cảm",
      id,
      id,
      [e.file, pack.faces.right.expressions[id].file],
      "Miệng · " + e.suggested_mouth,
    );
  for (const [id, file] of Object.entries(pack.faces.front.mouths))
    add(
      "Khẩu hình",
      id,
      id,
      [file, pack.faces.right.mouths[id]],
      "Trước · Nghiêng",
    );
  return items;
}
