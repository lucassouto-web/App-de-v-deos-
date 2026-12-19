import { setTimeout as wait } from "node:timers/promises";
import { graph, pinterest, type Account, type Network } from "./providers.ts";
import { imageLimit } from "../src/types.ts";

type Post = {
  title: string;
  caption: string;
  youtubePrivacy: "private" | "unlisted" | "public";
  tiktokPrivacy?: string;
  tiktokConsent?: boolean;
  duration: number;
  boardId?: string;
  altText?: string;
};

type Result = {
  status: "sent" | "failed" | "manual_required" | "processing";
  externalId?: string;
  message?: string;
  errorLog?: string;
  manualInstructions?: string;
};

const tiktok = "https://open.tiktokapis.com/v2/post/publish";
const youtube = "https://www.googleapis.com/upload/youtube/v3/videos";
const privacyOptions = new Set([
  "PUBLIC_TO_EVERYONE",
  "MUTUAL_FOLLOW_FRIENDS",
  "FOLLOWER_OF_CREATOR",
  "SELF_ONLY",
]);
const instructions: Record<Network, string> = {
  pinterest:
    "Abra o Pinterest, crie um Pin e selecione o arquivo e a pasta de destino.",
  instagram:
    "Abra o Instagram, crie um Reel, selecione o arquivo original, confira a legenda e publique.",
  youtube:
    "Abra o YouTube Studio, envie o arquivo original e confira o título, a descrição e a visibilidade.",
  tiktok:
    "Abra o TikTok, selecione o arquivo original e confira a legenda, a privacidade e os direitos sobre a música antes de publicar.",
};

function manual(network: Network, message: string): Result {
  return {
    status: "manual_required",
    message,
    manualInstructions: instructions[network],
  };
}

function failed(message: string): Result {
  return { status: "failed", message, errorLog: message };
}

function pending(externalId: string): Result {
  return {
    status: "processing",
    externalId,
    message: "Aguardando confirmação da plataforma.",
  };
}

function sent(externalId: string): Result {
  return {
    status: "sent",
    externalId,
    message: "Publicação confirmada pela plataforma.",
  };
}

// Only locally authored diagnostics may reach the UI or the queue.
class PublishingError extends Error {
  readonly result: Result;
  constructor(result: Result) {
    super(result.message);
    this.result = result;
  }
}

function bearer(account: Account) {
  return { Authorization: `Bearer ${account.accessToken}` };
}

function jsonPost(account: Account, data?: unknown): RequestInit {
  return {
    method: "POST",
    headers: {
      ...bearer(account),
      "Content-Type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify(data),
  };
}

function request(url: string, init: RequestInit, upload = false) {
  return fetch(url, {
    ...init,
    redirect: "manual",
    signal: AbortSignal.timeout(upload ? 120_000 : 15_000),
  });
}

function uploadUrl(value: unknown, host: RegExp, path: RegExp) {
  if (typeof value !== "string") throw new Error();
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    url.hash ||
    !host.test(url.hostname) ||
    !path.test(url.pathname)
  )
    throw new Error();
  return url.href;
}

function identifier(value: unknown, pattern: RegExp) {
  if (typeof value !== "string" || !pattern.test(value)) {
    throw new PublishingError(
      failed("Identificador de conta ou de publicação inválido."),
    );
  }
  return value;
}

function requireSuccess(response: Response) {
  if (response.status === 429 || response.status >= 500) throw new Error();
  if (response.status === 401 || response.status === 403) {
    throw new PublishingError(
      failed("Acesso recusado. Reconecte a conta e confira as permissões."),
    );
  }
  if (!response.ok)
    throw new PublishingError(
      failed(`A plataforma recusou a solicitação (HTTP ${response.status}).`),
    );
}

function youtubeStatus(id: string, status: unknown): Result {
  switch (status) {
    case "uploaded":
      return pending(id);
    case "processed":
      return sent(id);
    case "rejected":
    case "deleted":
    case "failed":
      return failed(
        "O YouTube não conseguiu publicar o vídeo. Confira o YouTube Studio.",
      );
    default:
      return pending(id);
  }
}

