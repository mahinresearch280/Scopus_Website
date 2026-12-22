import Database from "better-sqlite3";
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

/** Build an empty database from the real migration files, so tests also prove the migrations work. */
export function createDatabase(file: string) {
  mkdirSync(path.dirname(file), { recursive: true });
  for (const suffix of ["", "-journal", "-wal", "-shm"]) rmSync(file + suffix, { force: true });
  const db = new Database(file);
  const dir = path.resolve("prisma/migrations");
  for (const name of readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
    db.exec(readFileSync(path.join(dir, name, "migration.sql"), "utf8"));
  }
  db.close();
}
