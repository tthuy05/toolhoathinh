import {
  productionQueue,
  running,
  ownerLease,
} from "./lib/production/queue.js";
import { setupProduction } from "./lib/production/batch.js";
import express from "express";
import { catalog as storyCatalog, composeStory } from "./lib/story/engine.js";
import { setupPublishing } from "./lib/production/publish.js";
import {
  build,
  version,
  limits,
  localFile,
  workspaceId,
} from "./lib/production/desktop.js";
import {
  cachePlan,
  cleanCache,
  checkDirectory,
} from "./lib/production/storage.js";
import { libraryEntries, thumbnail } from "./lib/science/catalog.js";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { openStore } from "./lib/store.js";
import { Worker } from "node:worker_threads";
import { spawn } from "node:child_process";
import { plan, settings, patch, catalog, vietPatch } from "./lib/plan.js";
import { vietCatalog, seriesCast } from "./lib/v2/director.js";
import { lockCast } from "./lib/v2/rig.js";
import { refine } from "./lib/provider.js";
import { cloudGuard } from "./lib/cloud-guard.js";
import { assets, readScript } from "./lib/import.js";
import { recipes, generate } from "./lib/knowledge/factory.js";
import { variants, previewVariants } from "./lib/knowledge/variants.js";
import { normalize } from "./lib/knowledge/speech.js";
import {
  synthesize,
  previewNarration,
  sampleEffect,
  effects,
} from "./lib/audio.js";
import {
  installed,
  voiceRegistry,
  englishId,
  neuralIds,
  voiceNames,
  voiceFor,
} from "./lib/voice-model.js";
import { stage } from "./lib/art.js";
import { library, revision, svg, identity } from "./lib/v2/pack.js";
import { diagnose } from "./doctor.js";
import { z } from "zod";
const port = Number(process.env.STUDIO_PORT || 4173),
  host = "127.0.0.1:" + port,
  app = express();
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error("STUDIO_PORT 1024–65535");
app.disable("x-powered-by");
checkDirectory("data");
checkDirectory("data/assets");
fs.mkdirSync("data/assets", { recursive: true });
const { db, save, checkpoint } = openStore("data/studio.db", catalog);
const lease = ownerLease(db);
const jobs = new Map(
  db
    .prepare("SELECT body FROM jobs")
    .all()
    .map((r) => {
      let j = JSON.parse(r.body);
      return [j.id, j];
    }),
);
const root = (j) => "data/" + j.id,
  out = (j) => root(j) + "/" + j.rev;
const permissions = new Map();
const guard = cloudGuard(permissions, process.env.OPENAI_API_KEY);
delete process.env.OPENAI_API_KEY;
const queue = productionQueue({
  db,
  jobs,
  save,
  checkpoint,
  lease,
  output: out,
  cancel: (j) => guard.revoke(j.id),
  run: async (j, flag, progress) => {
    let dir = root(j);
    checkDirectory(dir);
    checkDirectory(out(j));
    fs.mkdirSync(out(j), { recursive: true });
    let p = permissions.get(j.id);
    if (p) {
      await refine(
        j.board,
        p.payment,
        dir,
        () => permissions.get(j.id) === p && j.status === "running",
        (ledger) => {
          j.usage = ledger;
          save(j);
        },
        fetch,
        guard.key(),
        { signal: p.controller.signal },
      );
      permissions.delete(j.id);
    }
    if (j.status !== "running") return;
    fs.writeFileSync(
      out(j) + "/storyboard.json",
      JSON.stringify({ options: j.o, board: j.board }, null, 2),
    );
    save(j);
    return new Promise((resolve, reject) => {
      let worker = new Worker(new URL("./worker.js", import.meta.url), {
        workerData: {
          o: j.o,
          board: j.board,
          dir,
          out: out(j),
          flag,
          refresh: j.refresh,
        },
      });
      worker.on("message", (m) => {
        if (m.info) resolve(m.info);
        else if (m.error) reject(Error(m.error));
        else {
          try {
            progress(m.progress);
          } catch (e) {
            Atomics.store(new Int32Array(flag), 0, 1);
            reject(e);
          }
        }
      });
      worker.on("error", reject);
      worker.on("exit", () => reject(Error("Tiến trình dựng dừng đột ngột.")));
    });
  },
});
const { enqueue } = queue;
const workspace = workspaceId(),
  instance = randomUUID(),
  writes = new Set();
