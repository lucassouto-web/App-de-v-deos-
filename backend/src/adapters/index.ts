import { InstagramAdapter } from "./instagram.js";
import { TikTokAdapter } from "./tiktok.js";
import { YouTubeAdapter } from "./youtube.js";
import type { SocialAdapter } from "./types.js";
import type { SocialNetwork } from "../types/index.js";

const adapters: Record<SocialNetwork, SocialAdapter> = {
  youtube: new YouTubeAdapter(),
  instagram: new InstagramAdapter(),
  tiktok: new TikTokAdapter(),
};

export function getAdapter(network: SocialNetwork): SocialAdapter {
  return adapters[network];
}

export function listAdapters(): SocialAdapter[] {
  return Object.values(adapters);
}

export type { SocialAdapter, PublishPayload } from "./types.js";
