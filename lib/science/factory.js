import { excluded, absentBefore } from "../knowledge/context.js";
import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { createCanvas } from "@napi-rs/canvas";
import { z } from "zod";
import { catalog, findAsset, painter, normalizeName } from "./catalog.js";
import { styleId } from "./style.js";
import { checkRecord } from "./inspect.js";

const sha = (data) => createHash("sha256").update(data).digest("hex");
const planRequest = z.strictObject({
  term: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[\p{L}\p{M}\p{N} '’-]+$/u),
  category: z
    .string()
    .regex(/^[a-z_]+$/)
    .max(32)
    .optional(),
  seed: z.number().int().min(0).max(9999).default(0),
});
// Only combinations of authored shapes are accepted. No user path, color or code.
const compounds = [
  ["gravel", "sỏi đá|bãi sỏi|đá dăm", "gravel|pebbles", "rock", 8],
  ["bloom", "khóm hoa|bụi hoa", "flower bed|flower patch", "flower", 5],
  ["grove", "rặng tre|bụi tre", "bamboo grove", "legacy/plants/bamboo", 4],
  ["school", "đàn cá|bầy cá", "school of fish", "animals/fish_carp", 5],
  ["orchard", "vườn cây", "orchard", "legacy/plants/fruit_tree", 6],
];
const variants = [
  ["white", "vịt trắng", "white duck", "animals/duck"],
  ["silver", "cá màu bạc", "silver carp illustration", "animals/fish_silver"],
];
const diagrams = [
  ["subsurface", "tầng chứa nước", "water bearing layer", "aquifer"],
  ["eye-section", "võng mạc|giác mạc", "retina|cornea", "eye"],
  ["feather-detail", "lông cánh", "wing feathers", "bird"],
];
const terms = [...variants, ...compounds, ...diagrams];
const dictionary = new Map();
for (const row of terms)
  for (const term of row.slice(1, 3).join("|").split("|"))
    dictionary.set(normalizeName(term), row);

export function resolveVisual(request) {
  const { term, seed, category } = planRequest.parse(request);
  const preset = dictionary.get(normalizeName(term));
  const exact = findAsset(term, category);
  const matched =
    preset &&
    catalog.find(
      (r) =>
        r.id === preset[3] &&
        (!category || category === r.series || category === r.family),
    );
  const base = exact || matched;
  if (!base)
    return {
      level: "text",
      warning: "Chưa có mẫu phù hợp. Giữ lời gốc.",
      reason: "missing",
    };
  const template = matched && matched.id === base.id ? preset : null;
  const level = !template
    ? "exact"
    : variants.includes(template)
      ? "variant"
      : diagrams.includes(template)
        ? "diagram"
        : "compose";
  const reference = {
    version: 1,
    level,
    id: base.id,
    family: base.family,
    recipe: template?.[0] || base.id,
    styleId,
    baseKey: base.key,
    seed: level === "compose" ? seed : 0,
  };
  const count = template?.[4] || 1;
  const parts = Array.from({ length: count }, (_, i) => {
    if (count === 1) return { x: 0.5, y: 0.5, width: 0.94 };
    const n = Math.ceil(count / 2),
      row = Math.floor(i / n),
      j = i % n;
    const jitter =
      Number.parseInt(sha(reference.seed + "-" + i).slice(0, 4), 16) / 65535 -
      0.5;
    const rocks = base.id === "rock";
    return {
      x: (j + 0.5 + row * 0.13) / n,
      y: 0.42 + row * 0.22 + jitter * 0.071,
      width: (rocks ? 0.86 : 1.03) / n,
    };
  });
  const data = { ...reference, parts };
  return {
    ...data,
    key: sha(JSON.stringify(data)),
    warning:
      level === "diagram"
        ? "Chỉ có sơ đồ tổng thể, chưa có chi tiết bên trong."
        : "",
    reason: level === "exact" ? "alias" : "approved",
  };
}

const matchList = [
  ...new Set([
    ...terms.flatMap((r) => r.slice(1, 3).join("|").split("|")),
    ...catalog.flatMap((r) => [...r.alias.vi, ...r.alias.en]),
  ]),
]
  .filter((x) => x.length > 2)
  .sort((a, b) => b.length - a.length);
const matcher = new RegExp(
  "(?<![\\p{L}\\d])(?:" + matchList.join("|") + ")(?![\\p{L}\\d])",
  "giu",
);
export function illustrationFor(text, seed) {
  const normalized = text.normalize().toLowerCase();
  for (const match of normalized.matchAll(matcher)) {
    const prefix = normalized.slice(0, match.index),
      term = match[0];
    if (
      absentBefore(prefix) ||
      excluded(term, prefix, normalized.slice(match.index + term.length))
    )
      continue;
    const spec = resolveVisual({ term, seed });
    if (spec.level !== "text") return { term, ...spec };
  }
}
const pending = new Map();
function rejectLink(file) {
  if (fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink())
    throw Error("Từ chối liên kết trong cache");
}
function publish(file, bytes) {
  const tmp = file + "." + randomUUID() + ".tmp";
  fs.writeFileSync(tmp, bytes, { flag: "wx" });
  try {
    fs.renameSync(tmp, file);
  } catch (e) {
    // Concurrent writers publish identical content. Never accept a conflicting file.
    rejectLink(file);
    if (
      !fs.existsSync(file) ||
      !fs.readFileSync(file).equals(Buffer.from(bytes))
    )
      throw e;
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}
export async function materializeVisual(proposal, root = "data") {
  const spec = resolveVisual({ term: proposal.term, seed: proposal.seed });
  if (spec.level === "text" || spec.key !== proposal.key)
    throw Error("Sai mẫu hoặc revision");
  if (root === null) return bake(spec, null);
  const dir = path.resolve(root, "vectors");
  rejectLink(dir);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, spec.key);
  if (pending.has(file)) return pending.get(file);
  const run = bake(spec, file);
  pending.set(file, run);
  try {
    return await run;
  } finally {
    pending.delete(file);
  }
}
async function bake(spec, file) {
  const r = catalog.find((a) => a.id === spec.id);
  checkRecord(r);
  const paint = await painter(r.id);
  const [, , w, h] = r.viewBox;
  const draw = (c, x, y, size, time = 0) => {
    for (const part of spec.parts)
      paint(
        c,
        x + size * (part.x - 0.5),
        y + size * (part.y - 0.5),
        (size * part.width * w) / Math.max(w, h),
        time,
      );
  };
  if (file === null) return { draw, hit: false, record: r };
  const png = file + ".png",
    meta = file + ".json";
  rejectLink(png);
  rejectLink(meta);
  try {
    if (fs.statSync(meta).size < 16384 && fs.statSync(png).size < 2000000) {
      const stored = JSON.parse(fs.readFileSync(meta, "utf8")),
        bytes = fs.readFileSync(png);
      if (
        sha(bytes) === stored.digest &&
        sha(JSON.stringify(stored.spec)) === sha(JSON.stringify(spec))
      )
        return { draw, png, hit: true, record: r };
    }
  } catch (e) {
    if (e.code !== "ENOENT" && !(e instanceof SyntaxError)) throw e;
  }
  const panel = createCanvas(480, 480);
  draw(panel.getContext("2d"), 240, 240, 440, 0.45);
  const raw = panel.data();
  let pixels = 0;
  for (let i = 3; i < raw.length; i += 4) if (raw[i] > 20) pixels++;
  if (pixels < 150) throw Error("Hình trống");
  const bytes = await panel.encode("png");
  publish(png, bytes);
  publish(meta, JSON.stringify({ spec, digest: sha(bytes), pixels }));
  return { draw, png, hit: false, record: r };
}
