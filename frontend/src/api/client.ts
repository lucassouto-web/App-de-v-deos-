import type {
  CreatorInfo,
  CredentialsPublicStatus,
  Profile,
  Publication,
  SocialNetwork,
  VideoAsset,
} from "../types";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("X-PulsePost", "1");
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    let message = `Erro ${res.status}`;
    try {
      const body = (await res.json()) as { error?: unknown };
      if (typeof body.error === "string") message = body.error;
      else if (body.error) message = JSON.stringify(body.error);
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function uploadVideo(file: File): Promise<VideoAsset> {
  const video = await request<VideoAsset>("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      originalName: file.name,
      mimeType: file.type,
      size: file.size,
    }),
  });
  // Stay below serverless request limits, including for videos from a phone.
  const chunk = 3 * 1024 * 1024;
  for (let offset = 0; offset < file.size; offset += chunk) {
    await request<void>(`/api/upload?id=${video.id}&offset=${offset}`, {
      method: "PUT",
      body: file.slice(offset, offset + chunk),
    });
  }
  return video;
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
  tiktokManual?: boolean;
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
  return request<CredentialsPublicStatus[]>("/api/credentials");
}

export function processQueue(): Promise<void> {
  return request("/api/queue", { method: "POST" });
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
    { method: "POST" },
  );
  return { url: loginUrl(network, url) };
}

export function getProfile(): Promise<Profile> {
  return request("/api/me");
}
