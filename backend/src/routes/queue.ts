import { Router } from "express";
import type { QueueService } from "../services/queue.js";

export function createQueueRouter(queue: QueueService) {
  const router = Router();

  router.get("/", async (_req, res) => {
    const items = await queue.listQueue();
    res.json(items);
  });

  router.delete("/:id", async (req, res) => {
    try {
      const ok = await queue.remove(req.params.id);
      if (!ok) {
        res.status(404).json({ error: "Item não encontrado na fila" });
        return;
      }
      res.status(204).end();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao remover";
      res.status(400).json({ error: message });
    }
  });

  return router;
}
