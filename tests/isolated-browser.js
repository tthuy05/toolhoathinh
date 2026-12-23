// Run browser tests against an empty store, even while the desktop app is open.
import { pathToFileURL } from "node:url";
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
  STUDIO_TEST_CWD: cwd,
  OPENAI_API_KEY: "",
  STUDIO_MOCK_PROVIDER: test === "provider-browser" ? "1" : "0",
  STUDIO_PORT: process.env.STUDIO_TEST_PORT || "4188",
};
const server = spawn(
  process.execPath,
  [
    "--import",
    pathToFileURL(path.resolve("tests/server-offline.js")).href,
    path.resolve("server.js"),
  ],
  {
    cwd,
    env,
    windowsHide: true,
    stdio: ["ignore", "pipe", "inherit"],
  },
);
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
  const record = path.join(cwd, "requests.log");
  const calls = fs.existsSync(record) ? fs.readFileSync(record, "utf8") : "";
  assert.equal(calls, test === "provider-browser" ? "mock\n" : "");
  console.log("Server fetch audit", calls.trim() || 0);
} finally {
  if (server.exitCode === null) server.kill();
}
