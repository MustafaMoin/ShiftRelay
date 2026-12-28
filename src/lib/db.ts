import { createClient, type Client, type InArgs, type Row } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { env } from "./env";

let clientInstance: Client | null = null;
let migratedUrl: string | null = null;
let readyUrl: string | null = null;
let seedPromise: Promise<void> | null = null;

function resolveDbUrl(): string {
  const raw = env.databaseUrl;
  if (raw.startsWith("file:")) {
    const filePart = raw.slice(5);
    const abs = path.isAbsolute(filePart) ? filePart : path.resolve(process.cwd(), filePart);
    const dir = path.dirname(abs);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return `file:${abs.replace(/\\/g, "/")}`;
  }
  return raw;
}

export function getDb(): Client {
  const url = resolveDbUrl();
  if (!clientInstance || migratedUrl !== url) {
    clientInstance = createClient({
      url,
      authToken: env.databaseAuthToken,
    });
    migratedUrl = url;
    readyUrl = null;
  }
  return clientInstance;
}

export async function ensureDbReady(): Promise<Client> {
  const db = getDb();
  const url = migratedUrl ?? "";
  if (readyUrl === url) {
    return db;
  }

  await db.execute("PRAGMA foreign_keys = ON;").catch(() => {});
  const check = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='schema_migrations'"
  );
  if (check.rows.length === 0) {
    await runMigrations(db);
  }

  // Mark ready before optional seed to avoid re-entrant recursion when seedDatabase() calls queryOne/executeSql
  readyUrl = url;

  if (env.autoSeedEmptyDb && !seedPromise) {
    seedPromise = (async () => {
      try {
        const orgCheck = await db.execute(
          "SELECT id FROM organizations WHERE slug = 'palm-house' LIMIT 1"
        );
        if (orgCheck.rows.length === 0) {
          const { seedDatabase } = await import("../../database/seeds/seed-data");
          await seedDatabase();
        }
      } catch (err) {
        readyUrl = null;
        throw err;
      } finally {
        seedPromise = null;
      }
    })();
    await seedPromise;
  } else if (seedPromise) {
    await seedPromise;
  }

  return db;
}

export async function runMigrations(db?: Client): Promise<{ applied: string[] }> {
  const target = db ?? getDb();
  await target.execute("PRAGMA foreign_keys = ON;");
  await target.execute(
    `CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL)`
  );

  const migrationsDir = path.resolve(process.cwd(), "database", "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const existingRes = await target.execute("SELECT version FROM schema_migrations");
  const existing = new Set(existingRes.rows.map((r) => String(r.version)));
  const applied: string[] = [];

  for (const file of files) {
    if (existing.has(file)) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
    await target.executeMultiple(sql);
    await target.execute({
      sql: "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
      args: [file, new Date().toISOString()],
    });
    applied.push(file);
  }
  return { applied };
}

export async function queryAll<T = Record<string, unknown>>(
  sql: string,
  args: InArgs = []
): Promise<T[]> {
  const db = await ensureDbReady();
  const res = await db.execute({ sql, args });
  return res.rows.map((r) => rowToObject<T>(r));
}

export async function queryOne<T = Record<string, unknown>>(
  sql: string,
  args: InArgs = []
): Promise<T | null> {
  const db = await ensureDbReady();
  const res = await db.execute({ sql, args });
  const row = res.rows[0];
  return row ? rowToObject<T>(row) : null;
}

export async function executeSql(sql: string, args: InArgs = []): Promise<{ rowsAffected: number }> {
  const db = await ensureDbReady();
  const res = await db.execute({ sql, args });
  return { rowsAffected: res.rowsAffected };
}

function rowToObject<T>(row: Row): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (typeof v === "bigint") {
      out[k] = Number(v);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

export async function resetDbClientForTests(): Promise<void> {
  if (clientInstance) {
    clientInstance.close();
  }
  clientInstance = null;
  migratedUrl = null;
  readyUrl = null;
  seedPromise = null;
}
