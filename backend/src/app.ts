import cors from "cors";
import express from "express";
import { createUploader } from "./middleware/upload.js";
import { healthRouter } from "./routes/health.js";
import { createUploadRouter } from "./routes/upload.js";
import { createPublicationsRouter } from "./routes/publications.js";
import { createQueueRouter } from "./routes/queue.js";
import { createCredentialsRouter } from "./routes/credentials.js";
import type { JsonStore } from "./services/storage.js";
import type { QueueService } from "./services/queue.js";
import type { CredentialsService } from "./services/credentials.js";

export interface AppDeps {
  store: JsonStore;
  queue: QueueService;
  credentials: CredentialsService;
  uploadsDir: string;
  corsOrigin: string;
}

export function createApp(deps: AppDeps) {
  const app = express();
  const upload = createUploader(deps.uploadsDir);

  app.use(
    cors({
      origin: deps.corsOrigin,
    }),
  );
  app.use(express.json({ limit: "2mb" }));
  app.use("/uploads", express.static(deps.uploadsDir));

  app.use("/api/health", healthRouter);
  app.use("/api/upload", createUploadRouter(deps.store, upload));
  app.use(
    "/api/publications",
    createPublicationsRouter(deps.store, deps.queue),
  );
  app.use("/api/queue", createQueueRouter(deps.queue));
  app.use("/api/credentials", createCredentialsRouter(deps.credentials));

  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error(err);
      res.status(500).json({ error: err.message || "Erro interno" });
    },
  );

  return app;
}
