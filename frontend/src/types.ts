export type SocialNetwork = "youtube" | "instagram" | "tiktok";

export type PublicationStatus =
  | "pending"
  | "scheduled"
  | "processing"
  | "sent"
  | "failed"
  | "manual_required";

export interface VideoAsset {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface NetworkResult {
  network: SocialNetwork;
  status: PublicationStatus;
  externalId?: string;
  message?: string;
  errorLog?: string;
  manualInstructions?: string;
  updatedAt: string;
}

export interface Publication {
  id: string;
  videoId: string;
  title: string;
  caption: string;
  networks: SocialNetwork[];
  status: PublicationStatus;
  scheduledAt: string | null;
  results: NetworkResult[];
  createdAt: string;
  updatedAt: string;
}

export interface CredentialsPublicStatus {
  network: SocialNetwork;
  configured: boolean;
  /** Names of the server environment variables still missing; never values. */
  missingKeys: string[];
  connected: boolean;
  canPublish: boolean;
  name: string | null;
  connectionId: string | null;
  redirectUri: string;
  needsReconnect: boolean;
}

export interface Profile {
  name: string;
  email: string;
  preview: boolean;
  simulated: boolean;
}

export interface CreatorInfo {
  name: string;
  privacy: string[];
  maxDuration: number;
}

export const NETWORK_LABELS: Record<SocialNetwork, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  tiktok: "TikTok",
};

export const STATUS_LABELS: Record<PublicationStatus, string> = {
  pending: "Pendente",
  scheduled: "Agendado",
  processing: "Processando",
  sent: "Enviado",
  failed: "Falhou",
  manual_required: "Manual",
};
