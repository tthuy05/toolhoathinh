import test from "node:test";
import assert from "node:assert/strict";
import {
  library,
  identity,
  validate,
  rig,
  checkRig,
  read,
} from "../lib/v2/pack.js";
test("locked V2 revision, 20 identities, legacy aliases", () => {
  const info = validate();
  assert.equal(info.files, 1467);
  assert.equal(info.layers, 926);
  assert.equal(library().filter((x) => x.group === "Nhân vật").length, 20);
  for (const name of ["grandpa", "grandma", "child", "farmer"])
    assert.equal(identity("characters/" + name), "character/" + name);
});
test("reject unknown paths, duplicate joints, cycles and invalid pivots", () => {
  for (const f of [
    "../.env",
    "C:/secret",
    "bad.svg",
    "assets/../ASSETS.json",
    "__proto__",
  ])
    assert.throws(() => read(f));
  const r = rig("characters/grandpa", "front");
  for (const change of [
    { id: r.layers[1].id },
    { parent: r.layers[0].id },
    { pivot_rest_xy: [0, 201] },
  ]) {
    const bad = structuredClone(r);
    Object.assign(bad.layers[0], change);
    assert.throws(() => checkRig(bad));
  }
});