async function uploadYoutube(
  account: Account,
  post: Post,
  video: Buffer,
  mime: string,
): Promise<Result> {
  if (!["private", "unlisted", "public"].includes(post.youtubePrivacy))
    return failed("Escolha a visibilidade no YouTube.");
  const metadata = jsonPost(account, {
    snippet: { title: post.title, description: post.caption, categoryId: "22" },
    status: { privacyStatus: post.youtubePrivacy },
  });
  const session = await request(
    `${youtube}?uploadType=resumable&part=snippet,status`,
    {
      ...metadata,
      headers: {
        ...metadata.headers,
        "X-Upload-Content-Length": String(video.length),
        "X-Upload-Content-Type": mime,
      },
    },
  );
  requireSuccess(session);
  const url = uploadUrl(
    session.headers.get("location"),
    /^(www|youtube|upload)\.googleapis\.com$/,
    /^\/upload\/youtube\/v3\/videos$/,
  );
  let offset = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    const headers = {
      ...bearer(account),
      "Content-Type": mime,
      "Content-Length": String(video.length - offset),
      "Content-Range": `bytes ${offset}-${video.length - 1}/${video.length}`,
    };
    let response = await request(
      url,
      { method: "PUT", headers, body: new Uint8Array(video.subarray(offset)) },
      true,
    ).catch(() => undefined);
    if (!response || [500, 502, 503, 504].includes(response.status)) {
      // Probe this session, never start a second upload after a lost acknowledgment.
      await wait(500 * 2 ** attempt);
      response = await request(url, {
        method: "PUT",
        headers: {
          ...bearer(account),
          "Content-Length": "0",
          "Content-Range": `bytes */${video.length}`,
        },
      });
    }
    if (response.status !== 308) {
      requireSuccess(response);
      const data = await response.json();
      const id = identifier(data.id, /^[\w-]{1,64}$/);
      return youtubeStatus(id, data.status?.uploadStatus);
    }
    const range = response.headers.get("range");
    offset =
      range === null ? 0 : Number(/^bytes=0-(\d+)$/.exec(range)?.[1]) + 1;
    if (!Number.isInteger(offset) || offset >= video.length) throw new Error();
    const retry = Number(response.headers.get("retry-after"));
    if (retry > 10) break;
    if (retry > 0) await wait(retry * 1000);
  }
  return failed(
    "Envio interrompido. Confira o YouTube Studio antes de reenviar.",
  );
}

const igId = /^\d{1,32}$/;
const igUnavailable =
  "O Instagram não liberou o envio direto de Reels para esta conta. Verifique o acesso profissional.";

async function uploadInstagram(
  account: Account,
  post: Post,
  video: Buffer,
): Promise<Result> {
  const user = identifier(account.accountId, igId);
  const session = await request(
    `${graph}/${user}/media`,
    jsonPost(account, {
      media_type: "REELS",
      upload_type: "resumable",
      caption: post.caption,
    }),
  );
  // Facebook Login for Business: never fall back to a public video_url.
  if (session.status === 400 || session.status === 403)
    return manual("instagram", igUnavailable);
  requireSuccess(session);
  const container = await session.json();
  if (!container.uri) return manual("instagram", igUnavailable);
  const id = identifier(container.id, igId);
  const url = uploadUrl(
    container.uri,
    /^rupload\.facebook\.com$/,
    new RegExp(`^/ig-api-upload/(?:v\\d+\\.\\d+/)?${id}$`),
  );
  const response = await request(
    url,
    {
      method: "POST",
      headers: {
        Authorization: `OAuth ${account.accessToken}`,
        offset: "0",
        file_size: String(video.length),
        "Content-Type": "application/octet-stream",
      },
      body: new Uint8Array(video),
    },
    true,
  );
  if (response.status === 403) return manual("instagram", igUnavailable);
  requireSuccess(response);
  if ((await response.json()).success !== true)
    return manual("instagram", igUnavailable);
  await wait(1000);
  return checkStatus("instagram", account, id);
}

async function instagramStatus(account: Account, id: string): Promise<Result> {
  const user = identifier(account.accountId, igId);
  const response = await request(
    `${graph}/${identifier(id, igId)}?fields=status_code`,
    { headers: bearer(account) },
  );
  requireSuccess(response);
  const data = await response.json();
  switch (data.status_code) {
    case "PUBLISHED":
      return sent(id);
    case "EXPIRED":
      return failed("O prazo de publicação do Reel expirou.");
    case "ERROR":
      return failed(
        "O Instagram não conseguiu processar o Reel. Verifique o formato do vídeo.",
      );
    case "FINISHED": {
      const published = await request(
        `${graph}/${user}/media_publish`,
        jsonPost(account, { creation_id: id }),
      );
      if (published.status === 403) return manual("instagram", igUnavailable);
      if (published.status === 400) {
        const error = (await published.json()).error;
        if (error?.error_subcode === 2207027) return pending(id);
      }
      requireSuccess(published);
      return sent(identifier((await published.json()).id, igId));
    }
    default:
      return pending(id);
  }
}

