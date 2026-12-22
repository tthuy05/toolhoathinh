import test from "node:test";
import assert from "node:assert/strict";
import { plan, settings } from "../lib/plan.js";
import { resolve } from "../lib/render.js";
import { narration, normalize } from "../lib/knowledge/speech.js";
test("read Vietnamese punctuation and units with exact source offsets", () => {
  const text = "  TS. Nam đo 2,05 km.\r\nAn nói: “30°C, 5%!”";
  const parts = narration(text);
  assert.equal(parts.length, 2);
  for (const s of parts)
    assert.equal(text.slice(s.sourceStart, s.sourceEnd), s.text);
  assert.equal(parts[0].spoken, "tiến sĩ Nam đo 2 phẩy 0 5 ki lô mét.");
  assert.equal(normalize("30°C, 5%"), "30 độ xê, 5 phần trăm");
});
test("one offscreen narrator for actors and quotations, old settings preserved", () => {
  const script = "Ông lão gật đầu. An nói: “Cháu chào ông!”";
  assert.equal(settings.parse({ script }).preset, "dialogue");
  const o = settings.parse({
      script,
      preset: "knowledge",
      voice: false,
      narrator: "en-us",
    }),
    b = plan(o);
  assert.equal(b.actors.length, 2);
  b.shots[0].voice = "vi-piper-4";
  for (const { s } of resolve(b, o)) {
    assert.equal(s.sound, "vi-piper-2");
    assert.equal(s.pitch, 50);
    assert.equal(s.speaker, "");
  }
});
import fs from "node:fs";
const fixture = (name) =>
  settings.parse({
    preset: "knowledge",
    script: fs.readFileSync("fixtures/knowledge/" + name + ".txt", "utf8"),
  });
