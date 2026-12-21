import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { plan, vietPatch } from "../lib/plan.js";
import { resolve, captions } from "../lib/render.js";
import { visible } from "../lib/v2/scene.js";
import { refine } from "../lib/provider.js";
import { seriesCast } from "../lib/v2/director.js";
const o = {
  style: "viet_v2",
  script: fs.readFileSync("fixtures/scripts/viet_v2_day.txt", "utf8"),
  narrator: "auto",
};
test("an actor can skip an episode and return with the same costume and voice", () => {
  const first = plan(o);
  const child = first.actors.find((a) => a.name === "An");
  child.voice_id = "vi-VN-x-central";
  const second = plan(
    { ...o, script: "Ông lão đi ra sân." },
    seriesCast(first),
  );
  assert.ok(!second.actors.some((a) => a.name === "An"));
  const third = plan(
    { ...o, script: "An: Cháu chào ông!" },
    seriesCast(JSON.parse(JSON.stringify(second))),
  );
  const back = third.actors.find((a) => a.name === "An");
  assert.equal(back.character_id, child.character_id);
  assert.equal(back.voice_id, child.voice_id);
  assert.equal(back.voice_pitch, child.voice_pitch);
  assert.deepEqual(back.outfit, child.outfit);
  assert.equal(seriesCast(third).length, 4);
});
test("portrait captions avoid orphan words and cover the whole shot", () => {
  const text = "Bên dưới mặt nước, đàn cá chép bơi qua những đám bọt khí.";
  const cues = captions(text, 91, true, true);
  assert.ok(cues.every((c) => c.end - c.from >= 24));
  assert.equal(cues.map((c) => c.line).join(" "), text);
  assert.equal(cues.at(-1).end, 91);
});
test("direct the original script without a network provider", async (t) => {
  t.mock.method(globalThis, "fetch", () => {
    throw Error("outbound request");
  });
  t.mock.property(process, "env", {
    ...process.env,
    OPENAI_API_KEY: "test-only",
  });
  const b = plan(o);
  await refine(
    b,
    { mode: "local" },
    "",
    () => true,
    () => {},
  );
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(b.actors.length, 4);
  const rows = resolve(b, o);
  assert.equal(rows[0].cast.length, 4);
  assert.equal(rows[4].s.owner, "c0");
  assert.equal(rows[4].s.receiver, "c3");
  assert.equal(rows[5].s.owner, "c3");
  assert.equal(rows[5].s.pitch, b.actors[3].voice_pitch);
  for (const { s, cast } of rows) {
    assert.equal(o.script.slice(s.sourceStart, s.sourceEnd), s.text);
    if (s.speaker) assert.ok(cast.some((a) => a.id === s.speaker));
  }
  assert.equal(rows[8].s.place, "root_cross_section");
  assert.equal(rows[8].cast.length, 0);
  assert.equal(rows[10].s.place, "pond_cross_section");
  assert.ok(rows[13].s.water);
  assert.equal(rows[16].s.flow, 1);
  assert.equal(rows[17].s.flow, -1);
  assert.equal(rows.at(-1).s.place, "village_yard");
});
test("no invented direction, hide optional overlays and preserve identities across revisions", () => {
  let b = plan(
    {
      ...o,
      script:
        "Luồng gió thổi vào nhà mùa hè. Rễ cây dưới đất. An: Xin chào ông.",
    },
    plan(o).actors,
  );
  let rows = resolve(b, o);
  assert.equal(rows[0].s.flow, 0);
  assert.ok(
    !visible({ layer: "diagram", asset_id: "effects/arrow_right" }, rows[0].s),
  );
  assert.ok(!rows[1].s.down);
  b.shots[1].diagramMode = "off";
  assert.ok(!resolve(b, o)[1].s.diagram);
  assert.equal(b.actors.at(-1).character_id, "character/child");
  assert.throws(() => vietPatch.parse({ place: "../../etc" }));
  assert.throws(() => vietPatch.parse({ view: "bad" }));
});
test("existing procedural projects retain their renderer and character recipes", () => {
  const options = {
    ...o,
    style: "vietnamese_story",
    script: "An bước ra sân. An: Chào ông!",
  };
  const b = plan(options),
    rows = resolve(b, options);
  assert.ok(!b.revision);
  assert.equal(rows[0].s.place, "yard");
  assert.equal(typeof rows[0].cast[0].recipe, "number");
  assert.equal(rows[1].s.speaker, "c0");
});
