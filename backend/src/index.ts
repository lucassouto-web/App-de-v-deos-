import "dotenv/config";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { CredentialsService } from "./services/credentials.js";
import { PublisherService } from "./services/publisher.js";
import { QueueService } from "./services/queue.js";
import { JsonStore } from "./services/storage.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || "0.0.0.0";
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";
const DATA_DIR = path.resolve(root, process.env.DATA_DIR || "./data");
const UPLOADS_DIR = path.resolve(root, process.env.UPLOADS_DIR || "./uploads");

async function main() {
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(UPLOADS_DIR, { recursive: true });

  const store = new JsonStore(DATA_DIR);
  const credentials = new CredentialsService(DATA_DIR);
  await store.ensure();
  await credentials.ensure();

  const publisher = new PublisherService(store, credentials);
  const queue = new QueueService(store, publisher);

  const app = createApp({
    store,
    queue,
    credentials,
    uploadsDir: UPLOADS_DIR,
    corsOrigin: CORS_ORIGIN,
  });

  // Worker simples de agendamento (a cada 30s)
  setInterval(() => {
    publisher.tickScheduled().catch((err) => {
      console.error("Falha no tick de agendamento:", err);
    });
  }, 30_000);

  app.listen(PORT, HOST, () => {
    console.log(`API video-publisher em http://${HOST}:${PORT}`);
    console.log(`Uploads: ${UPLOADS_DIR}`);
    console.log(`Dados:   ${DATA_DIR}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
