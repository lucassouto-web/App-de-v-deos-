import { nanoid } from "nanoid";
import type {
  Publication,
  PublishInput,
  SocialNetwork,
} from "../types/index.js";
import type { JsonStore } from "./storage.js";
import type { PublisherService } from "./publisher.js";

const QUEUE_STATUSES = new Set(["pending", "scheduled", "processing"]);

export class QueueService {
  constructor(
    private readonly store: JsonStore,
    private readonly publisher: PublisherService,
  ) {}

  async listQueue(): Promise<Publication[]> {
    const items = await this.store.listPublications();
    return items.filter((p) => QUEUE_STATUSES.has(p.status));
  }

  async enqueue(input: PublishInput): Promise<Publication> {
    const video = await this.store.getVideo(input.videoId);
    if (!video) {
      throw new Error("Vídeo não encontrado. Faça o upload primeiro.");
    }
    if (!input.networks.length) {
      throw new Error("Selecione ao menos uma rede social.");
    }

    const now = new Date().toISOString();
    const scheduledAt = input.scheduledAt ?? null;
    const isFuture =
      scheduledAt !== null && new Date(scheduledAt).getTime() > Date.now();

    const publication: Publication = {
      id: nanoid(12),
      videoId: input.videoId,
      title: input.title.trim() || video.originalName,
      caption: input.caption.trim(),
      networks: input.networks as SocialNetwork[],
      status: isFuture ? "scheduled" : "pending",
      scheduledAt: isFuture ? scheduledAt : null,
      results: input.networks.map((network) => ({
        network,
        status: isFuture ? "scheduled" : "pending",
        updatedAt: now,
      })),
      createdAt: now,
      updatedAt: now,
    };

    await this.store.upsertPublication(publication);

    if (!isFuture) {
      return this.publisher.processPublication(publication.id);
    }
    return publication;
  }

  async remove(id: string): Promise<boolean> {
    const items = await this.store.listPublications();
    const target = items.find((p) => p.id === id);
    if (!target) return false;
    if (!QUEUE_STATUSES.has(target.status) || target.status === "processing") {
      throw new Error("Só é possível remover itens pendentes ou agendados.");
    }
    const next = items.filter((p) => p.id !== id);
    await this.store.savePublications(next);
    return true;
  }
}
