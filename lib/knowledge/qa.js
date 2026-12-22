import { evidence } from "./evidence.js";
import { applyGuide } from "./guidance.js";
import { describeMaster } from "./master.js";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { scene, pack, rig, revision, read } from "../v2/pack.js";
import { camera } from "../v2/scene.js";
import { narrators } from "../voice-model.js";
import { align } from "./master.js";
import { recipes, generate } from "./factory.js";
import { knowledge } from "./director.js";
import { compose } from "./composition.js";
import { annotations } from "./illustrate.js";
export async function checksum(file) {
  const sha = createHash("sha256");
  for await (const part of fs.createReadStream(file)) sha.update(part);
  return sha.digest("hex");
}
export function repair(qa, shot, issue, check, fix) {
  for (let n = 0; !check(); n++) {
    if (n === 2)
      throw Error(
        "QA · cảnh " + (shot + 1) + " · " + issue + " sau hai lần thử",
      );
    fix(n);
    qa.fixes.push({ shot: shot + 1, issue, attempt: n + 1 });
  }
}
function requireQA(ok, message) {
  if (!ok) throw Error("QA · " + message);
}
function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
export function preflight(board, o) {
  const { source, links } = align(o);
  const qa = {
    version: 1,
    coverage: 0,
    missing: [],
    unresolved: [],
    fixes: [],
    warnings: [...board.warning],
    shots: source.length,
    voice: o.narrator,
    locale: o.language,
    masterId: board.master?.id,
    mapping: links,
    timing: "samples",
    wordTiming: "estimated",
  };
  requireQA(
    board.preset === "knowledge" &&
      board.revision === revision &&
      board.lang === o.language &&
      o.narrator === narrators[o.language]?.voice &&
      o.tts === "piper" &&
      o.voice,
    "Sai bộ tài nguyên hoặc giọng thuyết minh.",
  );
  requireQA(
    source.length === board.shots.length && source.length,
    "Số đoạn thuyết minh không khớp.",
  );
  const ids = new Set(board.actors.map((a) => a.character_id));
  requireQA(ids.size === board.actors.length, "Trùng danh tính nhân vật.");
  for (const a of board.actors) {
    const c = pack.characters[a.character_id];
    requireQA(
      c &&
        a.component_revision === revision &&
        a.identity_locked &&
        a.outfit.shirt === c.shirt &&
        a.outfit.pants === c.pants,
      "Sai khóa nhân vật.",
    );
    for (const view of ["front", "right", "back"])
      requireQA(
        rig(a.character_id, view).layers.some((l) => l.id === "hand_r"),
        "Thiếu khớp tay.",
      );
  }
  let reference;
  for (const [i, s] of board.shots.entries()) {
    const src = source[i];
    if (!Object.keys(src).every((k) => src[k] === s[k])) qa.missing.push(i + 1);
    requireQA(
      !s.speaker && s.voice === o.narrator,
      "Giọng đọc bị đổi ở cảnh " + (i + 1),
    );
    const expected = () => {
      if (!reference) {
        reference = knowledge(o, board.actors);
        for (const [i, shot] of board.shots.entries())
          if (shot.guide) applyGuide(reference, i, shot.guide);
        if (board.shots.some((s) => s.guide))
          reference.master = describeMaster(reference);
      }
      return reference.shots[i];
    };
    const valid = () =>
      pack.scenes[s.place] &&
      s.assets?.every(
        (id) =>
          pack.assets[id]?.file ||
          ids.has(id) ||
          s.generated?.some(
            (a) =>
              a.id === id &&
              Object.hasOwn(recipes, id.split("/")[1]) &&
              generate(id.split("/")[1]).meta.hash === a.hash,
          ),
      ) &&
      (!s.prop || pack.assets[s.prop]?.file) &&
      s.beats?.length &&
      s.beats.every(
        (b) => b.text === o.script.slice(b.sourceStart, b.sourceEnd),
      ) &&
      same(s.beats, expected().beats) &&
      s.action === expected().action &&
      same(s.assets, expected().assets) &&
      same(s.generated, expected().generated) &&
      s.place === expected().place &&
      s.prop === expected().prop &&
      s.direction === expected().direction &&
      same(s.pond, expected().pond) &&
      same(s.exhibit, expected().exhibit) &&
      same(s.lesson, expected().lesson) &&
      s.visualText === expected().visualText &&
      s.locale === expected().locale &&
      s.waterAction === expected().waterAction &&
      s.pondCue === expected().pondCue &&
      same(s.comparison, expected().comparison) &&
      s.target === expected().target &&
      same(s.people, expected().people) &&
      s.focus === expected().focus;
    repair(
      qa,
      i,
      "Khôi phục tài nguyên hoặc hành động theo nguồn",
      valid,
      () => {
        const source = structuredClone(expected());
        for (const option of [
          "exhibit",
          "lesson",
          "waterAction",
          "pondCue",
          "visualText",
          "locale",
          "comparison",
        ])
          if (!Object.hasOwn(source, option)) delete s[option];
        for (const option of [
          "camera",
          "transition",
          "extra",
          "view",
          "mood",
          "light",
        ])
          if (Object.hasOwn(s, option)) source[option] = s[option];
        Object.assign(s, source);
      },
    );
    requireQA(
      new Set(s.people).size === s.people.length &&
        s.people.every((id) => board.actors.some((a) => a.id === id)),
      "Tham chiếu diễn viên sai.",
    );
    const layout = scene(s.place, o.portrait ? "9x16" : "16x9");
    for (const layer of layout.layers) read(layer.file);
    for (const id of s.assets) if (pack.assets[id]) read(pack.assets[id].file);
    if (s.target === "excerpt") qa.unresolved.push(i + 1);
    if (s.warning && !qa.warnings.includes(s.warning))
      qa.warnings.push(s.warning);
  }
  requireQA(
    !qa.missing.length,
    "Sai thứ tự hoặc thiếu lời gốc tại " + qa.missing.join(", "),
  );
  if (board.master)
    requireQA(
      same(board.master, reference?.master) && same(board.mapping, links),
      "Bản hình hoặc liên kết ngôn ngữ đã thay đổi.",
    );
  if (!same(board.concepts, reference.concepts)) {
    board.concepts = structuredClone(reference.concepts);
    qa.fixes.push({
      shot: 1,
      attempt: 1,
      issue: "Phục hồi tham chiếu ngữ nghĩa từ lời gốc",
    });
  }
  qa.visualPlan = evidence(board, o).summary;
  qa.coverage = 100;
  return qa;
}
export function checkLayout(qa, s, cast, l, frames) {
  const [w, h] = l.canvas;
  const safe = () => {
    if (
      !["pan", "push", "wide", "close"].includes(s.camera) ||
      s.layout.length !== cast.length
    )
      return false;
    for (const t of [0, 0.5, 1]) {
      const cam = camera(l, s, t, s.layout);
      for (const [i, a] of s.layout.entries()) {
        const left =
          cam.x +
          (a.x - a.scale * 45 - Math.max(0, a.travel * a.dir)) * cam.zoom;
        const right =
          cam.x +
          (a.x + a.scale * 45 + Math.max(0, -a.travel * a.dir)) * cam.zoom;
        const feet = cam.y + a.y * cam.zoom;
        if (!(
          a.id === cast[i].id &&
          a.scale > 0 &&
          (a.crossing || (left >= -2 && right <= w + 2)) &&
          feet < h - l.safe_area.caption_keepout_bottom &&
          feet - a.scale * 180 * cam.zoom >= 0 &&
          a.y ===
            Math.min(
              l.anchors.actor_2.xy[1],
              h - l.safe_area.caption_keepout_bottom - 40,
            )
        ))
          return false;
        if (i && a.x - s.layout[i - 1].x < 72 * a.scale) return false;
      }
    }
    return true;
  };
  repair(qa, s.sourceIndex, "Bố trí lại vị trí và camera", safe, () => {
    s.camera = "wide";
    s.layout = compose(l, cast, s);
  });
  const safeNotes = () =>
    s.overlays.every((a, i) => {
      const [x, y, bw, bh] = a.bounds;
      return (
        !s.overlays.slice(0, i).some((other) => {
          const [ox, oy, ow, oh] = other.bounds;
          return (
            a.layer === other.layer &&
            a.start < other.end &&
            other.start < a.end &&
            x < ox + ow &&
            ox < x + bw &&
            y < oy + oh &&
            oy < y + bh
          );
        }) &&
        a.start >= 0 &&
        a.end > a.start &&
        a.end <= frames &&
        x >= 0 &&
        y >= 0 &&
        x + bw <= w &&
        y + bh <= h - l.safe_area.caption_keepout_bottom &&
        [-1, 0, 1].includes(a.direction)
      );
    });
  repair(qa, s.sourceIndex, "Căn lại lớp chú thích", safeNotes, (n) => {
    s.overlays = annotations(s, l, frames);
    if (n) s.overlays = s.overlays.filter((a) => a.type !== "step");
    else if (s.overlays.some((a) => a.type === "step")) {
      for (const a of s.overlays.filter((x) => x.type === "detail")) {
        a.anchor[1] = h * 0.505;
        a.bounds[1] = h * 0.184;
        a.bounds[3] = h * 0.642;
      }
    }
    if (n)
      qa.warnings.push(
        "Cảnh " + (s.sourceIndex + 1) + " đã lược bớt chú thích.",
      );
  });
  if (s.warning && !qa.warnings.includes(s.warning))
    qa.warnings.push(s.warning);
  requireQA(
    !s.object ||
      (s.owner &&
        s.people.includes(s.owner) &&
        s.receiver !== s.owner &&
        (!s.receiver || s.people.includes(s.receiver))),
    "Sai chủ đạo cụ.",
  );
}
export function timelineQA(rows, o) {
  let offset = 0;
  requireQA(rows.length === align(o).source.length, "Thiếu cảnh.");
  for (const [i, s] of rows.entries()) {
    requireQA(
      s.start === offset &&
        s.frames > 0 &&
        s.sourceIndex === i &&
        s.text === o.script.slice(s.sourceStart, s.sourceEnd),
      "Mốc thời gian không liên tục ở cảnh " + (i + 1),
    );
    requireQA(
      !s.speaker &&
        !s.mouth.length &&
        !s.visemes?.length &&
        s.sound === o.narrator &&
        s.pitch === 50 &&
        s.speechSamples > 0 &&
        s.speechSamples + s.lead <= (s.frames * s.sampleRate) / o.fps,
      "Giọng đọc thiếu hoặc sai.",
    );
    let end = 0;
    for (const b of s.beats) {
      requireQA(
        b.from === end && b.end > b.from && b.end <= s.frames,
        "Lỗi thời gian hành động.",
      );
      end = b.end;
    }
    requireQA(end === s.frames, "Nhịp cuối không khớp.");
    for (const e of s.events || [])
      requireQA(
        Number.isInteger(e.start) &&
          Number.isInteger(e.end) &&
          e.start >= 0 &&
          e.end > e.start &&
          e.end <= s.frames &&
          s.beats.some((b) => b.id === e.sourceBeat) &&
          (s.graph?.nodes.some((n) => n.id === e.instance) ||
            e.instance === s.stone ||
            s.ducks?.some((d) => d.instance_id === e.instance)),
        "Mốc hoặc tham chiếu chuyển động sai.",
      );
    offset += s.frames;
  }
  return offset;
}
export async function sheet(out, rows, portrait) {
  const cols = portrait ? 6 : 4,
    w = portrait ? 153 : 288,
    h = portrait ? 272 : 162;
  const pic = createCanvas(w * cols, (h + 23) * Math.ceil(rows.length / cols)),
    c = pic.getContext("2d");
  c.fillStyle = "#302922";
  c.fillRect(0, 0, pic.width, pic.height);
  c.font = "14px Arial";
  c.fillStyle = "#F8F4E7";
  for (const [i, s] of rows.entries()) {
    const img = await loadImage(out + "/" + i + ".jpg");
    const x = (i % cols) * w,
      y = Math.floor(i / cols) * (h + 23);
    c.drawImage(img, x, y, w, h);
    c.fillText(i + 1 + " · " + s.target, x + 6, y + h + 16);
    const pixels = c.getImageData(x, y, w, h).data;
    let lo = 255,
      hi = 0;
    for (let j = 0; j < pixels.length; j += 32) {
      lo = Math.min(lo, pixels[j]);
      hi = Math.max(hi, pixels[j]);
    }
    requireQA(hi - lo > 20, "Khung hình đơn sắc ở cảnh " + (i + 1));
  }
  fs.writeFileSync(out + "/frames.jpg", pic.toBuffer("image/jpeg", 87));
}
