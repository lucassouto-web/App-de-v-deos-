import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  delivery,
  NETWORK_LABELS,
  type Publication,
  type NetworkResult,
} from "../src/types.js";
import { getAccount, InputError, networks, statuses } from "./accounts.js";
import { sql } from "./db.js";
import { publish, checkStatus } from "./publish.js";
import { cleanup, readVideo } from "./videos.js";

const submission = z.object({
  videoId: z.uuid(),
  title: z.string().trim().max(100),
  caption: z.string().trim().max(2200),
  networks: z
    .array(z.enum(networks))
    .min(1)
    .max(networks.length)
    .refine((v) => new Set(v).size === v.length),
  connections: z.partialRecord(z.enum(networks), z.uuid().nullable()),
  duration: z.number().nonnegative(),
  manualNetworks: z.array(z.enum(networks)).max(networks.length).optional(),
  boardId: z
    .string()
    .regex(/^\d{1,30}$/)
    .optional(),
  altText: z.string().trim().max(500).optional(),
  scheduledAt: z.iso.datetime().nullish(),
  youtubePrivacy: z.enum(["private", "unlisted", "public"]),
  tiktokPrivacy: z.string().max(60).optional(),
  tiktokConsent: z.boolean().optional(),
  tiktokManual: z.boolean().optional(),
});
type Options = z.infer<typeof submission> & { manual: boolean };
type Job = { details: Publication; options: Options; interrupted: boolean };
const active = "details->>'status' IN ('scheduled','pending','processing')";

export async function enqueue(owner: string, body: unknown) {
  const input = submission.parse(body);
  const now = new Date().toISOString();
  const scheduledAt = input.scheduledAt ?? null;
  if (
    scheduledAt &&
    (Date.parse(scheduledAt) <= Date.now() ||
      Date.parse(scheduledAt) > Date.now() + 30 * 86400000)
  )
    throw new InputError("Escolha um horário futuro nos próximos 30 dias.");
  const [video] = await sql<{ filename: string; mime: string }>(
    `SELECT filename,mime FROM videos
    WHERE id=$1 AND owner=$2 AND received=size AND expires_at>now()`,
    [input.videoId, owner],
  );
  if (!video)
    throw new InputError("Envie o arquivo completo antes de publicar.");
  const kind = video.mime.startsWith("image/") ? "image" : "video";
  if ((kind === "video") !== input.duration > 0)
    throw new InputError("A duração não corresponde ao tipo de arquivo.");
  const accounts = await statuses(owner);
  let manual = false;
  for (const network of input.networks) {
    const account = accounts.find((a) => a.network === network)!;
    const mode = delivery(network, kind, account.canPublish);
    if (mode === "unsupported")
      throw new InputError("O YouTube aceita apenas vídeos neste estúdio.");
    // A manual choice must never silently turn into an API call after reconnect.
    if (input.manualNetworks?.includes(network)) continue;
    if (account.connectionId !== input.connections[network])
      throw new InputError("A conta mudou. Recarregue e confirme as redes.");
    if (mode !== "direct" && !(network === "tiktok" && kind === "video"))
      throw new InputError(
        `Envio direto indisponível para ${NETWORK_LABELS[network]}. Confira o formato e a conexão.`,
      );
    if (
      network === "pinterest" &&
      (!input.boardId || input.caption.length > 800)
    )
      throw new InputError(
        "Escolha a pasta e use até 800 caracteres na descrição do Pin.",
      );
    if (network === "tiktok") {
      manual = !account.canPublish || input.tiktokManual === true;
      if (!manual && (!input.tiktokPrivacy || !input.tiktokConsent))
        throw new InputError(
          "Escolha a privacidade e confirme o envio ao TikTok.",
        );
    } else if (!account.canPublish)
      throw new InputError("Conecte a conta na aba Contas antes de publicar.");
  }
  const status = scheduledAt ? "scheduled" : "pending";
  const details: Publication = {
    id: randomUUID(),
    videoId: input.videoId,
    kind,
    title: input.title || video.filename.slice(0, 100),
    caption: input.caption,
    networks: input.networks,
    status,
    scheduledAt,
    results: input.networks.map((network) => ({
      network,
      status,
      updatedAt: now,
    })),
    createdAt: now,
    updatedAt: now,
  };
  const saved = await sql(
    `WITH saved AS (
    INSERT INTO publications(owner,id,video_id,due_at,details,options)
    VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING video_id,due_at
  ) UPDATE videos SET expires_at=saved.due_at+interval '7 days' FROM saved
    WHERE owner=$1 AND id=saved.video_id RETURNING id`,
    [
      owner,
      details.id,
      input.videoId,
      scheduledAt ?? now,
      JSON.stringify(details),
      JSON.stringify({ ...input, manual }),
    ],
  );
  if (!saved.length)
    throw new InputError("Este arquivo já foi colocado na fila.");
  return details;
}

