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
  path: string;
  url: string;
  createdAt: string;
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
  hasClientId: boolean;
  hasClientSecret: boolean;
  hasAccessToken: boolean;
  connected: boolean;
  updatedAt: string | null;
  notes: string;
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
