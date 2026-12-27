import { parentPort, workerData } from "node:worker_threads";
import { storyboard } from "./lib/production/storyboard.js";

try {
  parentPort.postMessage(await storyboard(workerData));
} catch (e) {
  parentPort.postMessage({ error: e.message.slice(0, 280) });
}
