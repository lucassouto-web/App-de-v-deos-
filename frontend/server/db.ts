import { readdir, readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const cache = globalThis as typeof globalThis & {
  pool?: pg.Pool;
  local?: Promise<PGlite>;
};

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const url = process.env.DATABASE_URL?.trim();
  if (url) {
    cache.pool ??= new pg.Pool({ connectionString: url, max: 5 });
    return (await cache.pool.query(text, params)).rows as T[];
  }
  if (process.env.CURSOR_APP_ID || process.env.VERCEL) {
    throw new Error("Banco indisponível.");
  }
  cache.local ??= startLocal().catch((error) => {
    cache.local = undefined;
    throw error;
  });
  return (await (await cache.local).query<T>(text, params)).rows;
}

async function startLocal() {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(
    process.env.NODE_ENV === "test" ? undefined : ".pglite",
  );
  const dir = new URL("../migrations/", import.meta.url);
  try {
    await db.exec(
      "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)",
    );
    const done = new Set(
      (
        await db.query<{ name: string }>("SELECT name FROM schema_migrations")
      ).rows.map((r) => r.name),
    );
    for (const file of (await readdir(dir)).sort()) {
      if (!file.endsWith(".sql") || done.has(file)) continue;
      const migration = await readFile(new URL(file, dir), "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migration);
        await tx.query("INSERT INTO schema_migrations VALUES ($1)", [file]);
      });
    }
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
