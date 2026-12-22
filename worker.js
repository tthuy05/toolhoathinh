import { parentPort, workerData } from "node:worker_threads";
import { render } from "./lib/render.js";
import { releaseVoice } from "./lib/piper.js";
let { o, board, dir, out, flag } = workerData;
try {
  let info = await render(
    o,
    board,
    dir,
    out,
    (p) => {
      if (Atomics.load(new Int32Array(flag), 0)) throw Error("Đã hủy");
      parentPort.postMessage({ progress: p });
    },
    workerData.refresh,
  );
  parentPort.postMessage({ info });
} catch (e) {
  parentPort.postMessage({
    error: e.message.split("\n").slice(-3).join(" ").slice(-400),
  });
} finally {
  await releaseVoice();
}
