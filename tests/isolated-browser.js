// Run browser tests against an empty store, even while the desktop app is open.
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
const test = process.argv[2] || "knowledge-browser";
assert.match(test, /^[a-z-]*browser$/);
const cwd = fs.mkdtempSync("data/ui-");
console.log("Test data", cwd);
fs.cpSync("web", path.join(cwd, "web"), { recursive: true });
const env = {
  ...process.env,
  STUDIO_PORT: process.env.STUDIO_TEST_PORT || "4188",
};
const server = spawn(process.execPath, [path.resolve("server.js")], {
  cwd,
  env,
  windowsHide: true,
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  const ready = await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Không thể mở máy chủ thử nghiệm");
    }),
  ]);
  assert.ok(String(ready[0]).includes("127.0.0.1:" + env.STUDIO_PORT));
  const runner = spawn(process.execPath, ["tests/" + test + ".js"], {
    env,
    windowsHide: true,
    stdio: "inherit",
  });
  const [code] = await once(runner, "exit");
  assert.equal(code, 0);
} finally {
  if (server.exitCode === null) server.kill();
}
