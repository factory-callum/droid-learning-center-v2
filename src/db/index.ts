import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "path";
import * as schema from "./schema";

const DB_PATH = path.join(process.cwd(), "data", "learning-center.db");

function createDatabase() {
  const sqlite = new Database(DB_PATH);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  return drizzle(sqlite, { schema });
}

declare const globalThis: {
  __db: ReturnType<typeof createDatabase> | undefined;
} & typeof global;

export const db = globalThis.__db ?? createDatabase();

if (process.env.NODE_ENV !== "production") {
  globalThis.__db = db;
}
