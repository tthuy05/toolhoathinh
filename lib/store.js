import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
export function openStore(file, catalog) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=2500;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, body TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE, title TEXT, updated TEXT, status TEXT);
CREATE INDEX IF NOT EXISTS project_status ON projects(status,updated);
CREATE TABLE IF NOT EXISTS project_revisions(project TEXT REFERENCES jobs(id) ON DELETE CASCADE, rev INTEGER, plan TEXT, PRIMARY KEY(project,rev));
CREATE TABLE IF NOT EXISTS job_checkpoints(project TEXT REFERENCES jobs(id) ON DELETE CASCADE, rev INTEGER, progress TEXT, PRIMARY KEY(project,rev));
CREATE TABLE IF NOT EXISTS exports(project TEXT REFERENCES jobs(id) ON DELETE CASCADE, rev INTEGER, info TEXT, PRIMARY KEY(project,rev));
CREATE TABLE IF NOT EXISTS api_usage(project TEXT REFERENCES jobs(id) ON DELETE CASCADE, seq INTEGER, usage TEXT, PRIMARY KEY(project,seq));
CREATE TABLE IF NOT EXISTS settings(id TEXT PRIMARY KEY, options TEXT);
CREATE TABLE IF NOT EXISTS cache_entries(project TEXT REFERENCES jobs(id) ON DELETE CASCADE, hash TEXT, frames INTEGER, PRIMARY KEY(project,hash));
CREATE TABLE IF NOT EXISTS assets(kind TEXT, id TEXT, PRIMARY KEY(kind,id));
CREATE TABLE IF NOT EXISTS asset_variants(project TEXT REFERENCES jobs(id) ON DELETE CASCADE, actor TEXT, recipe INTEGER, role TEXT, PRIMARY KEY(project,actor));
CREATE TABLE IF NOT EXISTS stage_events(project TEXT REFERENCES jobs(id) ON DELETE CASCADE,rev INTEGER,attempt TEXT,stage TEXT,shot INTEGER,body TEXT, PRIMARY KEY(project,rev,attempt,stage,shot));
PRAGMA user_version=2;`);
  const run = (sql, ...values) => db.prepare(sql).run(...values);
  for (let [k, values] of Object.entries(catalog))
    for (let id of values)
      if (id) run("INSERT OR IGNORE INTO assets VALUES(?,?)", k, id);
  function save(j) {
    const own = !db.isTransaction;
    if (own) db.exec("BEGIN IMMEDIATE");
    try {
      run(
        "INSERT INTO jobs VALUES(?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body",
        j.id,
        JSON.stringify(j),
      );
      run(
        "INSERT OR REPLACE INTO projects VALUES(?,?,?,?)",
        j.id,
        j.o.title,
        new Date().toISOString(),
        j.status,
      );
      run(
        "INSERT OR REPLACE INTO project_revisions VALUES(?,?,?)",
        j.id,
        j.rev,
        JSON.stringify(j.board),
      );
      run(
        "INSERT OR REPLACE INTO job_checkpoints VALUES(?,?,?)",
        j.id,
        j.rev,
        JSON.stringify(j.progress),
      );
      for (let a of j.board.actors)
        run(
          "INSERT OR REPLACE INTO asset_variants VALUES(?,?,?,?)",
          j.id,
          a.id,
          a.recipe,
          a.role,
        );
      for (let e of j.history)
        run(
          "INSERT OR IGNORE INTO exports VALUES(?,?,?)",
          j.id,
          e.rev,
          JSON.stringify(e),
        );
      run("DELETE FROM api_usage WHERE project=?", j.id);
      j.usage.forEach((u, i) =>
        run("INSERT INTO api_usage VALUES(?,?,?)", j.id, i, JSON.stringify(u)),
      );
      if (own) db.exec("COMMIT");
    } catch (e) {
      if (own) db.exec("ROLLBACK");
      throw e;
    }
  }
  function checkpoint(j, p) {
    db.exec("BEGIN IMMEDIATE");
    try {
      run(
        "INSERT OR REPLACE INTO stage_events VALUES(?,?,?,?,?,?)",
        j.id,
        j.rev,
        p.attempt || "legacy",
        p.stage || "",
        p.index ?? 0,
        JSON.stringify(p),
      );
      run(
        "INSERT OR REPLACE INTO job_checkpoints VALUES(?,?,?)",
        j.id,
        j.rev,
        JSON.stringify(p),
      );
      if (p.key)
        run(
          "INSERT OR REPLACE INTO cache_entries VALUES(?,?,?)",
          j.id,
          p.key,
          p.frames,
        );
      db.exec("COMMIT");
    } catch (e) {
      if (db.isTransaction) db.exec("ROLLBACK");
      throw e;
    }
    let log = path.join(path.dirname(file), "render.log");
    if (fs.existsSync(log) && fs.statSync(log).size > 1e6)
      fs.renameSync(log, log + ".1");
    fs.appendFileSync(
      log,
      JSON.stringify({
        at: new Date().toISOString(),
        project: j.id,
        rev: j.rev,
        ...p,
      }) + "\n",
    );
  }
  return { db, save, checkpoint };
}
