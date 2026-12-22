import { spawn } from "node:child_process";
import { diagnose } from "./doctor.js";
const port = Number(process.env.STUDIO_PORT || 4173);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error("STUDIO_PORT 1024–65535");
let url = "http://127.0.0.1:" + port;
async function studio(address) {
  try {
    let r = await fetch(address + "/api/config", {
      redirect: "error",
      signal: AbortSignal.timeout(2000),
    });
    const c = await r.json();
    if (!c.catalog?.style?.includes("viet_v2") || !c.voiceLabels) return 0;
    return c.knowledgeVersion >= 3 || c.examples?.length >= 8 ? 3 : 2;
  } catch {
    return 0;
  }
}
function open() {
  console.log(url);
  if (!process.env.STUDIO_NO_BROWSER)
    spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], {
      windowsHide: true,
    }).on("error", () => console.log("Mở địa chỉ trên trong trình duyệt."));
}
// Prefer a running knowledge server when an older studio still owns the default port.
const current = await studio(url);
const alternate = "http://127.0.0.1:4174";
if (current === 3) open();
else if (!process.env.STUDIO_PORT && (await studio(alternate)) === 3) {
  url = alternate;
  open();
} else if (current === 2) {
  console.error(
    "Máy chủ đang chạy bản cũ. Dừng bản cũ trước khi mở lại Mây Studio.",
  );
  process.exitCode = 1;
} else {
  let { errors } = diagnose();
  if (errors.length) {
    console.error(errors);
    process.exit(1);
  }
  let server = spawn(process.execPath, ["server.js"], {
    stdio: ["inherit", "pipe", "inherit"],
    windowsHide: true,
  });
  server.stdout.once("data", async () => {
    if ((await studio(url)) === 3) open();
  });
  server.on("exit", (code) => {
    if (code) {
      console.error("Kiểm tra cổng STUDIO_PORT và chạy doctor.bat");
      process.exitCode = code;
    }
  });
  process.on("SIGINT", () => server.kill());
}
