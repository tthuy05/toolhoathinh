import { spawn } from "node:child_process";
import { diagnose } from "./doctor.js";
const port = Number(process.env.STUDIO_PORT || 4173);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error("STUDIO_PORT 1024–65535");
const url = "http://127.0.0.1:" + port;
async function ready() {
  try {
    let r = await fetch(url + "/api/config", {
      redirect: "error",
      signal: AbortSignal.timeout(2000),
    });
    return (await r.json()).catalog.style.includes("vietnamese_story");
  } catch {
    return false;
  }
}
function open() {
  console.log(url);
  if (!process.env.STUDIO_NO_BROWSER)
    spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], {
      windowsHide: true,
    }).on("error", () => console.log("Mở địa chỉ trên trong trình duyệt."));
}
if (await ready()) open();
else {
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
    if (await ready()) open();
  });
  server.on("exit", (code) => {
    if (code) {
      console.error("Kiểm tra cổng STUDIO_PORT và chạy doctor.bat");
      process.exitCode = code;
    }
  });
  process.on("SIGINT", () => server.kill());
}