const tiktokId = /^[\w.~-]{1,64}$/;

function tiktokFailure(code: unknown): Result {
  switch (code) {
    case "spam_risk":
    case "spam_risk_text":
    case "spam_risk_user_banned_from_posting":
      return failed(
        "O TikTok bloqueou a publicação. Verifique as restrições da conta e do conteúdo.",
      );
    case "scope_not_authorized":
    case "privacy_level_option_mismatch":
    case "unaudited_client_can_only_post_to_private_accounts":
    case "reached_active_user_cap":
    case "spam_risk_too_many_posts":
      return manual(
        "tiktok",
        "O TikTok restringiu a publicação direta para esta conta ou aplicativo.",
      );
    case "access_token_invalid":
    case "auth_removed":
      return failed("Reconecte a conta do TikTok.");
    default:
      return failed(
        "O TikTok não conseguiu publicar o vídeo. Verifique o formato e as permissões.",
      );
  }
}

async function tiktokApi(account: Account, path: string, payload?: unknown) {
  const response = await request(
    `${tiktok}/${path}/`,
    jsonPost(account, payload),
  );
  if (response.status >= 500 || response.status === 429) throw new Error();
  const body = await response.json();
  const code = body.error?.code;
  if (!response.ok || code !== "ok" || !body.data)
    throw new PublishingError(tiktokFailure(code));
  return body.data as Record<string, unknown>;
}

export async function creatorInfo(
  account: Account,
): Promise<{ name: string; privacy: string[]; maxDuration: number }> {
  try {
    if (!account.canPublish)
      throw new PublishingError(tiktokFailure("scope_not_authorized"));
    const data = await tiktokApi(account, "creator_info/query");
    const options = data.privacy_level_options;
    const maxDuration = data.max_video_post_duration_sec;
    if (
      !Array.isArray(options) ||
      typeof maxDuration !== "number" ||
      !Number.isSafeInteger(maxDuration) ||
      maxDuration <= 0
    ) {
      throw new Error();
    }
    const privacy = options.filter(
      (item): item is string =>
        typeof item === "string" && privacyOptions.has(item),
    );
    const name = data.creator_nickname || data.creator_username;
    return {
      name: typeof name === "string" ? name : account.name,
      privacy,
      maxDuration,
    };
  } catch (error) {
    if (error instanceof PublishingError) throw error;
    throw new PublishingError(
      failed("Não foi possível verificar as opções da conta do TikTok."),
    );
  }
}

async function uploadTiktok(
  account: Account,
  post: Post,
  video: Buffer,
  mime: string,
): Promise<Result> {
  if (
    post.tiktokConsent !== true ||
    !post.tiktokPrivacy ||
    !privacyOptions.has(post.tiktokPrivacy)
  ) {
    return manual(
      "tiktok",
      "Escolha a privacidade e confirme o consentimento para publicar conteúdo não comercial.",
    );
  }
  const creator = await creatorInfo(account);
  if (!creator.privacy.includes(post.tiktokPrivacy))
    return manual(
      "tiktok",
      "A privacidade selecionada não está disponível para esta conta.",
    );
  if (
    !Number.isFinite(post.duration) ||
    post.duration <= 0 ||
    post.duration > creator.maxDuration
  ) {
    return failed(
      `Verifique a duração do vídeo. O limite desta conta é de ${creator.maxDuration} segundos.`,
    );
  }
  if (post.caption.length > 2200)
    return failed("Reduza a legenda do TikTok para até 2.200 caracteres.");
  // TikTok rounds down the count and merges any remainder into the final chunk.
  const size = video.length < 20_000_000 ? video.length : 10_000_000;
  const count = Math.floor(video.length / size);
  const data = await tiktokApi(account, "video/init", {
    post_info: {
      title: post.caption,
      privacy_level: post.tiktokPrivacy,
      disable_duet: true,
      disable_stitch: true,
      disable_comment: true,
      brand_content_toggle: false,
      brand_organic_toggle: false,
    },
    source_info: {
      source: "FILE_UPLOAD",
      video_size: video.length,
      chunk_size: size,
      total_chunk_count: count,
    },
  });
  const id = identifier(data.publish_id, tiktokId);
  const url = uploadUrl(
    data.upload_url,
    /^(?:open-upload|upload)(?:\.[a-z]{2})?\.tiktokapis\.com$/,
    /^\/video\/?$/,
  );
  for (let i = 0; i < count; i++) {
    const last = i === count - 1;
    const start = i * size;
    const end = last ? video.length : start + size;
    const response = await request(
      url,
      {
        method: "PUT",
        body: new Uint8Array(video.subarray(start, end)),
        headers: {
          "Content-Type": mime,
          "Content-Length": String(end - start),
          "Content-Range": `bytes ${start}-${end - 1}/${video.length}`,
        },
      },
      true,
    );
    if (response.status !== (last ? 201 : 206))
      return failed("O TikTok não confirmou o recebimento do arquivo.");
  }
  await wait(1000);
  return checkStatus("tiktok", account, id);
}

