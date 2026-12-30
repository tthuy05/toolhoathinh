import { composeStory } from "../story/engine.js";
import { z } from "zod";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { plan, settings, hash } from "../plan.js";
import { seriesCast } from "../v2/director.js";
import { narrators } from "../voice-model.js";
import { styleId } from "../science/style.js";
import { transaction, running } from "./queue.js";
import { manifest } from "../../web/manifest.js";
const text = z.string().max(30000).default("");
const label = z.string().trim().max(200).default("");
const format = z.enum(["vi-wide", "vi-tall", "en-wide", "en-tall"]);
const episode = z.strictObject({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/),
  series: z.string().trim().min(1).max(80),
  titleVi: label,
  titleEn: label,
  notes: z.string().max(1000).default(""),
  vi: text,
  en: text,
  quality: settings.shape.quality.optional(),
  targets: z.array(format).min(1).max(4).optional(),
});
export const preset = z.strictObject({
  name: label,
  quality: settings.shape.quality,
  height: settings.shape.height.default(720),
  fps: settings.shape.fps,
  subs: settings.shape.subs,
  music: settings.shape.music,
  sfx: settings.shape.sfx,
  volume: settings.shape.volume,
  rate: settings.shape.rate.default(129),
  englishRate: settings.shape.rate.default(152),
  pacing: settings.shape.pacing,
  aspects: z
    .array(z.enum(["wide", "tall"]))
    .min(1)
    .max(2)
    .default(["wide"]),
  languages: z.enum(["auto", "vi", "en", "both"]).default("auto"),
  durationNote: label,
  autoStory: z.boolean().optional(),
  storyLocal: z.boolean().optional(),
  storySeconds: z.number().int().min(90).max(300).optional(),
  seed: settings.shape.seed,
  safeBottom: settings.shape.safeBottom,
  viWords: settings.shape.pronunciation,
  enWords: settings.shape.pronunciation,
});
const spec = z.strictObject({
  rows: z.array(episode).min(1).max(150),
  preset: preset.default(() => preset.parse({})),
  paused: z.boolean().default(false),
  repeat: z.boolean().default(false),
});
const defaults = preset.parse({ name: "Kiến thức" });
function snapshot(p) {
  const data = {
    ...p,
    style: styleId,
    motion: "knowledge",
    camera: "auto",
    caption: "local",
    lock: true,
    voices: [narrators.vi.voice, narrators.en.voice],
    pattern: "{series}-{id}-{locale}-{aspect}-r{rev}",
  };
  return { ...data, version: hash(data).slice(0, 12) };
}
function requested(r, p) {
  if (r.targets) return [...new Set(r.targets)];
  const langs =
    p.languages === "both"
      ? ["vi", "en"]
      : p.languages === "auto"
        ? ["vi", "en"].filter(
            (k) =>
              r[k].trim() ||
              (p.autoStory && (k === "vi" ? r.titleVi : r.titleEn)),
          )
        : [p.languages];
  return langs.flatMap((l) => [...new Set(p.aspects)].map((a) => l + "-" + a));
}
export function buildBatch(data, prior = []) {
  const { rows, preset: p, paused, repeat } = spec.parse(data);
  const batch = {
    id: randomUUID(),
    created: new Date().toISOString(),
    preset: snapshot(p),
    episodes: [],
  };
  const cast = new Map(),
    known = new Map(),
    ids = new Set();
  for (const j of prior) {
    if (!j.episode) continue;
    if (j.status === "done" || running(j) || j.status === "paused") {
      known.set(j.fingerprint, j.id);
      cast.set(j.episode.series, seriesCast(j.board));
    }
  }
  const entries = [];
  const memories = prior
    .filter(
      (j) =>
        j.board?.story &&
        !repeat &&
        (running(j) || ["done", "paused"].includes(j.status)),
    )
    .map((j) => j.board.story.signature);
  for (const row of rows) {
    const { id, series, titleVi, titleEn, notes, vi, en } = row,
      key = series + "." + id;
    if (ids.has(key)) throw Error("Trùng mã tập trong cùng loạt phim.");
    ids.add(key);
    const episode = { id, series, titleVi, titleEn, notes };
    const item = { ...episode, variants: [] };
    batch.episodes.push(item);
    if (!vi.trim() && !en.trim() && !(p.autoStory && (titleVi || titleEn))) {
      item.status = "waiting";
      continue;
    }
    const group = randomUUID();
    const previous = cast.get(series) || [];
    let master;
    const stories = new Map();
    for (const variant of requested(row, p)) {
      const [language, aspect] = variant.split("-"),
        english = language === "en",
        script = row[language];
      const state = { variant };
      item.variants.push(state);
      if (!script.trim() && !p.autoStory) {
        state.status = "waiting";
        continue;
      }
      try {
        if (vi.trim() && english && vi.trim() === en.trim())
          throw Error("Hai ngôn ngữ dùng cùng văn bản.");
        const quality = row.quality || p.quality;
        let story;
        if (p.autoStory) {
          if (new Set(requested(row, p).map((k) => k.slice(0, 2))).size > 1)
            throw Error(
              "Hãy tách lô kể chuyện theo ngôn ngữ để tránh ghép hai nguồn khác nghĩa.",
            );
          story = stories.get(language);
          if (!story) {
            const history = memories.slice(-8);
            const topic = (english ? titleEn : titleVi).trim();
            if (!topic) throw Error("Cần tiêu đề đúng ngôn ngữ.");
            story = {
              topic,
              language,
              seconds: p.storySeconds ?? 96,
              local: p.storyLocal,
              notes: script,
              recent: history.map(
                ({
                  form,
                  style,
                  hook,
                  question,
                  transitions,
                  ending,
                  comparisons,
                }) => ({
                  ending,
                  comparisons: comparisons.slice(0, 30),
                  question,
                  form,
                  style,
                  hook,
                  transitions,
                }),
              ),
            };
            const checked = composeStory(story, memories);
            if (!checked.ready) throw Error(checked.messages.join(" "));
            stories.set(language, story);
          }
        }
        const o = settings.parse({
          ...p,
          preset: "knowledge",
          quality,
          language,
          script: story ? "" : script,
          story,
          pronunciation: english ? p.enWords : p.viWords,
          visualSource: !story && english && vi.trim() ? vi : undefined,
          portrait: aspect === "tall",
          rate: english ? p.englishRate : p.rate,
          title:
            (
              (english ? titleEn : titleVi) ||
              titleVi ||
              titleEn ||
              script.trim()
            ).slice(0, 80) +
            " · " +
            variant,
        });
        const board = plan(o, previous);
        if (board.story && !master) memories.push(board.story.signature);
        master ??= board.master.id;
        if (master !== board.master.id)
          throw Error("Các phiên bản không khớp bản hình.");
        cast.set(series, seriesCast(board));
        const fingerprint = hash([series, { ...o, title: "" }, master]);
        const found = known.get(fingerprint);
        state.shots = board.shots.length;
        state.warnings = board.warning.length;
        if (found) state.duplicate = found;
        if (!repeat && found) {
          state.job = found;
          state.status = "duplicate";
          continue;
        }
        const job = randomUUID();
        Object.assign(state, { job, status: "ready" });
        known.set(fingerprint, job);
        entries.push({
          id: job,
          o,
          board,
          episode,
          variant,
          fingerprint,
          group,
          batch: batch.id,
          profile: batch.preset,
          rev: 1,
          mode: "local",
          date: batch.created,
          usage: [],
          history: [],
        });
      } catch (e) {
        state.status = "invalid";
        state.error =
          e instanceof z.ZodError
            ? "Thông số hoặc văn bản không hợp lệ."
            : e.message.slice(0, 260);
      }
    }
  }
  return { batch, entries, paused };
}
export function summary(batch, jobs, queue) {
  const result = {
    ...batch,
    total: 0,
    done: 0,
    active: 0,
    errors: 0,
    waiting: 0,
    warnings: 0,
    seconds: 0,
    hits: 0,
    calls: 0,
    cost: 0,
    items: [],
  };
  delete result.episodes;
  const seen = new Set();
  for (const row of batch.episodes) {
    const { variants, ...episode } = row;
    for (const v of variants.length ? variants : [{ status: "waiting" }]) {
      const j = jobs.get(v.job),
        entry = { ...episode, ...v };
      result.items.push(entry);
      if (!j) {
        if (v.job) {
          entry.status = "missing";
          entry.error = "Dự án không còn trong thư viện.";
        }
        if (entry.status === "waiting") result.waiting++;
        else result.errors++;
        continue;
      }
      const h = j.history.find((h) => h.rev === j.rev),
        p = j.progress;
      const eta =
        p.percent > 0 && p.elapsed
          ? Math.ceil((p.elapsed * (100 - p.percent)) / p.percent)
          : undefined;
      const file = h ? "/file/" + j.id + "/" + j.rev + "/" : undefined;
      Object.assign(entry, {
        status: j.status,
        error: j.error,
        rev: j.rev,
        percent: p.percent,
        stage: p.stage,
        index: p.index,
        position: queue.position(j),
        eta,
        source: j.o.language,
        quality: j.o.quality,
        warnings: h?.qa?.warnings.length ?? j.board.warning.length,
        seconds: h?.seconds,
        hits: h?.hits,
        attempts: j.attempts?.length || 0,
        output:
          file && j.status === "done"
            ? {
                movie: file + "film.mp4",
                subtitles: file + "film.srt",
                report: file + "quality.json",
              }
            : undefined,
      });
      if (seen.has(j.id)) continue;
      seen.add(j.id);
      result.total++;
      if (j.status === "done") {
        result.done++;
        result.warnings += entry.warnings;
      }
      if (j.batch === batch.id) {
        result.seconds += h?.seconds || 0;
        result.hits += h?.hits || 0;
        for (const call of j.usage)
          if (!call.cache && !call.blocked) {
            result.calls++;
            result.cost += call.cost;
          }
      }
      if (running(j)) result.active++;
      if (j.status === "error") result.errors++;
    }
  }
  result.seconds = +result.seconds.toFixed(2);
  return result;
}
export function setupProduction(app, { db, jobs, queue }) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS batches(id TEXT PRIMARY KEY, created TEXT, body TEXT); CREATE TABLE IF NOT EXISTS production_profiles(version TEXT PRIMARY KEY, body TEXT)",
  );
  const writeDraft = (body) =>
    db
      .prepare("INSERT OR REPLACE INTO settings VALUES('production',?)")
      .run(JSON.stringify(body));
  const draft = () =>
    JSON.parse(
      db.prepare("SELECT options FROM settings WHERE id='production'").get()
        ?.options || "null",
    );
  const titles = () =>
    fs.existsSync("data/v4/topics.json")
      ? manifest(fs.readFileSync("data/v4/topics.json", "utf8"), "json")
      : [];
  const batchOf = (id) => {
    const record = db.prepare("SELECT body FROM batches WHERE id=?").get(id);
    if (!record) throw Error("Không tìm thấy lô.");
    return JSON.parse(record.body);
  };
  app.get("/api/production", (req, res) => {
    const saved = draft();
    res.json({
      rows: saved?.rows || titles(),
      preset: saved?.preset || defaults,
      profiles: db
        .prepare(
          "SELECT * FROM production_profiles ORDER BY rowid DESC LIMIT 60",
        )
        .all()
        .map((x) => ({ version: x.version, preset: JSON.parse(x.body) })),
      batches: db
        .prepare("SELECT id,created FROM batches ORDER BY rowid DESC")
        .all(),
    });
  });
  app.get("/api/production/topics", (req, res) => res.json(titles()));
  app.post("/api/production/save", (req, res) => {
    const body = spec.parse(req.body);
    const { version } = snapshot(body.preset);
    transaction(db, () => {
      writeDraft(body);
      db.prepare("INSERT OR IGNORE INTO production_profiles VALUES(?,?)").run(
        version,
        JSON.stringify(body.preset),
      );
    });
    res.json({ version });
  });
  for (const action of ["preview", "create"])
    app.post("/api/production/" + action, (req, res) => {
      const { batch, entries, paused } = buildBatch(req.body, jobs.values());
      if (action === "create") {
        transaction(db, () => {
          writeDraft(spec.parse(req.body));
          db.prepare("INSERT INTO batches VALUES(?,?,?)").run(
            batch.id,
            batch.created,
            JSON.stringify(batch),
          );
          if (entries.length) queue.enqueueAll(entries, paused);
        });
      }
      res.json({ batch, count: entries.length });
    });
  app.get("/api/production/batches/:id", (req, res) => {
    const r = summary(batchOf(req.params.id), jobs, queue);
    if (req.query.download === "1") res.attachment("batch-" + r.id + ".json");
    res.json(r);
  });
  app.post("/api/production/batches/:id", (req, res) => {
    const batch = batchOf(req.params.id);
    const { id, action } = z
      .strictObject({
        id: z.uuid().optional(),
        action: z.enum(["pause", "cancel", "resume", "first", "retry"]),
      })
      .parse(req.body);
    const selected = [...jobs.values()].filter(
      (j) => j.batch === batch.id && (!id || id === j.id),
    );
    const changed = [],
      skipped = [];
    for (const j of selected) {
      try {
        queue.control(j, action);
        changed.push(j.id);
      } catch (e) {
        skipped.push({ id: j.id, error: e.message });
      }
    }
    res.json({ changed, skipped });
  });
}
