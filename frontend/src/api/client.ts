import { networks } from "../types.js";
import type {
  Board,
  CreatorInfo,
  CredentialsPublicStatus,
  Preferences,
  Profile,
  Publication,
  SocialNetwork,
  MediaAsset,
} from "../types.js";

/** `status` is 0 when the request never got an HTTP response. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function fallbackMessage(status: number) {
  if (status === 401)
    return "Sessão expirada. Abra o PulsePost novamente pela sua conta.";
  if (status === 403)
    return "O servidor recusou a ação. Atualize a página e tente novamente.";
  if (status === 404) return "Recurso não encontrado. Atualize a página.";
  if (status === 413) return "Arquivo grande demais para o servidor.";
  if (status === 429) return "Muitas solicitações. Aguarde alguns segundos.";
  if (status >= 500)
    return "Servidor indisponível no momento. Tente novamente em instantes.";
  return `Não foi possível concluir a operação (HTTP ${status}).`;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("X-PulsePost", "1");
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers });
  } catch (error) {
    throw new ApiError(
      error instanceof DOMException && error.name === "TimeoutError"
        ? "O servidor demorou para responder. Tente novamente."
        : "Sem conexão com o PulsePost. Verifique a internet e tente novamente.",
      0,
    );
  }
  if (!res.ok) {
    let message = fallbackMessage(res.status);
    try {
      const body = (await res.json()) as { error?: unknown };
      if (typeof body.error === "string" && body.error) message = body.error;
    } catch {
      /* Proxies and gateways answer with HTML or plain text. */
    }
    throw new ApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError(
      "Resposta inesperada do servidor. Atualize a página.",
      res.status,
    );
  }
}

const retryable = (error: unknown) =>
  error instanceof ApiError &&
  (error.status === 0 || error.status === 429 || error.status >= 500);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Must match the server's part size: it accepts exactly min(size - received, 3 MiB).
const CHUNK = 3 * 1024 * 1024;

/** Some browsers leave `File.type` empty for MOV/MP4 picked from a phone. */
export function mediaMime(file: File) {
  if (file.type) return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "mp4" || extension === "m4v") return "video/mp4";
  if (extension === "mov") return "video/quicktime";
  if (extension === "jpg" || extension === "jpeg") return "image/jpeg";
  if (extension === "png") return "image/png";
  return "";
}

async function sendPart(id: string, file: File, offset: number) {
  const next = Math.min(offset + CHUNK, file.size);
  for (let attempt = 1; ; attempt++) {
    try {
      await request<void>(`/api/upload?id=${id}&offset=${offset}`, {
        method: "PUT",
        body: file.slice(offset, next),
        signal: AbortSignal.timeout(90_000),
      });
      return next;
    } catch (error) {
      if (!retryable(error) || attempt > 3) throw error;
    }
    await sleep(1000 * 2 ** (attempt - 1));
    // The part may have been stored even though its response was lost.
    const status = await request<{ received: number }>(
      `/api/upload?id=${id}`,
    ).catch(() => null);
    if (status && status.received >= next) return status.received;
  }
}

export async function uploadMedia(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<MediaAsset> {
  const video = await request<MediaAsset>("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      originalName: file.name,
      mimeType: mediaMime(file),
      size: file.size,
    }),
  });
  onProgress?.(0);
  try {
    // Stay below serverless request limits, including for videos from a phone.
    for (let offset = 0; offset < file.size;) {
      offset = await sendPart(video.id, file, offset);
      onProgress?.(offset / file.size);
    }
  } catch (error) {
    discardUpload(video.id);
    throw error;
  }
  return video;
}