let closing = false;
app.use((req, res, next) => {
  if (
    req.headers.host !== host ||
    (req.headers.origin && req.headers.origin !== "http://" + host) ||
    (req.method === "POST" && req.headers["x-studio"] !== "1")
  )
    return res.sendStatus(403);
  res.set({
    "Content-Security-Policy":
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  });
  next();
});
app.use(limits());
app.use((req, res, next) => {
  if (closing) return res.status(503).json({ error: "Máy chủ đang đóng." });
  const token = req.get("X-Studio-Session");
  if (token !== undefined && token !== instance)
    return res.status(409).json({
      error: "Phiên Mây Studio đã thay đổi. Tải lại trang trước khi tiếp tục.",
    });
  if (req.method === "POST") {
    writes.add(req);
    res.once("close", () => writes.delete(req));
  }
  next();
});
app.use("/api/production", express.json({ limit: "30mb" }));
app.use(express.json({ limit: "2mb" }), express.static("web"));
app.post("/api/studio/shutdown", (req, res) => {
  if (
    req.get("Origin") !== "http://" + host ||
    req.get("X-Studio-Session") !== instance
  )
    return res.sendStatus(403);
  if (writes.size > 1 || [...jobs.values()].some(running))
    return res.status(409).json({
      error:
        "Máy chủ đang bận. Chờ thao tác hoàn tất hoặc tạm dừng các video trong hàng đợi rồi thử lại.",
    });
  closing = true;
  res.set("Connection", "close").json({ closing: true });
  server.close(() => {
    lease.close();
    db.close();
  });
});
setupProduction(app, { db, jobs, queue });
setupPublishing(app, { jobs, root });
for (const mod of ["language", "speech"])
  app.get("/source/" + mod + ".js", (req, res) =>
    res.sendFile(
      path.join(import.meta.dirname, "lib", "knowledge", mod + ".js"),
    ),
  );
