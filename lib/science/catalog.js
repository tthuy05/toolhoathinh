import { createHash } from "node:crypto";
import { pack, revision } from "../v2/pack.js";
import { raster } from "../v2/rig.js";
import { generate, recipes } from "../knowledge/factory.js";
import { styleId, profile, at } from "./style.js";
import { drawings } from "./drawings.js";
import { createCanvas } from "@napi-rs/canvas";
export const domains = [
  "farm",
  "insects",
  "water",
  "plants",
  "village",
  "earth",
  "weather",
  "kitchen",
  "body",
  "everyday",
  "engineering",
  "production",
  "space",
  "survival",
  "hypothesis",
];
export const styles = [
  "nature",
  "nature",
  "underwater",
  "nature",
  "nature",
  "nature",
  "nature",
  "home",
  "body",
  "home",
  "engineering",
  "engineering",
  "space",
  "nature",
  "diagram",
];
export const normalizeName = (word) =>
  word
    .normalize("NFD")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const index = new Map(),
  records = new Map();
const original = "Original project vector · docs/ASSET_LICENSES.md";
const fromPack = "User pack · packs/viet-v2/ASSET_ORIGIN.md";
const rows = [
  [1, "animals/duck", "vịt|vịt trắng", "duck|white duck"],
  [1, "animals/chicken_hen", "gà|gà mái", "chicken|hen"],
  [1, "animals/pig", "lợn|heo", "pig"],
  [1, "animals/cow", "bò", "cow"],
  [1, "animals/cat", "mèo", "cat"],
  [1, "animals/dog", "chó", "dog"],
  [1, "animals/chick", "gà con", "chick"],
  [1, "animals/duckling", "vịt con", "duckling"],
  [3, "animals/fish_carp", "cá|cá chép", "fish|carp|freshwater fish"],
  [3, "animals/fish_silver", "cá bạc", "silver fish"],
  [3, "effects/bubbles", "bọt khí", "bubbles"],
  [4, "leaf", "lá|lá cây", "leaf"],
  [4, "effects/root_system", "rễ|rễ cây", "roots|root"],
  [4, "plants/lotus", "sen|hoa sen", "lotus"],
  [4, "legacy/plants/bamboo", "tre", "bamboo"],
  [4, "legacy/plants/fruit_tree", "cây|cây ăn quả", "tree|fruit tree"],
  [5, "plants/banana_detailed", "chuối|cây chuối", "banana|banana tree"],
  [5, "plants/areca_detailed", "cau|cây cau", "areca|areca palm"],
  [5, "buildings/house_detailed", "nhà|nhà mái ngói", "house|tiled house"],
  [5, "props/well", "giếng", "well"],
  [5, "legacy/props/jar", "chum", "jar|clay jar"],
  [5, "plants/rice_clump", "lúa|lúa nước", "rice plant|paddy"],
  [6, "props/soil_layer", "đất|lớp đất", "soil"],
  [7, "legacy/effects/cloud", "mây", "cloud"],
  [7, "effects/rain", "mưa", "rain"],
  [7, "legacy/effects/wind", "gió", "wind"],
  [7, "drop", "giọt|giọt nước", "drop|droplet"],
  [8, "props/pot", "nồi", "pot"],
  [8, "effects/steam", "hơi nước", "steam"],
  [11, "wheel", "bánh xe", "wheel"],
  [11, "props/bicycle", "xe đạp", "bicycle|bike"],
  [12, "props/rice_bundle", "bó lúa", "sheaf"],
  [13, "legacy/effects/sun", "mặt trời", "sun"],
];
function add(domain, id, vi, en, entry) {
  const series = domains[domain - 1],
    preset = profile(styles[domain - 1]);
  const a = pack.assets[id],
    recipe = Object.hasOwn(recipes, id);
  const alias = { vi: vi.split("|"), en: en.split("|") };
  const type = entry?.family || a?.type || "diagram";
  const record = {
    id,
    series,
    domain,
    alias,
    labels: { vi: alias.vi[0], en: alias.en[0] },
    tags: [series, type, ...(a?.tags || [])],
    family: type,
    species: entry?.species || id.split("/").at(-1),
    variant: "base",
    style: preset,
    scale: [0.08, 5],
    origin: a ? fromPack : original,
    license: a ? "review-pack" : "project",
    revision: a
      ? revision
      : recipe
        ? generate(id).meta.revision
        : entry.revision,
    resource: a?.file || (recipe ? "diagram:" : "vector:") + id,
    viewBox: a?.viewBox || [0, 0, 200, recipe ? 100 : 200],
    anchor: a?.anchor || entry?.anchor || [100, recipe ? 50 : 100],
    pivots: a?.suggested_animation_pivots_xy || entry?.pivots || {},
    masks: entry?.masks || [],
    actions: entry?.actions || ["show"],
    styleId,
  };
  record.key = createHash("sha256")
    .update(JSON.stringify(record))
    .digest("hex");
  if (records.has(id)) throw Error("Trùng mẫu " + id);
  records.set(id, record);
  for (const term of Object.values(alias).flat()) {
    const k = normalizeName(term);
    const items = index.get(k) || new Set();
    items.add(id);
    index.set(k, items);
  }
}
for (const row of rows) add(...row);
for (const [id, d] of Object.entries(drawings))
  add(d.domain, id, d.vi, d.en, d);