export async function list(owner: string, queue: boolean) {
  const rows = await sql<{ details: Publication }>(
    `SELECT details FROM publications WHERE owner=$1
    ${queue ? `AND ${active} ORDER BY due_at` : "ORDER BY created_at DESC LIMIT 100"}`,
    [owner],
  );
  return rows.map((row) => row.details);
}

export async function cancel(owner: string, id: string | null) {
  const rows = await sql(
    `WITH removed AS (
    DELETE FROM publications WHERE owner=$1 AND id=$2 AND locked_at IS NULL
    AND details->>'status' IN ('pending','scheduled') RETURNING video_id
  ) DELETE FROM videos WHERE owner=$1 AND id IN (SELECT video_id FROM removed) RETURNING id`,
    [owner, z.uuid().parse(id)],
  );
  if (!rows.length)
    throw new InputError("Item não encontrado ou já em processamento.");
}

async function run(owner: string, job: Job, result: NetworkResult) {
  const { network, externalId } = result;
  const { options, details } = job;
  if (
    options.manualNetworks?.includes(network) ||
    (network === "tiktok" && options.manual)
  ) {
    return {
      status: "manual_required" as const,
      manualInstructions: `Abra o ${NETWORK_LABELS[network]}, selecione ${details.kind === "image" ? "a imagem" : "o vídeo"} original, confira a legenda e a privacidade e publique.`,
    };
  }
  const account = await getAccount(
    owner,
    network,
    options.connections[network],
  );
  if (externalId) return checkStatus(network, account, externalId);
  const video = await readVideo(owner, details.videoId);
  return publish(
    network,
    account,
    { ...options, title: details.title },
    video.bytes,
    video.mime,
  );
}

export type TickResult = { processed: boolean; more: boolean };

// Claim one destination per invocation. Never retry a write whose result was
// lost: the remote service may already have created the post.
export async function tick(owner: string): Promise<TickResult> {
  await cleanup(owner);
  const lock = randomUUID();
  const [job] = await sql<Job>(
    `WITH candidate AS (
    SELECT id,locked_at IS NOT NULL AS interrupted FROM publications
    WHERE owner=$1 AND ${active} AND due_at<=now()
      AND (locked_at IS NULL OR locked_at<now()-interval '10 minutes')
    ORDER BY due_at LIMIT 1 FOR UPDATE SKIP LOCKED
  ) UPDATE publications p SET locked_at=now(),lock_id=$2,
    details=jsonb_set(details,'{status}','"processing"')
    FROM candidate WHERE p.id=candidate.id AND p.owner=$1
    RETURNING p.details,p.options,candidate.interrupted`,
    [owner, lock],
  );
  if (!job) return { processed: false, more: false };
  const { details } = job;
  const results = details.results;
  const target =
    results.find((r) => ["pending", "scheduled"].includes(r.status)) ??
    results.find((r) => r.status === "processing");
  if (target) {
    try {
      // Only an upload in flight is unsafe to resume; a status lookup is idempotent.
      if (job.interrupted && !target.externalId)
        throw new InputError(
          "Envio interrompido. Confira a rede antes de tentar novamente.",
        );
      if (
        target.status === "processing" &&
        (!target.externalId ||
          Date.now() - Date.parse(details.scheduledAt || details.createdAt) >
            86400000)
      )
        throw new InputError(
          "Sem confirmação. Confira a publicação na rede antes de tentar novamente.",
        );
      const next = await run(owner, job, target);
      delete target.message;
      Object.assign(target, next);
    } catch (error) {
      delete target.message;
      target.status = "failed";
      target.errorLog =
        error instanceof InputError
          ? error.message
          : "Não foi possível confirmar o envio. Confira a conta na rede.";
    }
    target.updatedAt = new Date().toISOString();
  }
  details.updatedAt = new Date().toISOString();
  const more = results.some((r) => ["pending", "scheduled"].includes(r.status));
  const processing = more || results.some((r) => r.status === "processing");
  details.status = processing
    ? "processing"
    : results.some((r) => r.status === "failed")
      ? "failed"
      : results.some((r) => r.status === "manual_required")
        ? "manual_required"
        : "sent";
  // A worker whose lock expired must not overwrite progress made by the next one.
  await sql(
    `WITH saved AS (
    UPDATE publications SET details=$3,locked_at=NULL,lock_id=NULL,
      due_at=now()+$4::interval
      WHERE owner=$1 AND id=$2 AND lock_id=$6 RETURNING video_id
  ) DELETE FROM videos WHERE owner=$1 AND id IN (SELECT video_id FROM saved) AND $5`,
    [
      owner,
      details.id,
      JSON.stringify(details),
      more ? "0 seconds" : "1 minute",
      !processing,
      lock,
    ],
  );
  return { processed: true, more };
}
