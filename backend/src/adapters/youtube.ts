import type { NetworkCredentials, NetworkResult } from "../types/index.js";
import type { PublishPayload, SocialAdapter } from "./types.js";

/**
 * Stub do YouTube Data API v3 (videos.insert + resumable upload).
 * Substitua o corpo de `publish` pela chamada real à API Google.
 * Docs: https://developers.google.com/youtube/v3/docs/videos/insert
 */
export class YouTubeAdapter implements SocialAdapter {
  network = "youtube" as const;

  canPublishDirectly(credentials: NetworkCredentials): boolean {
    return Boolean(credentials.accessToken);
  }

  async publish(payload: PublishPayload): Promise<NetworkResult> {
    const now = new Date().toISOString();

    if (!this.canPublishDirectly(payload.credentials)) {
      return {
        network: this.network,
        status: "failed",
        errorLog:
          "Token YouTube ausente. Conecte a conta em Credenciais (OAuth Google).",
        updatedAt: now,
      };
    }

    // STUB: simula upload bem-sucedido.
    // TODO: implementar resumable upload com googleapis / fetch multipart.
    console.info(
      `[youtube:stub] publicaria "${payload.publication.title}" (${payload.video.originalName})`,
    );

    return {
      network: this.network,
      status: "sent",
      externalId: `yt_stub_${payload.publication.id}`,
      message: "Stub: vídeo marcado como enviado no YouTube.",
      updatedAt: now,
    };
  }
}
