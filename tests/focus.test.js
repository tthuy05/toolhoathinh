import test from "node:test";
import assert from "node:assert/strict";
import { parse, check } from "./chapters.js";
import { plan } from "../lib/plan.js";
import { illustrationFor } from "../lib/science/factory.js";
test("questions and limited claims show the source subject without supplying a cause", async () => {
  const a = await check(
    "focus",
    "limited question question uncertain compare question",
  );
  assert.deepEqual(
    a.map((s) => s.items),
    [
      ["animals/fish_carp"],
      ["animals/fish_carp"],
      ["octopus"],
      ["whale"],
      ["metal", "wood"],
      ["metal"],
    ],
  );
  for (const [line, index] of [
    ["Not every fish swims in schools.", 0],
    ["Why do fish sleep?", 1],
    ["Why does an octopus change color?", 2],
    ["Compare metal and wood.", 4],
  ]) {
    const [s] = parse(line);
    assert.deepEqual(s.items, a[index].items);
    assert.equal(s.action, a[index].action);
  }
});
test("illustration and semantic parsing reject non-literal and absent subjects", () => {
  for (const text of [
    "Tên bài hát Mặt Trời.",
    "Bài hát “Mặt Trời”.",
    "Không có một con mèo.",
    "Without a gecko.",
    "No bees.",
    "Vì sao?",
    "Một ý kiến cá nhân.",
  ]) {
    assert.equal(illustrationFor(text), undefined, text);
    const [shot] = plan({ preset: "knowledge", script: text }).shots;
    assert.ok(!shot.exhibit && !shot.lesson, text);
  }
  assert.equal(
    illustrationFor("Không còn mèo, chỉ có bạch tuộc.").id,
    "octopus",
  );
  assert.equal(illustrationFor("A whale in the ocean.").id, "whale");
  assert.equal(
    parse("Nếu tất cả loài ong biến mất thì sao?")[0].action,
    "assume",
  );
});
test("visual master encodes the object as well as the question intent", () => {
  const key = (script) => plan({ preset: "knowledge", script }).master.id;
  assert.notEqual(key("Vì sao mèo ngủ?"), key("Vì sao chó ngủ?"));
  assert.notEqual(
    key("What if Earth had two moons?"),
    key("What if Earth had three moons?"),
  );
});
