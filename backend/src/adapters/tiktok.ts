import type { NetworkCredentials, NetworkResult } from "../types/index.js";
import type { PublishPayload, SocialAdapter } from "./types.js";

/**
 * Stub do TikTok Content Posting API.
 * Quando a API permitir (app aprovado + escopos), faz upload direto.
 * Quando restringir (conta/escopo/região), devolve orientação manual.
 * Docs: https://developers.tiktok.com/doc/content-posting-api-get-started
 */
export class TikTokAdapter implements SocialAdapter {
  network = "tiktok" as const;

  canPublishDirectly(credentials: NetworkCredentials): boolean {
    return (
      Boolean(credentials.accessToken) &&
      credentials.extra?.postingEnabled !== "false"
    );
  }

  async publish(payload: PublishPayload): Promise<NetworkResult> {
    const now = new Date().toISOString();

    if (!this.canPublishDirectly(payload.credentials)) {
      return {
        network: this.network,
        status: "manual_required",
        message:
          "Publicação automática indisponível para esta conta/app. Use o fluxo manual.",
        manualInstructions: [
          "1. Abra o TikTok no celular ou em tiktok.com/upload",
          "2. Selecione o mesmo arquivo de vídeo desta publicação",
          `3. Use a legenda sugerida: ${payload.publication.caption || "(sem legenda)"}`,
          "4. Publique e, se quiser, marque o item como enviado no histórico depois",
        ].join("\n"),
        errorLog:
          "API TikTok restringiu o upload direto (stub). Configure postingEnabled=true e tokens válidos quando liberado.",
        updatedAt: now,
      };
    }

    console.info(
      `[tiktok:stub] publicaria "${payload.publication.title}" via Content Posting API`,
    );

    return {
      network: this.network,
      status: "sent",
      externalId: `tt_stub_${payload.publication.id}`,
      message: "Stub: vídeo marcado como enviado no TikTok.",
      updatedAt: now,
    };
  }
}
