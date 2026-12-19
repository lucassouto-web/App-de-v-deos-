import type {
  NetworkCredentials,
  NetworkResult,
  Publication,
  SocialNetwork,
  VideoAsset,
} from "../types/index.js";

export interface PublishPayload {
  publication: Publication;
  video: VideoAsset;
  credentials: NetworkCredentials;
}

export interface SocialAdapter {
  network: SocialNetwork;
  /** Indica se a API permite upload direto com as credenciais atuais. */
  canPublishDirectly(credentials: NetworkCredentials): boolean;
  /** Publica (ou devolve orientação manual quando a API restringir). */
  publish(payload: PublishPayload): Promise<NetworkResult>;
}
