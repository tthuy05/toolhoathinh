import { spawn } from "node:child_process";
import { once } from "node:events";
import { diagnose } from "./doctor.js";
import { version, build, workspaceId } from "./lib/production/desktop.js";
const port = Number(process.env.STUDIO_PORT || 4173);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error("STUDIO_PORT 1024–65535");
const address = (p) => "http://127.0.0.1:" + p;
async function studio(p) {
  try {
    const r = await fetch(address(p) + "/api/config", {
      redirect: "error",
      signal: AbortSignal.timeout(3500),
    });
    const c = await r.json();
    if (!c.catalog?.style?.includes("viet_v2") || !c.voiceLabels) return "busy";
    if (c.workspace && c.workspace !== workspaceId()) return "busy";
    return c.workspace && c.version === version && c.build === build
      ? "current"
      : "old";
  } catch (e) {
    return e.cause?.code === "ECONNREFUSED" ? "free" : "busy";
  }
}
function open(p) {
  const url = address(p);
  console.log("Mây Studio " + version + " · " + url);
  if (!process.env.STUDIO_NO_BROWSER)
    spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], {
      windowsHide: true,
    }).on("error", () => console.log("Mở địa chỉ trên trong trình duyệt."));
}
async function main() {
  const ports = process.env.STUDIO_PORT ? [port] : [4173, 4174, 4175];
  const status = await Promise.all(ports.map(studio));
  if (status.includes("current")) return open(ports[status.indexOf("current")]);
  if (status.includes("old"))
    throw Error(
      "Bản trước còn đang mở. Để giữ dữ liệu, chờ dựng xong rồi nhấn Ctrl+C trong cửa sổ máy chủ cũ và mở lại start.bat.",
    );
  const p = ports[status.indexOf("free")];
  if (!p)
    throw Error("Cổng đang được sử dụng. Đặt STUDIO_PORT khác rồi mở lại.");
  const d = diagnose();
  if (d.errors.length) throw Error(d.errors.join(" · "));
  process.env.STUDIO_PORT = String(p);
  const { server } = await import("./server.js");
  if (!server.listening) await once(server, "listening");
  if ((await studio(p)) !== "current") {
    server.close();
    throw Error("Chưa xác nhận được phiên bản. Chạy doctor.bat.");
  }
  open(p);
}
try {
  await main();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
