import type { NetworkCredentials, NetworkResult } from "../types/index.js";
import type { PublishPayload, SocialAdapter } from "./types.js";

/**
 * Stub do Instagram Graph API para Reels.
 * Fluxo real (resumo):
 * 1. Contêiner Reels (POST /{ig-user-id}/media) com video_url + media_type=REELS
 * 2. Polling de status até FINISHED
 * 3. Publicação (POST /{ig-user-id}/media_publish)
 *
 * Requer app Meta com permissões aprovadas (instagram_content_publish, etc.)
 * e conta Instagram Business/Creator vinculada a uma Página Facebook.
 * Docs: https://developers.facebook.com/docs/instagram-api/guides/content-publishing
 */
export class InstagramAdapter implements SocialAdapter {
  network = "instagram" as const;

  canPublishDirectly(credentials: NetworkCredentials): boolean {
    return Boolean(
      credentials.accessToken && credentials.extra?.instagramUserId,
    );
  }

  async publish(payload: PublishPayload): Promise<NetworkResult> {
    const now = new Date().toISOString();

    if (!payload.credentials.accessToken) {
      return {
        network: this.network,
        status: "failed",
        errorLog:
          "Token Instagram/Meta ausente. Conclua o OAuth e a revisão da Meta.",
        updatedAt: now,
      };
    }

    if (!payload.credentials.extra?.instagramUserId) {
      return {
        network: this.network,
        status: "failed",
        errorLog:
          "instagramUserId não configurado. Informe o ID da conta IG Business em Credenciais → extra.",
        updatedAt: now,
      };
    }

    // STUB: simula criação de contêiner + publish.
    console.info(
      `[instagram:stub] publicaria Reel "${payload.publication.title}"`,
    );

    return {
      network: this.network,
      status: "sent",
      externalId: `ig_stub_${payload.publication.id}`,
      message:
        "Stub: Reel marcado como enviado. Substitua pelo fluxo Graph (container → poll → publish).",
      updatedAt: now,
    };
  }
}
