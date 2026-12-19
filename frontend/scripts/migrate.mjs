import { readFile, readdir } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL?.trim();
if (!url) process.exit(0);
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url,
});
await client.connect();
try {
  await client.query("SET lock_timeout = '60s'");
  await client.query("SELECT pg_advisory_lock(7272741)");
  await client.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())",
  );
  const done = new Set(
    (await client.query("SELECT name FROM schema_migrations")).rows.map(
      (row) => row.name,
    ),
  );
  for (const file of (await readdir("migrations")).sort()) {
    if (!file.endsWith(".sql") || done.has(file)) continue;
    await client.query("BEGIN");
    try {
      await client.query(await readFile(`migrations/${file}`, "utf8"));
      await client.query("INSERT INTO schema_migrations(name) VALUES ($1)", [
        file,
      ]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
} finally {
  await client.end();
}
