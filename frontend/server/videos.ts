import { randomUUID } from "node:crypto";
import { z } from "zod";
import { sql } from "./db.js";
import { InputError } from "./accounts.js";
import { readBody } from "./body.js";
import { imageLimit } from "../src/types.js";

const limit = 3 * 1024 * 1024;
const quota = 12;
// Control and bidirectional override characters can disguise a file name
// (for example "clip\u202Egnp.mp4") in the history and the default title.
const unsafe = /[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;
const metadata = z.object({
  originalName: z
    .string()
    .transform((name) => name.replace(unsafe, "").trim())
    .pipe(z.string().min(1).max(255)),
  size: z
    .number()
    .int()
    .min(12)
    .max(64 * 1024 * 1024),
  mimeType: z.enum(["video/mp4", "video/quicktime", "image/jpeg", "image/png"]),
});

export async function cleanup(owner: string) {
  await sql(`DELETE FROM videos WHERE owner=$1 AND expires_at < now()`, [
    owner,
  ]);
}

export async function createVideo(owner: string, body: unknown) {
  const video = metadata.parse(body);
  if (video.mimeType.startsWith("image/") && video.size > imageLimit)
    throw new InputError("Selecione uma imagem de até 10 MB.");
  await cleanup(owner);
  const id = randomUUID();
  // The unique (owner, slot) index makes the quota hold under concurrent
  // requests; a count check alone would let parallel uploads exceed it.
  const rows = await sql(
    `INSERT INTO videos(owner,id,filename,mime,size,slot)
    SELECT $1,$2,$3,$4,$5,s FROM generate_series(0,${quota - 1}) s
    WHERE s NOT IN (SELECT slot FROM videos WHERE owner=$1)
    ORDER BY s LIMIT 1
    ON CONFLICT DO NOTHING RETURNING id`,
    [owner, id, video.originalName, video.mimeType, video.size],
  );
  if (!rows.length)
    throw new InputError(
      "Limite de arquivos em espera. Remova um agendamento ou aguarde.",
    );
  return { id, ...video };
}

export async function appendPart(
  owner: string,
  query: URLSearchParams,
  request: Request,
) {
  const id = z.uuid().parse(query.get("id"));
  const offset = z.coerce
    .number()
    .int()
    .nonnegative()
    .max(64 * 1024 * 1024)
    .parse(query.get("offset"));
  const bytes = await readBody(request, limit, "Parte muito grande.");
  const length = bytes.length;
  if (!length) throw new InputError("Parte vazia.");
  if (!offset) {
    const [file] = await sql<{ mime: string }>(
      "SELECT mime FROM videos WHERE owner=$1 AND id=$2",
      [owner, id],
    );
    const valid =
      file?.mime === "image/png"
        ? bytes.length >= 33 &&
          bytes.toString("hex", 0, 8) === "89504e470d0a1a0a" &&
          bytes.toString("latin1", 12, 16) === "IHDR"
        : file?.mime === "image/jpeg"
          ? bytes.toString("hex", 0, 3) === "ffd8ff"
          : bytes.toString("latin1", 4, 8) === "ftyp";
    if (!valid)
      throw new InputError(
        "O conteúdo do arquivo não corresponde ao formato selecionado.",
      );
  }
  const rows = await sql(
    `WITH part AS (
      UPDATE videos SET received=received+$4 WHERE owner=$1 AND id=$2 AND received=$3
      AND expires_at>now() AND $4=LEAST(size-received,${limit}) AND received<size
      RETURNING id
    ) INSERT INTO video_parts(owner,video_id,position,bytes)
    SELECT $1,id,$3,$5 FROM part RETURNING position`,
    [owner, id, offset, length, bytes],
  );
  if (!rows.length)
    throw new InputError(
      "Envio incompleto ou fora de ordem. Selecione o arquivo novamente.",
    );
}

// Lets the browser resume after a part whose response was lost.
export async function uploadStatus(owner: string, query: URLSearchParams) {
  const [video] = await sql<{ received: number; size: number }>(
    "SELECT received,size FROM videos WHERE owner=$1 AND id=$2 AND expires_at>now()",
    [owner, z.uuid().parse(query.get("id"))],
  );
  if (!video)
    throw new InputError(
      "Envio expirado ou removido. Selecione o arquivo novamente.",
    );
  return { received: video.received, size: video.size };
}

// Frees the slot of an upload that was abandoned or replaced. Queued videos are
// removed only through the queue.
export async function discardVideo(owner: string, query: URLSearchParams) {
  await sql(
    `DELETE FROM videos v WHERE owner=$1 AND id=$2 AND NOT EXISTS (
      SELECT 1 FROM publications p WHERE p.owner=$1 AND p.video_id=v.id)`,
    [owner, z.uuid().parse(query.get("id"))],
  );
}

export async function readVideo(owner: string, id: string) {
  const [video] = await sql<{ mime: string; size: number }>(
    "SELECT mime,size FROM videos WHERE owner=$1 AND id=$2 AND received=size",
    [owner, id],
  );
  if (!video) throw new InputError("Arquivo indisponível. Faça um novo envio.");
  const parts = await sql<{ bytes: Uint8Array }>(
    "SELECT bytes FROM video_parts WHERE owner=$1 AND video_id=$2 ORDER BY position",
    [owner, id],
  );
  const bytes = Buffer.concat(parts.map((p) => p.bytes));
  if (bytes.length !== video.size) throw new InputError("Envio incompleto.");
  return { mime: video.mime, bytes };
}
