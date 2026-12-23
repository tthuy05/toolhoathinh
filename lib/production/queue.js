import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
export function transaction(db, fn) {
  if (db.isTransaction) return fn();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (e) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw e;
  }
}
// One process owns this local store. Every stage runs under the same coordinator.
export function ownerLease(db) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS coordinator(id INTEGER PRIMARY KEY CHECK(id=1),owner TEXT NOT NULL,pid INTEGER NOT NULL,heartbeat INTEGER NOT NULL)",
  );
  const token = randomUUID(),
    ttl = 30000;
  transaction(db, () => {
    const prior = db.prepare("SELECT * FROM coordinator").get();
    if (prior) {
      let alive = true;
      try {
        process.kill(prior.pid, 0);
      } catch (e) {
        if (e.code === "ESRCH") alive = false;
      }
      if (
        alive &&
        (Date.now() - prior.heartbeat < ttl || prior.pid !== process.pid)
      )
        throw Error("Thư mục dự án đang được một máy chủ khác sử dụng.");
    }
    db.prepare("INSERT OR REPLACE INTO coordinator VALUES(1,?,?,?)").run(
      token,
      process.pid,
      Date.now(),
    );
  });
  function beat() {
    if (
      db
        .prepare("UPDATE coordinator SET heartbeat=? WHERE owner=?")
        .run(Date.now(), token).changes !== 1
    )
      throw Error("Mất quyền điều phối hàng đợi.");
  }
  const timer = setInterval(beat, 5000);
  timer.unref();
  return {
    beat,
    close() {
      clearInterval(timer);
      db.prepare("DELETE FROM coordinator WHERE owner=?").run(token);
    },
  };
}
const statuses = [
  "queued",
  "running",
  "retrying",
  "interrupted",
  "pausing",
  "cancelling",
];
export const running = (j) => statuses.includes(j.status);
const iso = () => new Date().toISOString();
export function verifyFiles(j, dir) {
  const latest = j.history.find((h) => h.rev === j.rev);
  if (!latest) return false;
  const names = ["film.mp4", "storyboard.json", "timeline.json", "film.srt"];
  if (latest.qa) names.push("quality.json", "frames.jpg");
  if (latest.qa?.vtt) names.push("film.vtt");
  if (latest.qa?.visual) names.push("evidence.json", ...latest.qa.motionSheets);
  const complete = names.every((name) => {
    const info = fs.statSync(path.join(dir, name), { throwIfNoEntry: false });
    return (
      !!info?.isFile() &&
      info.size > 0 &&
      (name !== "film.mp4" || !latest.bytes || latest.bytes === info.size)
    );
  });
  if (!complete || !latest.qa?.sha256) return complete;
  const video = path.join(dir, "film.mp4");
  const fd = fs.openSync(video, "r"),
    chunk = Buffer.alloc(1024 * 1024),
    digest = createHash("sha256");
  try {
    for (let n; (n = fs.readSync(fd, chunk, 0, chunk.length, null));)
      digest.update(chunk.subarray(0, n));
  } finally {
    fs.closeSync(fd);
  }
  return digest.digest("hex") === latest.qa.sha256;
}
export function productionQueue({
  db,
  jobs,
  save,
  checkpoint,
  run,
  cancel,
  output,
  lease,
}) {
  const pending = [];
  let active,
    flag,
    order = Math.max(0, ...[...jobs.values()].map((j) => j.position || 0));
  function enqueueAll(entries, paused = false) {
    if (!entries.length || pending.length + entries.length > 600)
      throw Error("Tối đa 600 phiên bản đang chờ.");
    transaction(db, () => {
      if (new Set(entries.map((j) => j.id)).size !== entries.length)
        throw Error("Trùng mã tác vụ.");
      for (const j of entries) {
        if (pending.some((t) => t.id === j.id) || active?.id === j.id)
          throw Error("Tác vụ đã có trong hàng đợi.");
        Object.assign(j, {
          position: ++order,
          status: paused ? "paused" : j.rev > 1 ? "retrying" : "queued",
          progress: { percent: 0 },
          error: "",
          queuedAt: iso(),
        });
        save(j);
      }
    });
    for (const j of entries) {
      jobs.set(j.id, j);
      if (!paused) pending.push(j);
    }
    setImmediate(pump);
  }
  function control(j, action) {
    if (action === "resume" && j.status === "paused") {
      j.mode = "local";
      enqueueAll([j]);
      return;
    }
    if (action === "retry" && ["error", "cancelled"].includes(j.status)) {
      const next = { ...structuredClone(j), rev: j.rev + 1, mode: "local" };
      delete next.refresh;
      enqueueAll([next]);
      return;
    }
    if (action === "first" && pending.includes(j)) {
      const position = Math.min(0, pending[0]?.position ?? 0) - 1;
      j.position = position;
      save(j);
      pending.splice(pending.indexOf(j), 1);
      pending.unshift(j);
      return;
    }
    if (
      !(action === "cancel" && (running(j) || j.status === "paused")) &&
      !(action === "pause" && running(j))
    )
      throw Error("Không thể đổi trạng thái lúc này.");
    const index = pending.indexOf(j);
    if (index >= 0) pending.splice(index, 1);
    cancel(j);
    if (j === active) {
      if (j.status === "cancelling") return;
      j.status = action === "pause" ? "pausing" : "cancelling";
      Atomics.store(new Int32Array(flag), 0, 1);
    } else j.status = action === "pause" ? "paused" : "cancelled";
    save(j);
  }
  async function pump() {
    if (active || !pending.length) return;
    const j = (active = pending.shift());
    flag = new SharedArrayBuffer(4);
    const attempt = { rev: j.rev, started: iso(), id: randomUUID() };
    (j.attempts ??= []).push(attempt);
    j.attempts = j.attempts.slice(-50);
    try {
      lease.beat();
      j.status = "running";
      j.progress.stage = "Lập phân cảnh";
      save(j);
      const info = await run(j, flag, (p) => {
        if (j.status !== "running") return;
        const last = j.progress;
        j.progress = {
          ...last,
          ...p,
          percent: Math.min(p.percent ?? last.percent, 99),
        };
        if (p.key || p.stage !== last.stage || p.index !== last.index)
          checkpoint(j, {
            ...j.progress,
            key: p.key,
            attempt: attempt.id,
            updated: iso(),
          });
      });
      if (j.status === "running") {
        if (!info) throw Error("Tác vụ chưa xuất bản hoàn chỉnh.");
        const entry = { rev: j.rev, ...info };
        if (!verifyFiles({ ...j, history: [entry] }, output(j)))
          throw Error("Chưa xác minh được tệp xuất.");
        delete j.refresh;
        j.status = "done";
        j.progress.percent = 100;
        j.history.unshift(entry);
      }
    } catch (e) {
      if (j.status === "running") {
        j.status = "error";
        const remedy = {
          ENOTDIR:
            "Đường dẫn xuất bị trùng với một tệp. Đổi tên tệp trùng rồi thử lại.",
          EEXIST: "Thư mục xuất bị trùng tên. Kiểm tra đường dẫn rồi thử lại.",
          ENOSPC: "Ổ đĩa đầy. Giải phóng dung lượng rồi thử lại.",
          EPERM: "Không ghi được tệp. Kiểm tra quyền và ứng dụng đang mở tệp.",
          EACCES: "Không có quyền đọc hoặc ghi tại thư mục xuất.",
        };
        j.error = remedy[e.code] || e.message.slice(0, 400);
      }
    } finally {
      if (j.status === "pausing") j.status = "paused";
      if (j.status === "cancelling") j.status = "cancelled";
      Object.assign(attempt, { status: j.status, end: iso(), error: j.error });
      save(j);
      cancel(j);
      active = null;
      flag = null;
      setImmediate(pump);
    }
  }
  function recover() {
    transaction(db, () => {
      for (const j of jobs.values()) {
        if (j.status === "done") {
          try {
            if (verifyFiles(j, output(j))) continue;
          } catch {}
          j.status = "error";
          j.error = "Tệp xuất bị thiếu hoặc đã thay đổi. Dựng lại để phục hồi.";
          save(j);
        } else if (running(j)) {
          const last = j.attempts?.at(-1);
          if (last && !last.end)
            Object.assign(last, { status: "interrupted", end: iso() });
          if (j.status === "cancelling") j.status = "cancelled";
          else if (j.status === "pausing") j.status = "paused";
          else {
            j.mode = "local";
            if (j.status === "running") {
              j.status = "interrupted";
              const p = db
                .prepare(
                  "SELECT progress FROM job_checkpoints WHERE project=? AND rev=?",
                )
                .get(j.id, j.rev);
              if (p) j.recovered = JSON.parse(p.progress);
              j.board.warning.push(
                "Khôi phục từ cache, dùng bộ quy tắc cục bộ.",
              );
            }
            j.progress = { percent: 0, stage: "Xác minh các cảnh đã lưu" };
            j.position ??= ++order;
            pending.push(j);
          }
          save(j);
        }
      }
    });
    pending.sort((a, b) => a.position - b.position);
    setImmediate(pump);
  }
  return {
    enqueue: (j) => enqueueAll([j]),
    enqueueAll,
    control,
    recover,
    position: (j) => pending.indexOf(j) + 1,
  };
}
