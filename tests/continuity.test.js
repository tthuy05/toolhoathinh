import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve } from "../lib/render.js";
import { plan, settings } from "../lib/plan.js";
import { identityRecord } from "../lib/science/continuity.js";
import { transferAt } from "../lib/v2/motion.js";
const story = fs.readFileSync("fixtures/knowledge/continuity.txt", "utf8");
function sequence(script, portrait = false, previous = []) {
  const o = settings.parse({ preset: "knowledge", script, portrait });
  const b = plan(o, previous);
  return resolve(b, o).map((r) => r.s);
}
test("handoff keeps both actors on their marks, releases and picks up one book", () => {
  for (const v of [true, false]) {
    const rows = sequence(story, v);
    const [first, walk, give, open, put, nod, pick, six] = rows;
    const [a, b] = give.states[0].actors;
    assert.equal(first.states[0].actors[0].x, a.x);
    assert.deepEqual(six.table, first.table);
    assert.equal(b.instance_id, open.focus);
    assert.equal(a.instance_id, walk.owner);
    assert.equal(a.carried_prop, null);
    assert.equal(b.carried_prop, open.instance);
    assert.equal(give.states[0].events[0].at, transferAt);
    assert.deepEqual(
      give.states[0].actors.map((a) => a.x),
      open.states[0].actors.map((a) => a.x),
    );
    assert.equal(put.owner, put.focus);
    assert.deepEqual(put.ground, nod.resting[0].anchor);
    assert.equal(nod.object, undefined);
    assert.equal(nod.states[0].objects[0].mode, "world");
    assert.deepEqual(pick.fromGround, put.ground);
    assert.equal(pick.resting.length, 0);
    assert.equal(pick.instance, give.instance);
    assert.equal(new Set(six.states[0].actors.map((a) => a.identity)).size, 6);
    assert.equal(six.states[0].actors.filter((a) => a.carried_prop).length, 1);
  }
});
test("pond and white duck stay locked across cuts, two ducks have separate states", () => {
  const rows = sequence(story).slice(8);
  assert.deepEqual(
    rows.map((s) => s.ducks[0].action),
    ["shore", "enter", "float", "float", "swim"],
  );
  assert.equal(new Set(rows.map((s) => s.states[0].location)).size, 1);
  assert.equal(rows[0].ducks[0].zone, "shore");
  assert.equal(rows[1].ducks[0].from, rows[0].ducks[0].x);
  assert.equal(rows[2].ducks[0].from, rows[1].ducks[0].x);
  assert.equal(rows[2].camera, "close");
  assert.ok(
    rows.every(
      (s) =>
        s.ducks[0].identity === identityRecord("animals/duck", "white").key,
    ),
  );
  assert.equal(new Set(rows.at(-1).ducks.map((a) => a.instance_id)).size, 2);
  const pair = sequence(
    "Hai con vịt trắng nổi trên mặt ao. Con thứ hai bơi. Nó ngừng bơi.",
  );
  assert.equal(pair[1].ducks[1].action, "swim");
  assert.equal(pair[1].ducks[0].action, "float");
  assert.equal(pair[2].ducks[1].focus, true);
  assert.equal(pair[2].ducks[1].action, "float");
});
test("seated actor keeps their rig through close-up without actor voice", () => {
  const [a, b, c] = sequence(
    "An ngồi trong sân. Cận cảnh cậu bé mỉm cười. An đứng lên.",
  );
  assert.equal(b.focus, a.focus);
  assert.equal(b.states[0].actors[0].pose, "sit");
  assert.equal(b.states[0].events[0].slot, "root");
  assert.equal(b.speaker, "");
  assert.equal(c.states[0].actors[0].pose, "stand");
  assert.throws(() => identityRecord("unknown"));
  assert.equal(identityRecord("character/child").views.length, 3);
});
