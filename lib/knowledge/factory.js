import { bible, p, styleId } from "../science/style.js";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { pack, revision } from "../v2/pack.js";
import { raster } from "../v2/rig.js";

const sha = (b) => createHash("sha256").update(b).digest("hex");
export const recipes = {
  leaf: [
    "Gân lá",
    [10, 56],
    '<path fill="' +
      p.lightgreen +
      '" d="M10 55Q65 -18 188 76Q92 116 10 55Z"/><path stroke="' +
      p.darkgreen +
      '" d="M4 56Q90 35 188 76M39 49L57 26M64 47L90 28M94 50L121 39M47 49L78 81M82 49L115 84M123 57L148 81"/>',
  ],
  drop: [
    "Giọt nước",
    [100, 88],
    '<path fill="' +
      p.water +
      '" d="M100 5Q154 82 100 92Q46 82 100 5Z"/><path stroke="' +
      p.cloud +
      '" stroke-width="7" d="M89 50Q82 60 89 68"/>',
  ],
  wheel: [
    "Bánh xe",
    [100, 50],
    '<circle cx="100" cy="50" r="44" fill="' +
      p.cream +
      '" stroke-width="8"/><path d="M56 50H144M100 6V94M69 19L131 81M69 81L131 19"/><circle cx="100" cy="50" r="9" fill="' +
      p.tile +
      '"/>',
  ],
};
const aliases = {
  sách: "props/book",
  cá: "animals/fish_carp",
  vịt: "animals/duck",
  "bình tưới": "props/watering_can",
  "cây cau": "plants/areca_detailed",
  lá: "leaf",
  "giọt nước": "drop",
  "bánh xe": "wheel",
};
const variants = {
  "cá ao": "animals/fish_silver",
  "nhà ngói": "buildings/house_detailed",
  "túi đi học": "props/schoolbag",
};
export function resolveAsset(term) {
  const key = term.trim().toLowerCase(),
    id = Object.hasOwn(aliases, key) ? aliases[key] : key;
  const match = pack.assets[id]?.file
    ? id
    : Object.hasOwn(recipes, id)
      ? null
      : Object.keys(pack.assets).find(
          (k) =>
            pack.assets[k].label_vi?.toLowerCase() === key ||
            pack.assets[k].tags?.includes(key),
        );
  if (match) return { id: match, origin: "V2" };
  if (Object.hasOwn(variants, key))
    return { id: variants[key], origin: "variant" };
  if (key === "luống rau tưới")
    return {
      id: "bed",
      origin: "modular",
      parts: ["plants/vegetable_patch", "props/watering_can"],
    };
  if (Object.hasOwn(recipes, id)) return { id, origin: "procedural" };
  return { id: "excerpt", origin: "diagram", warning: "Chưa có hình phù hợp." };
}
export function generate(id) {
  if (!Object.hasOwn(recipes, id)) throw Error("Mẫu SVG không hợp lệ.");
  const [label, pivot, shape] = recipes[id];
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100" fill="none" stroke="' +
    p.ink +
    '" stroke-width="' +
    bible.stroke.diagram +
    '" stroke-linejoin="' +
    bible.stroke.join +
    '" stroke-linecap="' +
    bible.stroke.cap +
    '">' +
    shape +
    "</svg>";
  const hash = sha(svg);
  return {
    svg,
    meta: {
      id: "diagram/" + id,
      label,
      hash,
      seed: parseInt(hash.slice(0, 8), 16),
      revision: revision + "-diagram1",
      styleId,
      origin: "procedural",
      type: "diagram",
      bounds: [0, 0, 200, 100],
      anchor: [100, 50],
      pivot,
      tags: [label, id],
    },
  };
}
// Never trust persisted SVG as input. Verify it against the finite local recipe.
export async function materialize(id, root = "data") {
  const { svg, meta } = generate(id);
  const paint = () =>
    raster(svg.replace('width="200" height="100"', 'width="800" height="400"'));
  if (root === null) return { meta, image: await paint(), hit: false };
  const dir = path.resolve(root, "diagrams"),
    base = path.join(dir, meta.hash);
  fs.mkdirSync(dir, { recursive: true });
  const contents = JSON.stringify(meta);
  const valid = (suffix, expected) =>
    fs.existsSync(base + suffix) &&
    fs.readFileSync(base + suffix, "utf8") === expected;
  const hit = valid(".svg", svg) && valid(".json", contents);
  if (!hit) {
    fs.writeFileSync(base + ".svg", svg);
    fs.writeFileSync(base + ".json", contents);
  }
  const image = await paint();
  if (
    !hit ||
    !fs.existsSync(base + ".png") ||
    !fs.readFileSync(base + ".png").equals(image.toBuffer("image/png"))
  )
    fs.writeFileSync(base + ".png", image.toBuffer("image/png"));
  return { meta, image, hit };
}
