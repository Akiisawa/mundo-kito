import { createHash } from "node:crypto";
import { mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Pool, type PoolClient } from "pg";
import { hashPassword } from "../modules/admin/password";

export interface Executor {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}

interface Database extends Executor {
  transaction<T>(work: (connection: Executor) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

function postgresConnection(client: Pool | PoolClient): Executor {
  return {
    async query<T>(sql: string, params: unknown[] = []) {
      const result = await client.query(sql, params);
      // Migrations can contain multiple statements in a single transaction.
      return (Array.isArray(result) ? result.at(-1)?.rows || [] : result.rows) as T[];
    },
  };
}

function postgres(url: string): Database {
  const pool = new Pool({ connectionString: url, max: 8, connectionTimeoutMillis: 10000 });
  return {
    ...postgresConnection(pool),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await work(postgresConnection(client));
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

type EmbeddedConnection = Pick<PGlite, "query" | "exec">;
function embeddedConnection(client: EmbeddedConnection): Executor {
  return {
    async query<T>(sql: string, params: unknown[] = []) {
      if (!params.length) {
        const result = await client.exec(sql);
        return (result.at(-1)?.rows ?? []) as T[];
      }
      const result = await client.query<T>(sql, params);
      return result.rows;
    },
  };
}

async function embedded(): Promise<Database> {
  const dir = process.env.KITO_DATA_DIR || path.resolve(".data", "postgres");
  if (dir !== "memory://") await mkdir(dir, { recursive: true });
  const db = new PGlite(dir);
  await db.waitReady;
  return {
    ...embeddedConnection(db),
    transaction: (work) => db.transaction((tx) => work(embeddedConnection(tx))),
    close: () => db.close(),
  };
}

const root = path.resolve(process.cwd(), "prisma");
async function applyMigrations(database: Database, remote: boolean) {
  const directories = (await readdir(path.join(root, "migrations"), { withFileTypes: true }))
    .filter((entry) => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name));
  await database.transaction(async (tx) => {
    if (remote) await tx.query("SELECT pg_advisory_xact_lock(1453416112)");
    await tx.query("CREATE TABLE IF NOT EXISTS kito_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())");
    const applied = new Map((await tx.query<{ name: string; checksum: string }>(
      "SELECT name,checksum FROM kito_migrations",
    )).map((entry) => [entry.name, entry.checksum]));
    for (const entry of directories) {
      const sql = await readFile(path.join(root, "migrations", entry.name, "migration.sql"), "utf8");
      const checksum = createHash("sha256").update(sql).digest("hex");
      if (applied.has(entry.name)) {
        if (applied.get(entry.name) !== checksum) throw new Error("Migração já aplicada foi alterada: " + entry.name);
        continue;
      }
      await tx.query(sql);
      await tx.query("INSERT INTO kito_migrations(name,checksum) VALUES($1,$2)", [entry.name, checksum]);
    }
  });
}

async function ensureDefaultAdmin(database: Database) {
  if (process.env.KITO_DEFAULT_ADMIN === "false") return;
  const passwordHash = await hashPassword("admin");
  await database.transaction(async (tx) => {
    if (process.env.DATABASE_URL) await tx.query("SELECT pg_advisory_xact_lock(1453416112)");
    const inserted = await tx.query("INSERT INTO kito_seeds(key) VALUES ('default-admin-v1') ON CONFLICT DO NOTHING RETURNING key");
    if (!inserted.length) return;
    const existing = await tx.query<{ n: number }>("SELECT count(*)::int AS n FROM users");
    if (existing[0]?.n > 0) return;
    const [user] = await tx.query<{ id: string }>(
      "INSERT INTO users(email,password_hash) VALUES ('admin',$1) ON CONFLICT(email) DO NOTHING RETURNING id",
      [passwordHash]
    );
    if (user) {
      await tx.query("INSERT INTO user_roles(user_id,role_id) VALUES ($1,'owner') ON CONFLICT DO NOTHING", [user.id]);
      await tx.query("INSERT INTO audit_log(action,resource,resource_id) VALUES ('criar-acesso','users',$1)", [user.id]);
    }
  });
}

async function seed(database: Database) {
  const sql = await readFile(path.join(root, "seed.sql"), "utf8");
  const variantsSql = await readFile(path.join(root, "seed-variants.sql"), "utf8");
  await database.transaction(async tx => {
    if (process.env.DATABASE_URL) await tx.query("SELECT pg_advisory_xact_lock(1453416112)");
    // This ledger prevents restarts and retries from resurrecting deleted demonstration records.
    const inserted = await tx.query("INSERT INTO kito_seeds(key) VALUES ('showcase-v1') ON CONFLICT DO NOTHING RETURNING key");
    if (inserted.length) await tx.query(sql);
    const insertedVariants = await tx.query("INSERT INTO kito_seeds(key) VALUES ('showcase-v3-variant-photos') ON CONFLICT DO NOTHING RETURNING key");
    if (insertedVariants.length) await tx.query(variantsSql);
  });
  await ensureDefaultAdmin(database);
}

const shared = globalThis as typeof globalThis & { __kitoDatabase?: Promise<Database> };
async function openDatabase() {
  if (process.env.DATABASE_URL) return postgres(process.env.DATABASE_URL);
  const db = await embedded();
  try {
    await applyMigrations(db, false);
    if (process.env.KITO_DEMO_SEED !== "false") await seed(db);
    else await ensureDefaultAdmin(db);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
function getDatabase(): Promise<Database> {
  return shared.__kitoDatabase ??= openDatabase().catch((error: unknown) => {
    delete shared.__kitoDatabase;
    throw error;
  });
}
export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await getDatabase()).query<T>(sql, params);
}
export async function transaction<T>(work: (connection: Executor) => Promise<T>): Promise<T> {
  return (await getDatabase()).transaction(work);
}
export async function migrateDatabase() {
  await applyMigrations(await getDatabase(), Boolean(process.env.DATABASE_URL));
}
export async function seedDatabase() {
  await seed(await getDatabase());
}
export async function closeDatabase() {
  const pending = shared.__kitoDatabase;
  delete shared.__kitoDatabase;
  if (pending) await (await pending).close();
}
