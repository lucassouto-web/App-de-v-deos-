import type {
  CredentialsPublicStatus,
  Publication,
  SocialNetwork,
  VideoAsset,
} from "../types";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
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
  const form = new FormData();
  form.append("video", file);
  return request<VideoAsset>("/api/upload", { method: "POST", body: form });
}

export async function createPublication(input: {
  videoId: string;
  title: string;
  caption: string;
  networks: SocialNetwork[];
  scheduledAt?: string | null;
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
  await request<void>(`/api/queue/${id}`, { method: "DELETE" });
}

export async function listCredentials(): Promise<CredentialsPublicStatus[]> {
  return request<CredentialsPublicStatus[]>("/api/credentials");
}

export async function saveCredentials(
  network: SocialNetwork,
  body: {
    clientId?: string;
    clientSecret?: string;
    accessToken?: string;
    refreshToken?: string;
    extra?: Record<string, string>;
    connected?: boolean;
  },
): Promise<CredentialsPublicStatus> {
  return request<CredentialsPublicStatus>(`/api/credentials/${network}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function getAuthUrl(
  network: SocialNetwork,
): Promise<{ url: string; hint: string }> {
  return request(`/api/credentials/${network}/auth-url`);
}
