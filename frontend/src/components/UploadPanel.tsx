import { useState, type DragEvent } from "react";
import { uploadVideo, videoMime } from "../api/client";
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
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file || loading) return;
    onUploaded(null, null, 0);
    if (!["video/mp4", "video/quicktime"].includes(videoMime(file))) {
      setError("Formato não suportado. Selecione um vídeo MP4 ou MOV.");
      return;
    }
    if (file.size > 64 * 1024 * 1024) {
      setError(
        `Arquivo com ${(file.size / 1024 / 1024).toFixed(0)} MB. O limite é 64 MB.`,
      );
      return;
    }
    if (file.size < 12) {
      setError("Arquivo vazio ou corrompido. Selecione outro vídeo.");
      return;
    }
    setError(null);
    setLoading(true);
    setProgress(null);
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
        throw new Error(
          "Não foi possível ler a duração do vídeo. Exporte novamente em MP4 e tente outra vez.",
        );
      const uploaded = await uploadVideo(file, setProgress);
      onUploaded(uploaded, localUrl, duration);
    } catch (err) {
      URL.revokeObjectURL(localUrl);
      setError(
        err instanceof Error
          ? err.message
          : "Falha no envio. Selecione o arquivo novamente.",
      );
    } finally {
      setLoading(false);
      setProgress(null);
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
            {loading
              ? progress === null
                ? "Preparando…"
                : `Enviando… ${Math.floor(progress * 100)}%`
              : "Toque ou solte o vídeo aqui"}
          </strong>
          {loading && progress !== null && (
            <progress
              max={1}
              value={progress}
              aria-label="Progresso do envio"
            />
          )}
          <p>MP4 ou MOV · até 64 MB</p>
        </div>
      </label>

      {error ? (
        <div className="toast error" role="alert">
          {error}
        </div>
      ) : null}

      {previewUrl ? (
        <VideoPreview src={previewUrl} fileName={video?.originalName} />
      ) : null}
    </section>
  );
}
