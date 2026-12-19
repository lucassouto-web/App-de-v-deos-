import { useState, type DragEvent } from "react";
import { uploadVideo } from "../api/client";
import type { VideoAsset } from "../types";
import { VideoPreview } from "./VideoPreview";

interface Props {
  video: VideoAsset | null;
  previewUrl: string | null;
  onUploaded: (
    video: VideoAsset | null,
    localUrl: string | null,
    duration: number,
  ) => void;
}

export function UploadPanel({ video, previewUrl, onUploaded }: Props) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file || loading) return;
    onUploaded(null, null, 0);
    if (
      file.size > 64 * 1024 * 1024 ||
      !["video/mp4", "video/quicktime"].includes(file.type)
    ) {
      setError("Selecione um MP4 ou MOV de até 64 MB.");
      return;
    }
    setError(null);
    setLoading(true);
    const localUrl = URL.createObjectURL(file);
    try {
      const duration = await new Promise<number>((resolve, reject) => {
        const probe = document.createElement("video");
        probe.preload = "metadata";
        probe.onloadedmetadata = () => resolve(probe.duration);
        probe.onerror = () =>
          reject(new Error("O navegador não conseguiu abrir o vídeo."));
        probe.src = localUrl;
      });
      if (!Number.isFinite(duration) || duration <= 0)
        throw new Error("Duração inválida.");
      const uploaded = await uploadVideo(file);
      onUploaded(uploaded, localUrl, duration);
    } catch (err) {
      URL.revokeObjectURL(localUrl);
      setError(err instanceof Error ? err.message : "Falha no upload");
    } finally {
      setLoading(false);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  }

  return (
    <section className="panel">
      <h2>Upload</h2>
      <p className="hint">Envie o vídeo uma vez. Depois escolha as redes.</p>

      <label
        className={`dropzone${dragging ? " dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          aria-label="Selecionar vídeo"
          disabled={loading}
          type="file"
          accept="video/mp4,video/quicktime"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div>
          <strong>
            {loading ? "Enviando…" : "Toque ou solte o vídeo aqui"}
          </strong>
          <p>MP4 ou MOV · até 64 MB</p>
        </div>
      </label>

      {error ? <div className="toast error">{error}</div> : null}

      {previewUrl ? (
        <VideoPreview src={previewUrl} fileName={video?.originalName} />
      ) : null}
    </section>
  );
}