export const catalog = [...records.values()];
const names = [
  "Vật nuôi",
  "Côn trùng",
  "Dưới nước",
  "Cây cối",
  "Làng quê",
  "Địa chất",
  "Thời tiết",
  "Căn bếp",
  "Cơ thể",
  "Hằng ngày",
  "Kỹ thuật",
  "Sản xuất",
  "Vũ trụ",
  "Sinh tồn",
  "Giả định",
];
export const libraryEntries = catalog
  .toSorted((a, b) => a.domain - b.domain)
  .map((r) => ({
    id: r.id,
    label: r.labels.vi,
    detail:
      r.labels.en +
      " · " +
      (r.license === "review-pack"
        ? "Gói V2 · kiểm tra quyền trước khi đăng"
        : "Mây Studio · vector") +
      " · " +
      r.key.slice(0, 8),
    aliases: Object.values(r.alias).flat().join(" "),
    files: [r.key],
    group: "V4 · " + names[r.domain - 1],
  }));
const previews = new Map();
export async function thumbnail(id) {
  if (!records.has(id)) throw Error("Mẫu không tồn tại");
  if (!previews.has(id)) {
    const task = painter(id).then((draw) => {
      const img = createCanvas(384, 384),
        [, , w, h] = records.get(id).viewBox;
      draw(img.getContext("2d"), 192, 192, (365 * w) / Math.max(w, h), 0.45);
      return img.encode("png");
    });
    previews.set(id, task);
    task.catch(() => previews.delete(id));
  }
  return previews.get(id);
}
export function findAsset(term, category) {
  const k = normalizeName(term);
  const candidates =
    records.has(term) && !category
      ? [term]
      : [
          ...new Set([
            ...(index.get(k) || []),
            ...(records.has(term) ? [term] : []),
          ]),
        ];
  const matches = candidates
    .map((k) => records.get(k))
    .filter((r) => !category || r.series === category || r.family === category);
  return matches.length === 1 ? matches[0] : null;
}
export async function painter(id) {
  const record = records.get(id);
  if (!record) throw Error("Không có mẫu trong thư viện");
  const [, , w, h] = record.viewBox;
  let draw;
  if (pack.assets[id]) draw = await (await import("../v2/scene.js")).sprite(id);
  else if (Object.hasOwn(recipes, id)) {
    const image = await raster(generate(id).svg, 3);
    draw = (c) => c.drawImage(image, 0, 0, w, h);
  } else draw = drawings[id].draw;
  return (c, x, y, width, time = 0, flip = 1, angle = 0, opts = {}) => {
    if (
      ![x, y, width, time, angle].every(Number.isFinite) ||
      width <= 0 ||
      ![-1, 1].includes(flip)
    )
      throw Error("Sai phép biến đổi");
    at(
      c,
      x,
      y,
      width / w,
      () => {
        c.translate(-w / 2, -h / 2);
        draw(c, time, opts);
      },
      angle,
      flip,
    );
  };
}