const items = library();
const diagrams = Object.keys(recipes).map((id) => {
  const { meta } = generate(id);
  return {
    id: meta.id,
    label: meta.label,
    detail: "V3 · SVG minh họa · " + meta.hash.slice(0, 10),
    files: [id],
    group: "Hình kiến thức",
  };
});
app.get("/api/library", (req, res) =>
  res.json({ revision, items: [...items, ...diagrams, ...libraryEntries] }),
);
app.get("/viet/:index/:view", async (req, res) => {
  if (!/^\d{1,5}$/.test(req.params.index) || !/^\d$/.test(req.params.view))
    return res.sendStatus(404);
  const vector =
    libraryEntries[Number(req.params.index) - items.length - diagrams.length];
  if (vector && req.params.view === "0")
    return res.type("png").send(await thumbnail(vector.id));
  const item = items[Number(req.params.index)];
  const view = Number(req.params.view);
  const diagram = diagrams[Number(req.params.index) - items.length];
  if (diagram && view === 0)
    return res.type("image/svg+xml").send(generate(diagram.files[0]).svg);
  const file = item?.files[view];
  if (!file) return res.sendStatus(404);
  let source = svg(file);
  if (item.group === "Biểu cảm" || item.group === "Khẩu hình") {
    const head = svg(
      "assets_v2/characters/child/parts/" +
        (view === 0 ? "front" : "right") +
        "/head.svg",
    );
    source = head
      .replace('viewBox="0 0 200 200"', 'viewBox="52 0 96 96"')
      .replace("</svg>", source.slice(source.indexOf(">") + 1));
  }
  res.type("image/svg+xml").send(source);
});
app.get("/api/config", (req, res) =>
  res.json({
    knowledgeVersion: 8,
    workspace,
    instance,
    version,
    build,
    sourceVersion: 1,
    catalog,
    piper: installed(),
    narrators: voiceRegistry(),
    voiceLabels: Object.fromEntries([
      ...neuralIds.map((v, i) => [v, "Piper · " + voiceNames[i]]),
      [englishId, "Piper · Bryce"],
    ]),
    vietCatalog: {
      ...vietCatalog,
      action: [...catalog.action, "shrug", "celebrate"],
    },
    vietIds: items.filter((x) => x.group === "Nhân vật").map((x) => x.id),
    vietLabels: Object.fromEntries(
      items
        .filter((x) => ["Bối cảnh", "Đạo cụ", "Nhân vật"].includes(x.group))
        .map((x) => [x.id, x.label]),
    ),
    effects: Object.keys(effects),
    images: fs
      .readdirSync("data/assets")
      .filter((x) => /^[a-f0-9]{64}\.png$/.test(x))
      .map((x) => x.slice(0, -4)),
    key: !!guard.key(),
    examples: fs
      .readdirSync(path.join(import.meta.dirname, "fixtures/scripts"))
      .sort(
        (a, b) =>
          Number(a.startsWith("viet_v2")) - Number(b.startsWith("viet_v2")) ||
          a.localeCompare(b),
      )
      .map((x) =>
        fs.readFileSync(
          path.join(import.meta.dirname, "fixtures/scripts", x),
          "utf8",
        ),
      )
      .concat(
        ["A", "B", "C", "ants", "rainbow", "pulley", "eclipse"].map((x) =>
          fs.readFileSync(
            path.join(import.meta.dirname, "fixtures/knowledge", x + ".txt"),
            "utf8",
          ),
        ),
      ),
  }),
);
app.get("/api/doctor", (req, res) => res.json(diagnose()));
app.post("/api/import", express.raw({ limit: "6mb" }), async (req, res) => {
  let type = req.query.type;
  res.json(
    ["zip", "png"].includes(type)
      ? { ids: await assets(req.body, type) }
      : { script: await readScript(req.body, type) },
  );
});
app.get("/image/:id", (req, res) => {
  if (!/^[a-f0-9]{64}$/.test(req.params.id)) return res.sendStatus(404);
  res.sendFile(localFile("data/assets", req.params.id + ".png"));
});
app.post("/api/voice", async (req, res) => {
  const input = z
    .object({
      preset: settings.shape.preset,
      volume: settings.shape.volume,
      voice: z.enum([...catalog.voice.slice(1), englishId]),
      tts: settings.shape.tts,
      character: z.string().max(60).optional(),
      pitch: z.number().int().min(0).max(99).default(50),
      rate: settings.shape.rate,
      pronunciation: settings.shape.pronunciation,
      text: z.string().max(160).optional(),
    })
    .parse(req.body);
  const voice = voiceFor(input.voice, input.tts, input.character);
  const text =
    input.text?.trim() ||
    (voice.startsWith("vi")
      ? "Xin chào, chúng ta cùng kể chuyện."
      : "Welcome to the studio.");
  const sample = await synthesize(
    input.preset === "knowledge"
      ? normalize(text, voice === englishId ? "en" : "vi", input.pronunciation)
      : text,
    voice,
    input.pitch,
    input.rate,
    {
      prepared: input.preset === "knowledge",
      narration: input.preset === "knowledge",
    },
  );
  const audio =
    input.preset === "knowledge" ? previewNarration(sample) : sample.audio;
  if (input.preset === "knowledge")
    for (let i = 44; i < audio.length; i += 2)
      audio.writeInt16LE(
        Math.max(
          -32767,
          Math.min(
            32767,
            Math.round((audio.readInt16LE(i) * input.volume) / 100),
          ),
        ),
        i,
      );
  res.type("wav").send(audio);
});
app.get("/api/effect/:id", (req, res) =>
  Object.hasOwn(effects, req.params.id)
    ? res.type("wav").send(sampleEffect(req.params.id))
    : res.sendStatus(404),
);
app.get("/thumb", (req, res) => {
  let { style, place, prop, action, frame, recipe, role } = req.query;
  if (style === "viet_v2")
    return res
      .type("image/svg+xml")
      .send(svg("assets_v2/demos/village_yard_with_actors.svg"));
  let screen = stage(384, 216),
    s = {
      text: "",
      place: catalog.place.includes(place)
        ? place
        : style === "educational"
          ? "lesson"
          : style === "modern_life"
            ? "street"
            : "yard",
      action: catalog.action.includes(action) ? action : "wave",
      prop: catalog.prop.includes(prop) ? prop : "",
      focus: "a",
      speaker: "a",
    };
  let t = ((Number(frame) || 6) % 24) / 24;
  if (prop && s.prop) {
    screen.canvas.getContext("2d").fillStyle = "#fff6db";
    screen.canvas.getContext("2d").fillRect(0, 0, 960, 540);
    screen.object(s.prop, 480, 270, 7);
  } else
    screen.draw(
      s,
      [{ role: role || "woman", id: "a", recipe: Number(recipe) || 3 }],
      t,
      t * 2,
      action === "talk" ? Math.floor(t * 24) % 7 : 0,
      "",
      style,
    );
  res.type("png").send(screen.canvas.toBuffer("image/png"));
});
function job(req) {
  let j = jobs.get(req.params.id);
  if (!j) throw Error("Không tìm thấy dự án.");
  return j;
}
app.get("/api/jobs", (req, res) =>
  res.json(
    [...jobs.values()].reverse().map(({ id, o, status, history, date }) => ({
      id,
      title: o.title,
      status,
      last: history[0],
      date,
    })),
  ),
);
app.get("/api/jobs/:id", (req, res) => {
  const j = job(req);
  res.json({ ...j, cacheBytes: running(j) ? 0 : cachePlan(root(j), j).total });
});
app.get("/preview/:id/:index", (req, res) => {
  let j = job(req),
    n = req.params.index;
  if (!/^\d{1,3}$/.test(n) || !running(j) || +n >= j.progress.index - 1)
    return res.sendStatus(404);
  res.sendFile(localFile(root(j), String(j.rev), n + ".jpg"));
});
app.post("/api/provider/key", (req, res) => res.json(guard.change(req.body)));
app.post("/api/provider/on", (req, res) => res.json(guard.enable()));
app.post("/api/provider/estimate", (req, res) =>
  res.json(guard.quote(req.body)),
);
app.post("/api/off", (req, res) => {
  guard.off();
  res.json({ ok: true });
});
const castMember = z.object({
  character_id: z
    .string()
    .transform(identity)
    .pipe(z.enum(items.filter((x) => x.group === "Nhân vật").map((x) => x.id))),
  voice_id: z.enum(catalog.voice.slice(1)),
});
const roster = z
  .array(
    castMember.extend({
      name: z.string().trim().min(1).max(64),
      voice_pitch: z.number().int().min(0).max(99),
    }),
  )
  .max(20);