export async function checkStatus(
  network: Network,
  account: Account,
  externalId: string,
): Promise<Result> {
  try {
    if (!account.canPublish)
      return failed("Reconecte a conta para verificar a publicação.");
    switch (network) {
      case "pinterest":
        return failed(
          "Confira o Pin na pasta escolhida antes de tentar novamente.",
        );
      case "instagram":
        return await instagramStatus(account, externalId);
      case "tiktok": {
        const data = await tiktokApi(account, "status/fetch", {
          publish_id: identifier(externalId, tiktokId),
        });
        if (data.status === "PUBLISH_COMPLETE") return sent(externalId);
        if (data.status === "FAILED") return tiktokFailure(data.fail_reason);
        if (data.status === "SEND_TO_USER_INBOX") {
          return {
            status: "manual_required",
            externalId,
            manualInstructions:
              "Abra a notificação no TikTok para concluir a publicação.",
          };
        }
        return pending(externalId);
      }
      case "youtube": {
        const id = identifier(externalId, /^[\w-]{1,64}$/);
        const response = await request(
          `https://www.googleapis.com/youtube/v3/videos?part=status&id=${id}`,
          { headers: bearer(account) },
        );
        requireSuccess(response);
        return youtubeStatus(
          id,
          (await response.json()).items?.[0]?.status?.uploadStatus,
        );
      }
    }
  } catch (error) {
    // A timeout during status lookup is not evidence that the upload failed.
    if (error instanceof PublishingError) return error.result;
    return pending(externalId);
  }
}

export async function publish(
  network: Network,
  account: Account,
  post: Post,
  video: Buffer,
  mime: string,
): Promise<Result> {
  if (!account.canPublish)
    return manual(network, "Esta conta não autorizou a publicação direta.");
  try {
    if (network === "pinterest") {
      if (
        !["image/jpeg", "image/png"].includes(mime) ||
        !video.length ||
        video.length > imageLimit ||
        !post.boardId ||
        !/^\d{1,30}$/.test(post.boardId) ||
        post.caption.length > 800
      )
        return failed(
          "Confira o formato da imagem, a pasta e a descrição do Pin.",
        );
      const response = await request(
        `${pinterest}/pins`,
        jsonPost(account, {
          board_id: post.boardId,
          title: post.title,
          description: post.caption,
          alt_text: post.altText || undefined,
          media_source: {
            source_type: "image_base64",
            content_type: mime,
            data: video.toString("base64"),
          },
        }),
        true,
      );
      requireSuccess(response);
      return sent(identifier((await response.json()).id, /^\d{1,30}$/));
    }
    if (
      !["video/mp4", "video/quicktime"].includes(mime) ||
      !video.length ||
      video.length > 64 * 1024 * 1024
    )
      return failed("Selecione um vídeo de até 64 MiB.");
    switch (network) {
      case "youtube":
        return await uploadYoutube(account, post, video, mime);
      case "instagram":
        return await uploadInstagram(account, post, video);
      case "tiktok":
        return await uploadTiktok(account, post, video, mime);
    }
  } catch (error) {
    if (error instanceof PublishingError) return error.result;
    return failed(
      "Não foi possível confirmar o envio. Confira a plataforma antes de tentar novamente.",
    );
  }
}
