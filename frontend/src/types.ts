export const networks = [
  "youtube",
  "instagram",
  "tiktok",
  "pinterest",
] as const;
export type SocialNetwork = (typeof networks)[number];
// Public registration details only. Values are read exclusively on the server.
export const publishedOrigin = "https://pulsepost.apps.grok.bot";
// Google rejects apps.grok.bot redirect URIs, so YouTube returns through a
// static GitHub Pages relay that forwards the query to publishedOrigin.
export const relayOrigin = "https://lucassouto-web.github.io/App-de-v-deos-";
export const relayedNetworks: readonly SocialNetwork[] = ["youtube"];
export function publishedCallback(network: SocialNetwork) {
  return relayedNetworks.includes(network)
    ? `${relayOrigin}/oauth/${network}.html`
    : `${publishedOrigin}/api/oauth/${network}`;
}
export const oauthKeys: Record<SocialNetwork, string[]> = {
  youtube: ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET"],
  instagram: [
    "INSTAGRAM_CLIENT_ID",
    "INSTAGRAM_CLIENT_SECRET",
    "META_CONFIG_ID",
  ],
  tiktok: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
  pinterest: ["PINTEREST_CLIENT_ID", "PINTEREST_CLIENT_SECRET"],
};
export type MediaKind = "video" | "image";
export const imageLimit = 10 * 1024 * 1024;

// Images on Instagram and TikTok require externally accessible media URLs.
// Private uploads stay private: never pass these files to a video endpoint.
export function delivery(
  network: SocialNetwork,
  kind: MediaKind,
  authorized: boolean,
) {
  if (kind === "image" && network === "youtube") return "unsupported";
  if (!authorized || (kind === "image") !== (network === "pinterest"))
    return "manual";
  return "direct";
}

export interface Preferences {
  displayName: string;
  media: MediaKind;
  signature: string;
  youtubePrivacy: "private" | "unlisted" | "public";
  confirm: boolean;
}
export const defaults: Preferences = {
  displayName: "",
  media: "video",
  signature: "",
  youtubePrivacy: "private",
  confirm: true,
};
export interface Board {
  id: string;
  name: string;
}

export type PublicationStatus =
  | "pending"
  | "scheduled"
  | "processing"
  | "sent"
  | "failed"
  | "manual_required";

export interface MediaAsset {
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
  kind?: MediaKind;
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
  pinterest: "Pinterest",
};

export const STATUS_LABELS: Record<PublicationStatus, string> = {
  pending: "Pendente",
  scheduled: "Agendado",
  processing: "Processando",
  sent: "Enviado",
  failed: "Falhou",
  manual_required: "Manual",
};