function enqueueTogether(entries) {
  const group = randomUUID();
  const all = entries.map((item) => ({
    ...item,
    id: randomUUID(),
    group,
    mode: "local",
    rev: 1,
    date: new Date().toISOString(),
    status: "queued",
    progress: { percent: 0 },
    history: [],
    usage: [],
  }));
  queue.enqueueAll(all);
  return { id: all[0].id, group, ids: all.map((j) => j.id) };
}
app.post("/api/variants/:action", (req, res) => {
  const { seriesFrom, ...body } = req.body;
  const parent = seriesFrom ? jobs.get(seriesFrom) : null;
  if (seriesFrom && !parent?.board.revision)
    throw Error("Thiếu tập gốc của loạt phim.");
  const entries = variants(body, seriesCast(parent?.board));
  if (req.params.action === "preview")
    return res.json(previewVariants(entries));
  if (req.params.action !== "create") return res.sendStatus(404);
  const available = voiceRegistry();
  for (const { o } of entries)
    if (!available.some((n) => n.voice === o.narrator && n.installed))
      throw Error("Chưa cài giọng " + o.language.toUpperCase());
  res.json(enqueueTogether(entries));
});
app.get("/api/variants/:group", (req, res) => {
  const items = [...jobs.values()].filter((j) => j.group === req.params.group);
  res.json(
    items.map(
      ({ id, variant, status, history, progress, error, o, board }) => ({
        id,
        variant,
        status,
        rev: history[0]?.rev,
        percent: progress.percent,
        error,
        master: board.master?.id,
        title: o.title,
      }),
    ),
  );
});
app.get("/api/story/library", (_req, res) =>
  res.json(storyCatalog.map(({topic,language})=>({topic,language}))),
);
app.post("/api/story", (req, res) => res.json(composeStory(req.body)));
function jobSettings({ options, seriesFrom }) {
  const o = settings.parse({
    ...(!options?.style && { preset: "knowledge" }),
    ...options,
  });
  const parent =
    o.style === "viet_v2" && seriesFrom ? jobs.get(seriesFrom) : null;
  if (o.style === "viet_v2" && seriesFrom && !parent?.board.revision)
    throw Error("Không tìm thấy dự án gốc của loạt phim.");
  if (parent?.o.preset === "knowledge" && o.preset === "knowledge")
    Object.assign(o, { volume: parent.o.volume, rate: parent.o.rate });
  o.title = o.title.trim() || o.script.trim().slice(0, 42);
  return { o, parent };
}
const previewRequest = z.strictObject({
  options: z.record(z.string(), z.unknown()),
  seriesFrom: z.string().uuid().optional(),
  index: z.number().int().min(0).max(399).default(0),
});
let previewing = false;
app.post("/api/storyboard", async (req, res) => {
  if (previewing)
    return res
      .status(409)
      .json({ error: "Đang xem trước ở một tab khác. Thử lại sau vài giây." });
  const request = previewRequest.parse(req.body);
  const { o, parent } = jobSettings(request);
  const worker = new Worker(new URL("./preview-worker.js", import.meta.url), {
    workerData: {
      o,
      previous: seriesCast(parent?.board),
      index: request.index,
    },
  });
  previewing = true;
  try {
    const data = await new Promise((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.once("exit", () => reject(Error("Đã dừng xem trước.")));
      res.once("close", () => {
        if (!res.writableFinished) worker.terminate();
      });
    });
    if (data.error) throw Error(data.error);
    res.json(data);
  } catch (e) {
    if (!res.destroyed) throw e;
  } finally {
    previewing = false;
  }
});
app.post("/api/jobs", (req, res) => {
  const { payment, edits, order, recipes } = req.body;
  const { o, parent } = jobSettings(req.body);
  let previous = seriesCast(parent?.board);
  if (!parent && o.style === "viet_v2" && edits && req.body.roster) {
    previous = roster.parse(req.body.roster);
    if (
      new Set(previous.map((a) => a.name.toLowerCase())).size !==
        previous.length ||
      new Set(previous.map((a) => a.character_id)).size !== previous.length
    )
      throw Error("Trùng tên hoặc danh tính trong loạt phim.");
  }
  let j = {
    id: randomUUID(),
    rev: 1,
    o,
    board: plan(o, previous),
    date: new Date().toISOString(),
    history: [],
    usage: [],
  };
  if (edits) apply(j, edits, order, recipes, true);
  if (payment && payment.mode !== "local") {
    guard.authorize(j.id, req.body);
    j.mode = payment.mode;
    j.budget = payment.budget || 0;
  }
  try {
    enqueue(j);
  } catch (e) {
    guard.revoke(j.id);
    throw e;
  }
  res.json({ id: j.id });
});
function apply(j, edits, order, recipes, importing = false) {
  let b = j.board;
  let changes = z
    .array(b.revision ? vietPatch : patch)
    .length(b.shots.length)
    .parse(edits);
  let indexes = z
    .array(z.number().int().nonnegative().lt(changes.length))
    .length(changes.length)
    .parse(order || changes.map((_, i) => i));
  if (new Set(indexes).size !== changes.length) throw Error("Trùng cảnh.");
  let people = recipes
    ? z
        .array(
          b.revision
            ? castMember
            : z.object({
                role: z.enum(["woman", "adult", "child", "elder"]),
                recipe: z.number().int().min(0).max(16777215),
              }),
        )
        .length(b.actors.length)
        .parse(recipes)
    : null;
  b.shots = indexes.map((i) => ({ ...b.shots[i], ...changes[i] }));
  if (people && b.revision) {
    const combined = [...people, ...(b.absent || [])];
    if (new Set(combined.map((a) => a.character_id)).size !== combined.length)
      throw Error("Trùng nhân vật V2.");
    for (const [i, a] of b.actors.entries()) {
      if (!importing && a.character_id !== people[i].character_id)
        throw Error("Nhân vật đã khóa.");
      Object.assign(a, people[i]);
    }
    b.actors = lockCast(b.actors, b.lang, b.actors);
  }
  if (people && !b.revision)
    b.actors.forEach((a, i) => Object.assign(a, people[i]));
}
app.post("/api/jobs/:id/:action", (req, res) => {
  let j = job(req),
    a = req.params.action;
  if (["cancel", "pause", "resume", "first"].includes(a)) {
    queue.control(j, a);
    return res.json({ id: j.id, status: j.status });
  } else if (a === "folder") {
    spawn("explorer.exe", [path.resolve(root(j))], { windowsHide: true }).on(
      "error",
      () => {},
    );
  } else if (running(j) || j.status === "paused")
    throw Error("Đợi tác vụ dừng trước khi sửa.");
  else if (a === "refresh") {
    const index = z
      .number()
      .int()
      .min(0)
      .lt(j.board.shots.length)
      .parse(req.body.index);
    if (!j.history.some((r) => r.rev === j.rev) || !j.board.preset)
      throw Error("Cần có phiên bản hoàn thành.");
    const next = {
      ...structuredClone(j),
      mode: "local",
      rev: j.rev + 1,
      refresh: [index],
    };
    enqueue(next);
    return res.json({ id: j.id });
  } else if (a === "retry" || a === "edit") {
    let next = structuredClone(j);
    if (a === "edit" && !req.body.options) {
      if (req.body.tts) next.o.tts = settings.shape.tts.parse(req.body.tts);
      apply(next, req.body.edits, req.body.order, req.body.recipes);
    }
    if (req.body.options) {
      next.o = settings.parse(req.body.options);
      next.board = plan(next.o, seriesCast(j.board));
    }
    next.mode = "local";
    next.rev++;
    enqueue(next);
    return res.json({ id: j.id });
  } else if (a === "rename")
    j.o.title = z.string().trim().min(1).max(100).parse(req.body.title);
  else if (a === "cache-pin") j.cachePinned = z.boolean().parse(req.body.pin);
  else if (a === "cache-plan" || a === "clean") {
    const opts = z
      .strictObject({
        days: z.number().int().min(0).max(3650),
        mb: z.number().int().min(0).max(99999),
        keep: z.boolean(),
        token: z.string().optional(),
      })
      .parse(req.body);
    if (a === "cache-plan") {
      const { bytes, count, total, token } = cachePlan(root(j), j, opts);
      return res.json({ bytes, count, total, token });
    }
    const removed = cleanCache(root(j), j, opts);
    const drop = db.prepare(
      "DELETE FROM cache_entries WHERE project=? AND hash=?",
    );
    for (const key of removed) drop.run(j.id, key);
  } else if (a === "delete") {
    checkDirectory(root(j));
    fs.rmSync(root(j), { recursive: true, force: true });
    db.prepare("DELETE FROM jobs WHERE id=?").run(j.id);
    jobs.delete(j.id);
    return res.json({});
  } else throw Error("Thao tác không hợp lệ.");
  save(j);
  res.json({ id: j.id });
});
app.get("/file/:id/:rev/:name", (req, res) => {
  let j = job(req),
    { rev, name } = req.params;
  if (
    !/^\d+$/.test(rev) ||
    !j.history.some((x) => x.rev === +rev) ||
    !/^(\d+\.jpg|film\.mp4|film\.srt|film\.vtt|storyboard\.json|timeline\.json|quality\.json|evidence\.json|motion-\d+\.jpg|frames\.jpg)$/.test(
      name,
    )
  )
    return res.sendStatus(404);
  res.sendFile(localFile(root(j), rev, name));
});
app.use((e, req, res, next) =>
  res.status(400).json({
    error:
      req.path === "/api/provider/key"
        ? "Khóa phiên không hợp lệ."
        : e instanceof z.ZodError
          ? "Thông số không hợp lệ. Kiểm tra kịch bản và các lựa chọn."
          : e.message.slice(0, 280),
  }),
);
export const server = app.listen(port, "127.0.0.1", () => {
  queue.recover();
  console.log("http://" + host);
});
