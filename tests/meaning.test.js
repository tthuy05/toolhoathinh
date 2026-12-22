import test from "node:test";
import fs from "node:fs";
import assert from "node:assert/strict";
import { plan, settings } from "../lib/plan.js";
import { resolve } from "../lib/render.js";
import { performanceAt } from "../lib/knowledge/composition.js";
import { tracksFor } from "../lib/science/duck.js";
const parse = (script) => plan({ preset: "knowledge", script });
const sequence = (script) => {
  const o = settings.parse({ preset: "knowledge", script });
  return resolve(plan(o), o).map((r) => r.s);
};
test("no transfer on denial, then An takes the same book and places it on the ground", () => {
  const rows = sequence(
    fs.readFileSync("fixtures/knowledge/scope.txt", "utf8"),
  );
  const [first, hold, transfer, ground, stone, swim, stop] = rows;
  assert.equal(hold.owner, first.owner);
  assert.equal(hold.receiver, undefined);
  assert.equal(hold.action, "idle");
  const last = performanceAt(transfer, [], transfer.beats.length - 1).shot;
  assert.equal(last.action, "put_down");
  assert.equal(last.owner, transfer.receiver);
  assert.equal(last.focus, transfer.receiver);
  assert.equal(ground.resting[0].instance_id, first.instance);
  assert.equal(ground.place, first.place);
  assert.equal(stone.stone, "rock@1");
  assert.deepEqual(stone.ducks, []);
  assert.equal(tracksFor(stone, 72)[0].instance, stone.stone);
  assert.equal(swim.stone, stone.stone);
  assert.equal(stop.ducks[0].zone, "water");
  assert.equal(stop.ducks[0].transition, "stop");
});
test("English paraphrases use the same recipients, polarity and subject", () => {
  const [s] = sequence(
    "Grandpa gives the book to An, then the child puts it down.",
  );
  assert.equal(s.beats[1].subject, s.receiver);
  assert.equal(s.states[1].objects[0].mode, "world");
  assert.equal(
    sequence("Grandpa does not give a book to An.")[0].receiver,
    undefined,
  );
  assert.equal(sequence("The smaller stone sinks.")[0].stone, "rock@1");
  assert.notEqual(
    parse("This rock does not sink.").shots[0].waterAction,
    "sink",
  );
  const b = parse("A duck floats on the pond. It stops paddling.");
  assert.equal(b.concepts[1].reference.id, "animals/duck");
  assert.equal(b.shots[1].waterAction, "stop");
  for (let script of [
    "Roots absorb water and it travels up to the leaves.",
    "Cây hút nước từ rễ, nước di chuyển lên lá.",
  ])
    assert.equal(parse(script).shots[0].lesson.action, "transport");
});
test("explicit quantities and scope survive Unicode normalization and word boundaries", () => {
  for (const script of [
    "Nếu Trái Đất có hai Mặt Trăng thì sao?".normalize("NFD"),
    "What if Earth had two moons?",
  ]) {
    const m = parse(script).concepts[0];
    assert.ok(
      m.intents.includes("hypothetical") && m.intents.includes("question"),
    );
    const moon = m.entities.find((e) => e.id === "moon");
    assert.equal(moon.quantity, 2);
    assert.equal(script.slice(moon.sourceStart, moon.sourceEnd), moon.text);
  }
  for (const script of [
    "Không phải tất cả loài cá đều bơi theo đàn.",
    "Not all fish swim in schools.",
  ])
    assert.equal(parse(script).concepts[0].scope, "limited");
  assert.equal(parse("Cá nhân em thích ngắm hoa.").shots[0].pond.fish, false);
  assert.ok(
    !parse("Bài hát Mặt Trời.").concepts[0].entities.some(
      (e) => e.id === "legacy/effects/sun",
    ),
  );
});