/** Best effort: frees the slot of an upload that will not be published. */
export function discardUpload(id: string) {
  request<void>(`/api/upload?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
    keepalive: true,
  }).catch(() => {
    /* Abandoned uploads also expire on the server. */
  });
}

export async function createPublication(input: {
  videoId: string;
  title: string;
  caption: string;
  networks: SocialNetwork[];
  scheduledAt?: string | null;
  connections: Partial<Record<SocialNetwork, string | null>>;
  duration: number;
  youtubePrivacy: "private" | "unlisted" | "public";
  tiktokPrivacy?: string;
  tiktokConsent?: boolean;
  manualNetworks?: SocialNetwork[];
  boardId?: string;
  altText?: string;
}): Promise<Publication> {
  return request<Publication>("/api/publications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function listPublications(): Promise<Publication[]> {
  return request<Publication[]>("/api/publications");
}

export async function listQueue(): Promise<Publication[]> {
  return request<Publication[]>("/api/queue");
}

export async function removeFromQueue(id: string): Promise<void> {
  await request<void>(`/api/queue?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function listCredentials(): Promise<CredentialsPublicStatus[]> {
  const read = () =>
    request<CredentialsPublicStatus[]>("/api/credentials", {
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
  // Only reads can be retried. Repeating a login POST invalidates the first state.
  const response = await read().catch(async (error) => {
    if (!retryable(error) || error.status === 429) throw error;
    await sleep(500);
    return read();
  });
  if (
    !Array.isArray(response) ||
    response.length !== networks.length ||
    !networks.every((n) =>
      response.some(
        (a) =>
          a?.network === n &&
          typeof a.configured === "boolean" &&
          typeof a.connected === "boolean" &&
          Array.isArray(a.missingKeys),
      ),
    )
  )
    throw new ApiError("Não foi possível verificar as conexões.", 502);
  return response;
}

export function listBoards(connection: string): Promise<Board[]> {
  return request(
    `/api/credentials?boards=1&connection=${encodeURIComponent(connection)}`,
  );
}

/** `more` means another destination is due right away. */
export function processQueue(): Promise<{ processed: boolean; more: boolean }> {
  return request("/api/queue", { method: "POST" });
}

const QUEUE_EVENT = "pulsepost:queue";

/** Asks the shell's queue runner to run now instead of starting a parallel run. */
export function requestQueueRun() {
  window.dispatchEvent(new Event(QUEUE_EVENT));
}

export function onQueueRunRequested(listener: () => void) {
  window.addEventListener(QUEUE_EVENT, listener);
  return () => window.removeEventListener(QUEUE_EVENT, listener);
}

export function disconnect(network: SocialNetwork): Promise<void> {
  return request(`/api/credentials?network=${network}`, { method: "DELETE" });
}

export function creatorInfo(): Promise<CreatorInfo> {
  return request("/api/creator");
}

const loginHosts: Record<SocialNetwork, string> = {
  youtube: "accounts.google.com",
  instagram: "www.facebook.com",
  tiktok: "www.tiktok.com",
  pinterest: "www.pinterest.com",
};

// The page navigates to this address, so never follow anything other than the
// network's own HTTPS login page (no javascript:, data: or open redirects).
export function loginUrl(network: SocialNetwork, value: unknown) {
  let url: URL | undefined;
  try {
    url = new URL(String(value));
  } catch {
    /* rejected below */
  }
  if (url?.protocol !== "https:" || url.host !== loginHosts[network])
    throw new Error("Endereço de login inesperado. Atualize a página.");
  return url.href;
}

export async function getAuthUrl(
  network: SocialNetwork,
): Promise<{ url: string }> {
  const { url } = await request<{ url: unknown }>(
    `/api/credentials?network=${network}`,
    { method: "POST", signal: AbortSignal.timeout(15000) },
  );
  return { url: loginUrl(network, url) };
}

export function getProfile(): Promise<Profile> {
  return request("/api/me");
}

export function getPreferences(): Promise<Preferences> {
  return request("/api/me?preferences=1", {
    signal: AbortSignal.timeout(15000),
  });
}

export function savePreferences(settings: Preferences): Promise<Preferences> {
  return request("/api/me", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
}
