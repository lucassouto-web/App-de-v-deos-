import { getAdapter } from "../adapters/index.js";
import type {
  Publication,
  PublicationStatus,
  SocialNetwork,
} from "../types/index.js";
import type { CredentialsService } from "./credentials.js";
import type { JsonStore } from "./storage.js";

function aggregateStatus(publication: Publication): PublicationStatus {
  const statuses = publication.results.map((r) => r.status);
  if (statuses.some((s) => s === "processing" || s === "pending")) {
    return "processing";
  }
  if (statuses.every((s) => s === "sent")) return "sent";
  if (statuses.some((s) => s === "failed")) return "failed";
  if (statuses.some((s) => s === "manual_required")) return "manual_required";
  if (statuses.some((s) => s === "sent")) return "sent";
  return publication.status;
}

export class PublisherService {
  constructor(
    private readonly store: JsonStore,
    private readonly credentials: CredentialsService,
  ) {}

  async processPublication(id: string): Promise<Publication> {
    const publication = await this.store.getPublication(id);
    if (!publication) {
      throw new Error(`Publicação ${id} não encontrada`);
    }

    const video = await this.store.getVideo(publication.videoId);
    if (!video) {
      throw new Error(`Vídeo ${publication.videoId} não encontrado`);
    }

    publication.status = "processing";
    publication.updatedAt = new Date().toISOString();
    await this.store.upsertPublication(publication);

    const results = [];
    for (const network of publication.networks as SocialNetwork[]) {
      const adapter = getAdapter(network);
      const creds = await this.credentials.get(network);
      try {
        const result = await adapter.publish({
          publication,
          video,
          credentials: creds,
        });
        results.push(result);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        results.push({
          network,
          status: "failed" as const,
          errorLog: message,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    publication.results = results;
    publication.status = aggregateStatus(publication);
    publication.updatedAt = new Date().toISOString();
    return this.store.upsertPublication(publication);
  }

  /** Processa itens agendados cujo horário já passou. */
  async tickScheduled(): Promise<number> {
    const now = Date.now();
    const items = await this.store.listPublications();
    const due = items.filter(
      (p) =>
        p.status === "scheduled" &&
        p.scheduledAt &&
        new Date(p.scheduledAt).getTime() <= now,
    );

    for (const item of due) {
      await this.processPublication(item.id);
    }
    return due.length;
  }
}
