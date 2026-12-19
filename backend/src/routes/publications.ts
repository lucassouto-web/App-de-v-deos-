import { Router } from "express";
import { z } from "zod";
import type { JsonStore } from "../services/storage.js";
import type { QueueService } from "../services/queue.js";

const createSchema = z.object({
  videoId: z.string().min(1),
  title: z.string().default(""),
  caption: z.string().default(""),
  networks: z
    .array(z.enum(["youtube", "instagram", "tiktok"]))
    .min(1, "Selecione ao menos uma rede"),
  scheduledAt: z.string().datetime().nullable().optional(),
});

export function createPublicationsRouter(
  store: JsonStore,
  queue: QueueService,
) {
  const router = Router();

  router.get("/", async (_req, res) => {
    const items = await store.listPublications();
    res.json(items);
  });

  router.get("/:id", async (req, res) => {
    const item = await store.getPublication(req.params.id);
    if (!item) {
      res.status(404).json({ error: "Publicação não encontrada" });
      return;
    }
    res.json(item);
  });

  router.post("/", async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    try {
      const publication = await queue.enqueue(parsed.data);
      res.status(201).json(publication);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao publicar";
      res.status(400).json({ error: message });
    }
  });

  return router;
}
