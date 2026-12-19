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

export interface NetworkCredentials {
  network: SocialNetwork;
  clientId: string;
  clientSecret: string;
  accessToken: string;
  refreshToken: string;
  extra?: Record<string, string>;
  connected: boolean;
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

export interface PublishInput {
  videoId: string;
  title: string;
  caption: string;
  networks: SocialNetwork[];
  scheduledAt?: string | null;
}