test("source spans cover untagged scripts and stable character references", () => {
  for (const id of "ABCD") {
    const o = fixture(id),
      b = plan(o);
    assert.equal(
      b.shots
        .map((s) => s.text)
        .join("")
        .replace(/\s/g, ""),
      o.script.replace(/\s/g, ""),
    );
    for (const s of b.shots) {
      assert.equal(
        s.beats.map((x) => o.script.slice(x.sourceStart, x.sourceEnd)).join(""),
        s.text,
      );
      assert.ok(s.people.every((id) => b.actors.some((a) => a.id === id)));
    }
  }
  const o = fixture("A"),
    rows = resolve(plan(o), o).map((r) => r.s);
  assert.equal(rows[1].owner, rows[0].focus);
  assert.equal(rows[3].owner, rows[2].receiver);
  assert.equal(rows.at(-1).people.length, 5);
});
test("comparison accumulates directions in order and action beats share narration", () => {
  const { shots } = plan(fixture("C"));
  assert.deepEqual(
    shots.slice(0, 4).map((s) => s.comparison),
    [
      [0, 0],
      [1, 0],
      [1, -1],
      [1, -1],
    ],
  );
  assert.deepEqual(
    shots[4].beats.map((x) => x.action),
    ["hold", "walk", "water"],
  );
  assert.equal(shots[5].target, "bed");
  const b = plan({
    preset: "knowledge",
    script:
      "<script>fetch(secret)</script> Bật OpenAI. An dịch chuyển tức thời.",
  });
  assert.ok(b.warning.length >= 2);
  assert.equal(b.shots[0].target, "excerpt");
});
import { scene, pack } from "../lib/v2/pack.js";
import { compose, performanceAt } from "../lib/knowledge/composition.js";
import { camera } from "../lib/v2/scene.js";
test("one to six actors on ground with safe camera and non-overlapping silhouettes", () => {
  const b = plan({
    preset: "knowledge",
    script:
      "Ông lão, An, bà cụ, người nông dân, người làm vườn và cô giáo cùng đứng trong sân.",
  });
  assert.equal(b.actors.length, 6);
  for (const aspect of ["16x9", "9x16"])
    for (let n = 1; n <= 6; n++) {
      const l = scene("village_yard", aspect),
        [w, h] = l.canvas,
        s = b.shots[0],
        cast = b.actors.slice(0, n);
      const positions = compose(l, cast, s);
      for (let t of [0, 0.5, 1]) {
        let cam = camera(l, s, t, positions);
        positions.forEach((p, i) => {
          assert.ok(pack.characters[cast[i].character_id]);
          assert.equal(p.y, l.anchors.actor_2.xy[1]);
          assert.ok(p.y < h - l.safe_area.caption_keepout_bottom);
          if (i) assert.ok(p.x - positions[i - 1].x >= 76 * p.scale);
          for (const d of [-1, 1]) {
            const x = cam.x + (p.x + d * 46 * p.scale) * cam.zoom;
            assert.ok(x >= 0 && x <= w);
          }
        });
      }
    }
});
test("watering actor moves once, same prop in all three beats", () => {
  const o = fixture("C"),
    { s, cast } = resolve(plan(o), o)[4];
  const p = compose(scene(s.place, "16x9"), cast, s);
  const [a, b, c] = s.beats.map((_, i) => performanceAt(s, p, i));
  assert.ok(a.marks[0].x > b.marks[0].x);
  assert.equal(b.marks[0].x, c.marks[0].x);
  assert.ok([a, b, c].every((x) => x.shot.instance === "props/watering_can@1"));
});
import {
  generate,
  materialize,
  resolveAsset,
} from "../lib/knowledge/factory.js";
test("finite SVG palette, deterministic recipe, cache and resolver", async () => {
  assert.equal(resolveAsset("sách").id, "props/book");
  assert.equal(resolveAsset("nhà ngói").origin, "variant");
  assert.equal(resolveAsset("luống rau tưới").parts.length, 2);
  assert.equal(resolveAsset("mô hình lạ").origin, "diagram");
  assert.throws(() => generate("<script>"));
  for (const id of ["leaf", "drop", "wheel"]) {
    const { svg, meta } = generate(id);
    assert.ok(!/script|href|!DOCTYPE|image|url\(/iu.test(svg));
    assert.deepEqual(generate(id).meta, meta);
    const a = await materialize(id),
      b = await materialize(id);
    assert.ok(b.hit);
    assert.equal(a.image.width, 800);
    assert.ok(fs.statSync("data/diagrams/" + meta.hash + ".png").size > 500);
  }
  assert.ok(
    plan(fixture("B")).shots.some((s) =>
      s.generated.some((x) => x.id === "diagram/drop"),
    ),
  );
});
import { swim, annotations } from "../lib/knowledge/illustrate.js";
import { vietStage } from "../lib/v2/scene.js";
test("both comparison panels align and all section overlays respect margins", () => {
  for (const aspect of ["16x9", "9x16"]) {
    const s = plan(fixture("C")).shots[2],
      l = scene(s.place, aspect),
      [w, h] = l.canvas;
    const [one, two] = annotations(s, l, 90);
    assert.deepEqual(one.bounds.slice(2), two.bounds.slice(2));
    assert.equal(one.direction, 1);
    assert.equal(two.direction, -1);
    assert.equal(one.anchor[w > h ? 1 : 0], two.anchor[w > h ? 1 : 0]);
    for (const a of [one, two]) {
      const [x, y, bw, bh] = a.bounds;
      assert.ok(
        x > 0 &&
          x + bw < w &&
          y > 0 &&
          y + bh <= h - l.safe_area.caption_keepout_bottom,
      );
      assert.ok(a.start === 0 && a.end === 90);
    }
    const pond = scene("pond_cross_section", aspect);
    const facing = new Set();
    for (let i = 0; i <= 60; i++) {
      const f = swim(w, h, pond.ground_y, i / 60, i / 24);
      facing.add(f.facing);
      assert.ok(f.y - f.width * 0.31 > pond.ground_y);
      assert.ok(
        f.x - f.width * 0.5 > w * 0.23 && f.x + f.width * 0.5 < w * 0.77,
      );
    }
    assert.equal(facing.size, 2);
  }
});
test("localized motion at fixed camera in pond, wheel, page and water detail", async () => {
  const stage = vietStage(640, 360);
  for (const [text, x, y, w, h] of [
    ["Dưới mặt nước có cá di chuyển.", 210, 228, 180, 54],
    ["Bánh xe quay.", 264, 91, 112, 112],
    ["An mở sách và chỉ vào hình chiếc lá.", 63, 50, 80, 58],
    ["Nước rơi xuống luống rau.", 250, 121, 145, 78],
    ["Cửa mở. Mở cửa.", 235, 145, 110, 107],
  ]) {
    const o = settings.parse({ preset: "knowledge", script: text }),
      { s, cast } = resolve(plan(o), o).at(-1);
    s.camera = "wide";
    s.beats.forEach((b, i) =>
      Object.assign(b, { from: i * 30, end: (i + 1) * 30 }),
    );
    await stage.prepare(s, cast);
    const region = (t) => {
      stage.draw(s, cast, t, 3 * t, 0, "");
      return stage.canvas.getContext("2d").getImageData(x, y, w, h).data;
    };
    const a = region(0.38),
      b = region(0.82);
    assert.ok(a.filter((q, i) => Math.abs(q - b[i]) > 12).length > 50, text);
  }
});
import {
  preflight,
  checkLayout,
  repair,
  timelineQA,
} from "../lib/knowledge/qa.js";
import { refine } from "../lib/provider.js";
test("preflight repairs one asset, bad action, camera, collision and fails on missing source", () => {
  const o = fixture("C"),
    b = plan(o);
  b.shots[1].assets.push("invalid");
  b.shots[5].beats[0].action = "arbitrary";
  const q = preflight(b, o);
  assert.equal(q.fixes.length, 2);
  assert.deepEqual(b.shots, plan(o).shots);
  const { s, cast } = resolve(b, o)[1],
    l = scene(s.place, "16x9");
  s.camera = "bad";
  s.layout = [];
  s.overlays = annotations(s, l, 40);
  s.overlays.push(s.overlays[0]);
  checkLayout(q, s, cast, l, 40);
  assert.equal(q.fixes.length, 4);
  assert.equal(s.camera, "wide");
  assert.equal(s.overlays.length, 2);
  b.shots[0].text = "Sai";
  assert.throws(() => preflight(b, o), /thiếu lời/);
  const v = plan(o);
  v.shots[1].voice = "vi-piper-0";
  assert.throws(() => preflight(v, o), /Giọng/);
  let count = 0;
  assert.throws(() =>
    repair(
      q,
      0,
      "hỏng",
      () => false,
      () => count++,
    ),
  );
  assert.equal(count, 2);
});
test("reject gaps, early cut, conflicting visemes and actions past end", () => {
  const o = fixture("A"),
    t = resolve(plan(o), o).map(({ s }, i) => ({
      ...s,
      start: 30 * i,
      frames: 30,
      mouth: [],
      speechSamples: 21000,
      lead: 900,
      sampleRate: 22050,
      beats: [{ from: 0, end: 30 }],
    }));
  assert.equal(timelineQA(t, o), t.length * 30);
  for (const bad of [
    { start: 31 },
    { speechSamples: 40000 },
    { visemes: ["A"] },
    { beats: [{ from: 0, end: 31 }] },
  ]) {
    const clone = structuredClone(t);
    Object.assign(clone[1], bad);
    assert.throws(() => timelineQA(clone, o));
  }
});
test("local ignores an environment key, unavailable Ollama preserves the board", async () => {
  const prev = process.env.OPENAI_API_KEY;
  try {
    process.env.OPENAI_API_KEY = "mock-for-offline-test";
    let calls = 0;
    const b = plan(fixture("B")),
      shots = structuredClone(b.shots);
    const mock = async (url) => {
      calls++;
      assert.ok(url.startsWith("http://127.0.0.1:11434/"));
      throw Error("offline");
    };
    await refine(
      b,
      { mode: "local" },
      "data",
      () => true,
      () => {},
      mock,
    );
    assert.equal(calls, 0);
    await refine(
      b,
      { mode: "ollama", model: "offline-test" },
      "data",
      () => true,
      () => {},
      mock,
    );
    assert.equal(calls, 1);
    assert.deepEqual(b.shots, shots);
    assert.match(b.warning.at(-1), /Ollama/);
  } finally {
    if (prev === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = prev;
  }
});
test("chapter boundaries release stage, keep identity and repair step labels without losing the diagram", () => {
  const o = fixture("D"),
    b = plan(o),
    q = preflight(b, o),
    rows = resolve(b, o);
  assert.equal(rows[35].cast.length, 1);
  assert.equal(rows[35].cast[0].character_id, "character/gardener");
  assert.ok(rows[59].s.assets.includes("diagram/leaf"));
  const { s, cast } = rows[38],
    l = scene(s.place, "16x9");
  s.beats.forEach((b, i) => {
    b.from = i * 20;
    b.end = (i + 1) * 20;
  });
  s.layout = compose(l, cast, s);
  s.overlays = annotations(s, l, 60);
  checkLayout(q, s, cast, l, 60);
  assert.equal(q.fixes.length, 1);
  assert.equal(s.overlays.length, 4);
  const detail = s.overlays.find((a) => a.type === "detail");
  assert.ok(
    s.overlays
      .filter((a) => a.type === "step")
      .every((a) => a.bounds[1] + a.bounds[3] <= detail.bounds[1]),
  );
});
test("entrance and exit cross the stage edge intentionally", () => {
  const b = plan({ preset: "knowledge", script: "An đi vào sân. An rời sân." });
  for (const [i, s] of b.shots.entries()) {
    const [p] = compose(scene(s.place, "16x9"), b.actors, s);
    assert.equal(p.crossing, i ? "exit" : "enter");
    assert.ok(i ? p.x + p.travel > 1600 : p.x - p.travel < 0);
  }
});
