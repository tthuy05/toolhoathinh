import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { z } from "zod";
import { hash } from "../plan.js";
import { validate } from "../render.js";
import { checksum } from "../knowledge/qa.js";
import { narrators } from "../voice-model.js";

import { localFile } from "./desktop.js";
import { metadata, inputs, caption } from "./metadata.js";
import { covers } from "./covers.js";
import { checkDirectory } from "./storage.js";

export function slug(value) {
  return (
    String(value || "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/[đĐ]/gu, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 42)
      .replace(/^-|-$/g, "") || "video"
  );
}
const packet =
  /^may-[a-z0-9-]{1,158}-(?:vi|en)-(?:16x9|9x16)-r\d+-[a-f0-9]{12}$/;
const allowed =
  /^(?:film\.mp4|captions\.(?:vi|en)\.(?:srt|vtt)|project-manifest\.json|quality-report\.json|quality-summary\.md|thumbnail-16x9\.png|cover-9x16\.png|metadata\.json|credits\.txt|title-description\.txt)$/;
const optionsSchema = z.strictObject({
  ...inputs,
  selection: z.number().int().min(0).max(2).default(0),
  lettering: z.boolean().default(true),
  title: z.string().trim().min(1).max(200).optional(),
});
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const clean = (text) => text.trim().replace(/\s+/gu, " ");
export function source(dir, rev, entry, fields = {}) {
  checkDirectory(dir);
  const at = (name) => localFile(dir, name);
  const { options: o, board } = read(at("storyboard.json")),
    qa = read(at("quality.json")),
    timeline = read(at("timeline.json"));
  const lang = o.language === "auto" ? board.lang : o.language;
  if (
    !["vi", "en"].includes(lang) ||
    o.preset !== "knowledge" ||
    !qa.decode ||
    !["passed", "warning"].includes(qa.status) ||
    qa.locale !== lang ||
    qa.voice !== narrators[lang].voice ||
    qa.shots !== timeline.length ||
    timeline.length !== board.shots.length ||
    qa.masterId !== board.master?.id ||
    timeline.some(
      (s, i) => s.text !== board.shots[i].text || s.sound !== qa.voice,
    ) ||
    (entry && qa.sha256 !== entry.qa?.sha256)
  )
    throw Error(
      "Bản dựng chưa đủ thông tin kiểm tra. Hãy dựng lại trước khi tạo bộ đăng.",
    );
  const srt = fs.readFileSync(at("film.srt"), "utf8");
  const words = srt
    .trim()
    .split(/\r?\n\r?\n/)
    .map((q) => q.split(/\r?\n/).slice(2).join(" "))
    .join(" ");
  if (clean(words) !== clean(timeline.map((s) => s.text).join(" ")))
    throw Error("Phụ đề đã thay đổi so với lời kể.");
  const title = clean(fields.title || o.title || timeline[0].text);
  return {
    at,
    rev,
    qa,
    timeline,
    board,
    o,
    lang,
    title,
    ratio: o.portrait ? "9x16" : "16x9",
  };
}
export async function publish({
  dir,
  root,
  rev = 1,
  entry,
  series = "single",
  id = "episode",
  preset,
  options = {},
}) {
  const fields = optionsSchema.parse(options);
  const ctx = source(dir, rev, entry, fields);
  const { at, o, board, qa, timeline, lang, title, ratio } = ctx;
  const name = [
    "may",
    slug(series),
    slug(id),
    slug(title),
    lang,
    ratio,
    "r" + rev,
    randomUUID().replaceAll("-", "").slice(0, 12),
  ].join("-");
  if (!packet.test(name)) throw Error("Tên thư mục xuất không hợp lệ.");
  checkDirectory(root);
  fs.mkdirSync(root, { recursive: true });
  const disk = fs.statfsSync(root);
  const film = at("film.mp4");
  if (disk.bavail * disk.bsize < fs.statSync(film).size + 50e6)
    throw Error("Cần thêm dung lượng để lưu bản sao video.");
  const temp = fs.mkdtempSync(path.join(root, ".preparing-"));
  const file = (n) => path.join(temp, n),
    write = (n, v) =>
      fs.writeFileSync(
        file(n),
        typeof v === "string" ? v : JSON.stringify(v, null, 2),
        { flag: "wx" },
      );
  const en = lang === "en";
  try {
    await fs.promises.copyFile(
      film,
      file("film.mp4"),
      fs.constants.COPYFILE_EXCL,
    );
    const sha = await checksum(file("film.mp4"));
    if (sha !== qa.sha256)
      throw Error("Video đã thay đổi hoặc sao chép chưa đủ. Hãy dựng lại.");
    const info = validate(
      file("film.mp4"),
      qa.width,
      qa.height,
      o.fps,
      timeline.reduce((n, s) => n + s.frames, 0),
      true,
    );
    for (const ext of qa.vtt ? ["srt", "vtt"] : ["srt"])
      fs.copyFileSync(at("film." + ext), file("captions." + lang + "." + ext));
    const voice = narrators[lang],
      qaReport = {
        status: qa.status,
        warnings: qa.warnings,
        shots: qa.shots,
        coverage: qa.coverage,
        visual: qa.visual,
        audioLevels: qa.audioLevels,
        decode: true,
        sha256: sha,
        video: "h264",
        ...info,
      };
    write("quality-report.json", qaReport);
    write(
      "quality-summary.md",
      [
        "# " + title,
        qa.status +
          " · " +
          info.width +
          " × " +
          info.height +
          " · " +
          info.duration.toFixed(2) +
          " s · " +
          info.fps +
          " fps · H.264/AAC",
        en
          ? "Review the film and rights before sharing."
          : "Kiểm tra nội dung và quyền sử dụng trước khi đăng.",
        ...qa.warnings,
      ].join("\n\n"),
    );
    const text = metadata(ctx, fields);
    write("metadata.json", text);
    write(
      "credits.txt",
      [
        ...[text.credits, ...text.sources].filter(Boolean),
        "Mây Studio · Việt 2D V2 · " + board.revision,
        "Piper · " + voice.name + " · " + voice.model + " · " + voice.license,
        en
          ? "Review the rights to the script, supplied artwork and any music before publication."
          : "Kiểm tra quyền kịch bản, hình ảnh được cung cấp và nhạc trước khi đăng.",
      ].join("\n"),
    );
    write("title-description.txt", text.title + "\n\n" + caption(text) + "\n");
    const images = await covers(ctx, fields);
    const { png, ...cover } = images[fields.selection] || images[0];
    const picture = o.portrait ? "cover-9x16.png" : "thumbnail-16x9.png";
    fs.writeFileSync(file(picture), png, { flag: "wx" });
    const manifest = {
      cover: { ...cover, picture },
      version: 1,
      series,
      id,
      rev,
      title,
      locale: lang,
      aspect: ratio,
      sourceDigest: hash(o.script),
      master: qa.masterId,
      preset: o.preset,
      profile: preset?.version,
      style: o.style,
      illustrator: qa.illustrator,
      pack: board.revision,
      assets: [
        ...new Set(
          timeline
            .flatMap((s) => [
              ...s.assets,
              s.lesson?.kind,
              s.exhibit?.id,
              ...(s.cast || []).map((a) => a.character_id),
            ])
            .filter(Boolean),
        ),
      ],
      voice: {
        id: qa.voice,
        modelHash: voice.revision,
        provider: voice.provider,
        rate: o.rate,
      },
      mix: { volume: o.volume, music: o.music, sfx: o.sfx },
      burned: o.subs,
      quality: qa.status,
      video: info,
      files: {},
    };
    for (const f of fs.readdirSync(temp))
      manifest.files[f] = {
        bytes: fs.statSync(file(f)).size,
        sha256: await checksum(file(f)),
      };
    write("project-manifest.json", manifest);
    fs.renameSync(temp, path.join(root, name));
    return { name, manifest };
  } finally {
    if (fs.existsSync(temp)) {
      for (const item of fs.readdirSync(temp))
        if (allowed.test(item) && fs.lstatSync(file(item)).isFile())
          fs.unlinkSync(file(item));
      fs.rmdirSync(temp);
    }
  }
}
export function setupPublishing(app, { jobs, root }) {
  const active = new Set();
  function revision(req) {
    const { id, rev } = req.params,
      j = jobs.get(id),
      entry = j?.history.find((x) => String(x.rev) === rev);
    if (!entry?.qa || !/^\d+$/.test(rev))
      throw Error("Chọn một bản dựng kiến thức đã hoàn thành.");
    const base = root(j);
    checkDirectory(base);
    const exports = path.join(base, "exports");
    checkDirectory(exports);
    const lang = entry.qa.locale;
    const title =
      (lang === "en" ? j.episode?.titleEn : j.episode?.titleVi) || j.o.title;
    return {
      root: exports,
      dir: path.join(base, rev),
      rev: +rev,
      entry,
      id: j.episode?.id || id.slice(0, 8),
      series: j.episode?.series || "single",
      preset: j.profile,
      title,
    };
  }
  const route = "/api/publishing/:id/:rev";
  app.get(route, (req, res) => {
    const x = revision(req);
    const packages = [];
    if (fs.existsSync(x.root))
      for (const name of fs.readdirSync(x.root).reverse()) {
        if (!packet.test(name)) continue;
        try {
          const manifest = read(
            localFile(x.root, name, "project-manifest.json"),
          );
          if (manifest.rev === x.rev) packages.push({ name, manifest });
        } catch {}
      }
    const ctx = source(x.dir, x.rev, x.entry, {
      title: x.title?.replace(/ · (vi|en)-(wide|tall)$/, ""),
    });
    res.json({ title: ctx.title, packages, metadata: metadata(ctx, {}) });
  });
  app.post(route + "/covers", async (req, res) => {
    const x = revision(req),
      fields = optionsSchema.parse(req.body);
    if (active.has(x.root) || active.size >= 2)
      throw Error("Chờ xuất ảnh xong rồi thử lại.");
    active.add(x.root);
    try {
      const ctx = source(x.dir, x.rev, x.entry, fields);
      res.json(
        (await covers(ctx, fields)).map(({ png, ...c }) => ({
          ...c,
          image: "data:image/png;base64," + png.toString("base64"),
        })),
      );
    } finally {
      active.delete(x.root);
    }
  });
  app.post(route + "/create", async (req, res) => {
    const x = revision(req);
    if (active.has(x.root) || active.size >= 2)
      throw Error("Đang tạo gói, chờ xuất xong rồi thử lại.");
    active.add(x.root);
    try {
      res.json(await publish({ ...x, options: req.body }));
    } finally {
      active.delete(x.root);
    }
  });
  function select(req) {
    const { root, rev } = revision(req),
      name = req.params.folder;
    if (
      !packet.test(name) ||
      read(localFile(root, name, "project-manifest.json")).rev !== rev
    )
      throw Error("Gói không hợp lệ.");
    return path.join(root, name);
  }
  app.get(route + "/files/:folder/:file", (req, res) => {
    if (!allowed.test(req.params.file)) return res.sendStatus(404);
    res.download(localFile(select(req), req.params.file));
  });
  app.post(route + "/open/:folder", (req, res) => {
    const dir = select(req);
    if (process.platform !== "win32")
      throw Error("Chỉ mở thư mục trên Windows.");
    const proc = spawn("explorer.exe", [path.resolve(dir)], {
      windowsHide: true,
    });
    proc.once("spawn", () => res.json({ opened: true }));
    proc.once("error", () =>
      res.status(400).json({ error: "Không mở được Explorer." }),
    );
  });
}
