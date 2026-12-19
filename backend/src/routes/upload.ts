import { Router } from "express";
import { nanoid } from "nanoid";
import type { JsonStore } from "../services/storage.js";
import type { createUploader } from "../middleware/upload.js";

type Uploader = ReturnType<typeof createUploader>;

export function createUploadRouter(store: JsonStore, upload: Uploader) {
  const router = Router();

  router.post("/", upload.single("video"), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: "Envie um arquivo no campo 'video'." });
        return;
      }

      const video = await store.addVideo({
        id: nanoid(12),
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        path: req.file.path,
        url: `/uploads/${req.file.filename}`,
        createdAt: new Date().toISOString(),
      });

      res.status(201).json(video);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Falha no upload";
      res.status(500).json({ error: message });
    }
  });

  return router;
}
