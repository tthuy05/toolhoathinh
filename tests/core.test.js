import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { zipSync } from "fflate";
import { plan, settings, catalog, patch } from "../lib/plan.js";
import { archive, readScript } from "../lib/import.js";
import { refine } from "../lib/provider.js";
import { resolve, timestamp, render } from "../lib/render.js";
import { speech } from "../lib/audio.js";
import { stage } from "../lib/art.js";
import { diagnose } from "../doctor.js";
const fixture = (n) => ({
  script: fs.readFileSync("fixtures/scripts/" + n + ".txt", "utf8"),
});
fs.mkdirSync("data", { recursive: true });
const dir = fs.mkdtempSync("data/check-");
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
test("speaker, book ownership and seat continuity", () => {
  let o = fixture("vietnamese_rural_story"),
    b = plan(o);
  assert.deepEqual(b, plan(o));
  assert.deepEqual(
    b.actors.map((x) => x.name),
    ["ông lão", "An"],
  );
  assert.equal(b.shots[2].speaker, "c1");
  let rows = resolve(b, o);
  assert.equal(rows[4].s.owner, "c1");
  assert.equal(rows[5].s.owner, "c0");
  assert.deepEqual(rows[4].s.seats, ["c0"]);
});
test("speaker switching", () => {
  let b = plan(fixture("modern_dialogue"));
  assert.deepEqual(
    b.shots.map((x) => x.speaker),
    ["", "c1", "c0", "", ""],
  );
  assert.equal(b.shots.at(-1).action, "point");
});
test("english", () => {
  let b = plan(fixture("english_story"));
  assert.equal(b.lang, "en");
  assert.equal(b.actors.length, 2);
  assert.equal(b.shots[1].action, "wave");
});
test("fallback and limits", () => {
  assert.ok(plan({ script: "Rồng dịch chuyển xuyên chiều." }).warning.length);
  for (let script of [" ", "x".repeat(30001), "X. ".repeat(500)])
    assert.throws(() => plan({ script }));
  assert.throws(() => patch.parse({ action: "run.exe" }));
  assert.throws(() => settings.parse({ script: "A", height: 99999 }));
  assert.equal(timestamp(61.123), "00:01:01,123");
});
test("archive paths and UTF-8", async () => {
  for (let path of ["../script", "C:/script", "a/../../x", "/evil", "..\\bad"])
    assert.throws(() => archive(zipSync({ [path]: new Uint8Array([1]) })));
  await assert.rejects(readScript(Buffer.from([255]), "txt"));
  assert.equal(await readScript(Buffer.from("Bé An"), "md"), "Bé An");
});
test("eSpeak speech per voice, real waveform", () => {
  for (let v of catalog.voice
    .slice(1)
    .filter((v) => !v.startsWith("vi-piper-"))) {
    let b = speech("Xin chào An", v, 50, 155);
    assert.equal(b.toString("ascii", 0, 4), "RIFF");
    assert.ok(b.length > 5000);
  }
});
test("motion and props render", () => {
  let a = stage(384, 216),
    cast = [{ id: "n", recipe: 3, role: "child" }];
  function draw(action, t, prop = "") {
    a.draw(
      { focus: "n", action, place: "yard", prop, speaker: "n" },
      cast,
      t,
      t * 2,
      Math.round(t * 7),
      "",
      "modern_life",
    );
    return a.canvas.toBuffer("image/png");
  }
  for (let action of catalog.action)
    assert.notDeepEqual(draw(action, 0.1), draw(action, 0.68));
  for (let p of catalog.prop.slice(1))
    assert.notDeepEqual(draw("hold", 0.5, p), draw("hold", 0.5), "prop " + p);
});
const policy = {
  enabled: true,
  allow: true,
  model: "test",
  mode: "openai",
  budget: 1,
  input: 2,
  output: 5,
  tokens: 256,
  max: 1,
  date: "2025-01-01",
};
test("local / invalid payment never call network", async () => {
  let calls = 0;
  for (let delta of [
    { mode: "local" },
    { enabled: false },
    { allow: false },
    { model: "bad url" },
    { budget: 0 },
    { max: 0 },
    { input: 0 },
    { date: "" },
    { budget: 0.000001 },
    { mode: "hybrid" },
  ]) {
    await refine(
      plan(fixture("modern_dialogue")),
      { ...policy, ...delta },
      dir,
      () => true,
      () => {},
      () => calls++,
      "fake",
    );
  }
  for (let key of ["", "fake"])
    await refine(
      plan(fixture("modern_dialogue")),
      policy,
      dir,
      () => !key,
      () => {},
      () => calls++,
      key,
    );
  assert.equal(calls, 0);
});
test("budget reserve, cap, usage, cache, no retry", async () => {
  let calls = 0,
    log = [];
  let net = async () => {
    calls++;
    return {
      ok: true,
      json: async () => ({
        usage: { input_tokens: 100, output_tokens: 50 },
        output: [
          {
            content: [
              {
                type: "output_text",
                text: JSON.stringify({
                  action: "wave",
                  mood: "smile",
                  camera: "push",
                  place: "park",
                }),
              },
            ],
          },
        ],
      }),
    };
  };
  let b = plan({ script: "Hello. Goodbye." });
  await refine(
    b,
    policy,
    dir,
    () => true,
    (l) => (log = l),
    net,
    "fake",
  );
  assert.equal(b.shots[0].action, "wave");
  assert.equal(calls, 1);
  assert.equal(log[0].cost, 0.00045);
  await refine(
    plan({ script: "Hello." }),
    policy,
    dir,
    () => true,
    (l) => (log = l),
    net,
    "fake",
  );
  assert.equal(calls, 1);
  assert.ok(log[0].cache);
  await refine(
    b,
    { ...policy, max: 3 },
    dir,
    () => true,
    (l) => (log = l),
    async () => {
      calls++;
      throw Error("sensitive");
    },
    "fake",
  );
  assert.equal(calls, 2);
  assert.ok(log[0].pending);
  assert.doesNotMatch(JSON.stringify(b), /sensitive/);
});
test("Ollama invalid JSON falls back", async () => {
  let b = plan(fixture("modern_dialogue"));
  await refine(
    b,
    { mode: "ollama", model: "local" },
    dir,
    () => true,
    () => {},
    async () => ({ ok: true, json: async () => ({ response: "bad" }) }),
  );
  assert.match(b.warning.at(-1), /Ollama/);
});
test("doctor and render offline, repair cache, 30 fps", async (t) => {
  t.mock.method(globalThis, "fetch", () => {
    throw Error("network");
  });
  t.mock.property(process, "env", { ...process.env, OPENAI_API_KEY: "fake" });
  assert.deepEqual(diagnose().errors, []);
  let o = settings.parse({ script: "An: Xin chào!", height: 540, fps: 30 }),
    b = plan(o);
  await refine(
    b,
    { mode: "local" },
    dir,
    () => true,
    () => {},
  );
  let a = await render(o, b, dir, dir);
  assert.equal(a.fps, 30);
  assert.equal(a.audio, "aac");
  let timeline = JSON.parse(fs.readFileSync(dir + "/timeline.json"));
  assert.ok(timeline[0].mouth.some(Boolean));
  for (let f of fs
    .readdirSync(dir + "/cache")
    .filter((f) => f.endsWith(".wav")))
    fs.writeFileSync(dir + "/cache/" + f, "x");
  assert.equal((await render(o, b, dir, dir)).hits, 1);
  assert.equal(fetch.mock.callCount(), 0);
});
test("quoted dialogue and source spans", () => {
  let script = "An nói: “Xin chào! Bạn khỏe không?” Minh: “Mình khỏe.”";
  let b = plan({ script });
  assert.deepEqual(
    b.shots.map((s) => s.speaker),
    ["c0", "c1"],
  );
  for (let s of b.shots)
    assert.equal(script.slice(s.sourceStart, s.sourceEnd), s.text);
});
test("DOCX text extraction", async () => {
  let doc = zipSync({
    "word/document.xml": Buffer.from(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Xin chào An</w:t></w:r></w:p></w:body></w:document>',
    ),
  });
  assert.equal(
    (await readScript(Buffer.from(doc), "docx")).trim(),
    "Xin chào An",
  );
});
test("hybrid honors revocation between calls", async () => {
  let calls = 0,
    live = true;
  let b = plan({ script: "Kỳ quan lạ. Sao băng xuất hiện." });
  await refine(
    b,
    { ...policy, mode: "hybrid", max: 2 },
    dir,
    () => live,
    () => {},
    async () => {
      calls++;
      live = false;
      return {
        ok: true,
        json: async () => ({
          output: [
            {
              content: [
                {
                  type: "output_text",
                  text: JSON.stringify({
                    action: "look",
                    mood: "surprise",
                    camera: "push",
                    place: "park",
                  }),
                },
              ],
            },
          ],
        }),
      };
    },
    "fake",
  );
  assert.equal(calls, 1);
  assert.equal(b.shots[0].action, "look");
  assert.ok(b.warning.some((x) => x.includes("API")));
});
