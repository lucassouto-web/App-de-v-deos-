import multer from "multer";
import path from "node:path";
import { nanoid } from "nanoid";
import type { Request } from "express";

const ALLOWED = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-msvideo",
]);

export function createUploader(uploadsDir: string) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || ".mp4";
      cb(null, `${Date.now()}_${nanoid(8)}${ext}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: 512 * 1024 * 1024 }, // 512 MB
    fileFilter: (_req: Request, file, cb) => {
      if (!ALLOWED.has(file.mimetype)) {
        cb(
          new Error(
            "Formato não suportado. Use MP4, MOV, WebM ou AVI.",
          ),
        );
        return;
      }
      cb(null, true);
    },
  });
}
