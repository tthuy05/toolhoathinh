import {
  localFile,
  limits,
  build,
  workspaceId,
} from "../lib/production/desktop.js";
import assert from "node:assert/strict";
import test from "node:test";
test("launcher compares canonical data directories without exposing paths", () => {
  assert.match(workspaceId("."), /^[a-f0-9]{24}$/);
  assert.equal(workspaceId("."), workspaceId("web/.."));
  assert.notEqual(workspaceId("lib"), workspaceId("web"));
});
test("local exports reject path components and arbitrary directories", () => {
  assert.match(build, /^[a-f0-9]{16}$/);
  for (const name of [
    "..",
    "foo/bar",
    "foo\\bar",
    "C:alt",
    "foo:stream",
    "fixtures",
  ])
    assert.throws(() => localFile(".", name));
  assert.ok(localFile("fixtures", "knowledge", "A.txt").endsWith("A.txt"));
});
test("local guard limits writes independently of playback", () => {
  let time = 20;
  const middleware = limits(() => time);
  let status = 200;
  const r = {
    status(n) {
      status = n;
      return this;
    },
    json() {},
  };
  function call(method, path) {
    middleware({ method, path }, r, () => (status = 200));
    return status;
  }
  for (let i = 0; i < 50; i++) assert.equal(call("POST", "/api/voice"), 200);
  assert.equal(call("POST", "/api/voice"), 429);
  for (let i = 0; i < 40; i++)
    assert.equal(call("POST", "/api/storyboard"), 200);
  assert.equal(call("POST", "/api/storyboard"), 429);
  assert.equal(call("POST", "/api/jobs"), 200);
  assert.equal(call("GET", "/file/movie"), 200);
  time += 60000;
  assert.equal(call("POST", "/api/voice"), 200);
});
