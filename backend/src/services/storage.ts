import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Publication, VideoAsset } from "../types/index.js";

export class JsonStore {
  constructor(private readonly dataDir: string) {}

  private file(name: string): string {
    return path.join(this.dataDir, name);
  }

  async ensure(): Promise<void> {
    await mkdir(this.dataDir, { recursive: true });
    for (const name of ["publications.json", "videos.json"]) {
      try {
        await readFile(this.file(name), "utf8");
      } catch {
        await writeFile(this.file(name), "[]\n", "utf8");
      }
    }
  }

  async listPublications(): Promise<Publication[]> {
    const raw = await readFile(this.file("publications.json"), "utf8");
    return JSON.parse(raw) as Publication[];
  }

  async savePublications(items: Publication[]): Promise<void> {
    await writeFile(
      this.file("publications.json"),
      JSON.stringify(items, null, 2) + "\n",
      "utf8",
    );
  }

  async getPublication(id: string): Promise<Publication | undefined> {
    const items = await this.listPublications();
    return items.find((p) => p.id === id);
  }

  async upsertPublication(publication: Publication): Promise<Publication> {
    const items = await this.listPublications();
    const idx = items.findIndex((p) => p.id === publication.id);
    if (idx >= 0) items[idx] = publication;
    else items.unshift(publication);
    await this.savePublications(items);
    return publication;
  }

  async listVideos(): Promise<VideoAsset[]> {
    const raw = await readFile(this.file("videos.json"), "utf8");
    return JSON.parse(raw) as VideoAsset[];
  }

  async getVideo(id: string): Promise<VideoAsset | undefined> {
    const items = await this.listVideos();
    return items.find((v) => v.id === id);
  }

  async addVideo(video: VideoAsset): Promise<VideoAsset> {
    const items = await this.listVideos();
    items.unshift(video);
    await writeFile(
      this.file("videos.json"),
      JSON.stringify(items, null, 2) + "\n",
      "utf8",
    );
    return video;
  }
}
