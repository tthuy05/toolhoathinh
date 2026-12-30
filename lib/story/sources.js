import fs from "node:fs";
import path from "node:path";
import { languageOf } from "../knowledge/language.js";
import { tokens, common, key } from "./evidence.js";

// One document per story. Do not splice claims from different sources automatically.
export function indexSources(documents) {
  return documents.map(({ name, notes }) => ({
    name,
    notes,
    language: languageOf(notes),
    title: tokens(name),
    terms: tokens(notes),
    body: key(notes),
  }));
}
export function selectSource(req, docs) {
  if (req.notes?.trim() || !req.topic) return req;
  const terms = tokens(req.topic);
  const pool = docs.filter(
    (d) =>
      !req.language || req.language === "auto" || req.language === d.language,
  );
  const weights = [...terms].map((word) => [
    word,
    1 +
      Math.log(
        (pool.length + 1) / (pool.filter((d) => d.terms.has(word)).length + 1),
      ),
  ]);
  const score = (d) =>
    weights.reduce(
      (n, [w, idf]) =>
        n + idf * (Number(d.terms.has(w)) + 2 * Number(d.title.has(w))),
      0,
    ) + (d.body.includes(key(req.topic)) ? 2 : 0);
  const [top, second] = pool
    .filter(
      (d) =>
        common(terms, d.terms) >= Math.max(2, terms.size * 0.55) ||
        key(d.name) === key(req.topic),
    )
    .sort((a, b) => score(b) - score(a));
  if (!top || (second && score(top) < score(second) * 1.08)) return req;
  return { ...req, source: top.name, notes: top.notes, language: top.language };
}
export function localSource(req) {
  // Read only txt files deliberately placed into the dedicated library. No recursion or symlinks.
  if (!req.local || req.notes.trim()) return req;
  const folder = path.resolve("data/story-sources");
  if (!fs.existsSync(folder) || fs.lstatSync(folder).isSymbolicLink())
    return req;
  const docs = [];
  for (const entry of fs
    .readdirSync(folder, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))) {
    if (
      !entry.isFile() ||
      entry.isSymbolicLink() ||
      !entry.name.toLowerCase().endsWith(".txt") ||
      entry.name.startsWith(".")
    )
      continue;
    const file = path.join(folder, entry.name);
    if (fs.lstatSync(file).size > 120000) continue;
    const notes = fs.readFileSync(file, "utf8").trim();
    if (
      notes.length > 30000 ||
      !notes ||
      /-----BEGIN [A-Z ]*PRIVATE KEY|(?:api[_-]?key|password|access[_-]?token)\s*[:=]|\bsk-[A-Za-z0-9_-]{20,}/i.test(
        notes,
      )
    )
      continue;
    docs.push({ name: path.parse(entry.name).name, notes });
    if (docs.length === 100) break;
  }
  return selectSource(req, indexSources(docs));
}
