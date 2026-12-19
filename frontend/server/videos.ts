import { randomUUID } from "node:crypto";
import { z } from "zod";
import { sql } from "./db.ts";
import { InputError } from "./accounts.ts";

const limit = 3 * 1024 * 1024;
const metadata = z.object({
  originalName: z.string().trim().min(1).max(255),
  size: z
    .number()
    .int()
    .min(12)
    .max(64 * 1024 * 1024),
  mimeType: z.enum(["video/mp4", "video/quicktime"]),
});

export async function cleanup(owner: string) {
  await sql(`DELETE FROM videos WHERE owner=$1 AND expires_at < now()`, [
    owner,
  ]);
}

export async function createVideo(owner: string, body: unknown) {
  const video = metadata.parse(body);
  await cleanup(owner);
  const id = randomUUID();
  const rows = await sql(
    `INSERT INTO videos(owner,id,filename,mime,size)
    SELECT $1,$2,$3,$4,$5 WHERE (SELECT count(*) FROM videos WHERE owner=$1)<12
    RETURNING id`,
    [owner, id, video.originalName, video.mimeType, video.size],
  );
  if (!rows.length)
    throw new InputError(
      "Limite de vídeos em espera. Remova um agendamento ou aguarde.",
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
  if (Number(request.headers.get("content-length")) > limit)
    throw new InputError("Parte muito grande.");
  const reader = request.body?.getReader();
  if (!reader) throw new InputError("Parte vazia.");
  const blocks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await reader.cancel();
      throw new InputError("Parte muito grande.");
    }
    blocks.push(value);
  }
  const bytes = Buffer.concat(blocks);
  if (!offset && bytes.toString("ascii", 4, 8) !== "ftyp")
    throw new InputError("Selecione um vídeo MP4 ou MOV válido.");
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
    throw new InputError("Envio expirado ou removido. Selecione o arquivo novamente.");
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
  if (!video) throw new InputError("Vídeo indisponível. Faça um novo envio.");
  const parts = await sql<{ bytes: Uint8Array }>(
    "SELECT bytes FROM video_parts WHERE owner=$1 AND video_id=$2 ORDER BY position",
    [owner, id],
  );
  const bytes = Buffer.concat(parts.map((p) => p.bytes));
  if (bytes.length !== video.size) throw new InputError("Envio incompleto.");
  return { mime: video.mime, bytes };
}
