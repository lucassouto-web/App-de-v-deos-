import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  CredentialsPublicStatus,
  NetworkCredentials,
  SocialNetwork,
} from "../types/index.js";

const NETWORKS: SocialNetwork[] = ["youtube", "instagram", "tiktok"];

const NOTES: Record<SocialNetwork, string> = {
  youtube:
    "OAuth Google + YouTube Data API v3. Escopos típicos: youtube.upload, youtube.readonly.",
  instagram:
    "Meta Graph API. App precisa passar pela revisão da Meta; conta IG Business/Creator + Página.",
  tiktok:
    "Content Posting API onde permitido. Sem acesso: use o fallback de orientação manual.",
};

function emptyCredentials(network: SocialNetwork): NetworkCredentials {
  return {
    network,
    clientId: "",
    clientSecret: "",
    accessToken: "",
    refreshToken: "",
    extra: {},
    connected: false,
    updatedAt: new Date(0).toISOString(),
  };
}

export class CredentialsService {
  constructor(private readonly dataDir: string) {}

  private file(): string {
    return path.join(this.dataDir, "credentials.json");
  }

  async ensure(): Promise<void> {
    await mkdir(this.dataDir, { recursive: true });
    try {
      await readFile(this.file(), "utf8");
    } catch {
      const seed = Object.fromEntries(
        NETWORKS.map((n) => [n, emptyCredentials(n)]),
      );
      await writeFile(this.file(), JSON.stringify(seed, null, 2) + "\n", "utf8");
    }
  }

  private async readAll(): Promise<Record<SocialNetwork, NetworkCredentials>> {
    const raw = await readFile(this.file(), "utf8");
    return JSON.parse(raw) as Record<SocialNetwork, NetworkCredentials>;
  }

  private async writeAll(
    data: Record<SocialNetwork, NetworkCredentials>,
  ): Promise<void> {
    await writeFile(this.file(), JSON.stringify(data, null, 2) + "\n", "utf8");
  }

  async get(network: SocialNetwork): Promise<NetworkCredentials> {
    const all = await this.readAll();
    return all[network] ?? emptyCredentials(network);
  }

  async upsert(
    network: SocialNetwork,
    patch: Partial<
      Omit<NetworkCredentials, "network" | "updatedAt" | "connected">
    > & { connected?: boolean },
  ): Promise<CredentialsPublicStatus> {
    const all = await this.readAll();
    const current = all[network] ?? emptyCredentials(network);
    const next: NetworkCredentials = {
      ...current,
      ...patch,
      network,
      extra: { ...current.extra, ...patch.extra },
      updatedAt: new Date().toISOString(),
      connected:
        patch.connected ??
        Boolean(
          (patch.accessToken ?? current.accessToken) &&
            (patch.clientId ?? current.clientId),
        ),
    };
    all[network] = next;
    await this.writeAll(all);
    return this.toPublic(next);
  }

  async listPublic(): Promise<CredentialsPublicStatus[]> {
    const all = await this.readAll();
    return NETWORKS.map((n) => this.toPublic(all[n] ?? emptyCredentials(n)));
  }

  /** Monta URL OAuth — stub com parâmetros reais quando clientId existir. */
  getAuthUrl(network: SocialNetwork, credentials: NetworkCredentials): string {
    const redirect =
      process.env[`${network.toUpperCase()}_REDIRECT_URI`] ??
      process.env[
        network === "instagram" ? "META_REDIRECT_URI" : `${network.toUpperCase()}_REDIRECT_URI`
      ] ??
      `http://localhost:3001/api/credentials/${network}/callback`;

    if (network === "youtube") {
      const clientId =
        credentials.clientId || process.env.YOUTUBE_CLIENT_ID || "SEU_CLIENT_ID";
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirect,
        response_type: "code",
        scope: "https://www.googleapis.com/auth/youtube.upload",
        access_type: "offline",
        prompt: "consent",
      });
      return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
    }

    if (network === "instagram") {
      const clientId =
        credentials.clientId || process.env.META_APP_ID || "SEU_META_APP_ID";
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirect,
        response_type: "code",
        scope:
          "instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement",
      });
      return `https://www.facebook.com/v21.0/dialog/oauth?${params}`;
    }

    const clientKey =
      credentials.clientId || process.env.TIKTOK_CLIENT_KEY || "SEU_CLIENT_KEY";
    const params = new URLSearchParams({
      client_key: clientKey,
      redirect_uri: redirect,
      response_type: "code",
      scope: "video.upload,video.publish",
    });
    return `https://www.tiktok.com/v2/auth/authorize/?${params}`;
  }

  private toPublic(c: NetworkCredentials): CredentialsPublicStatus {
    return {
      network: c.network,
      hasClientId: Boolean(c.clientId),
      hasClientSecret: Boolean(c.clientSecret),
      hasAccessToken: Boolean(c.accessToken),
      connected: c.connected,
      updatedAt: c.updatedAt.startsWith("1970") ? null : c.updatedAt,
      notes: NOTES[c.network],
    };
  }
}

export { NETWORKS };
