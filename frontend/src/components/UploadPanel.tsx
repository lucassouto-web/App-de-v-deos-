import { useState, type DragEvent } from "react";
import { uploadVideo } from "../api/client";
import type { VideoAsset } from "../types";
import { AlertIcon, ReplaceVideoIcon, UploadVideoIcon } from "./Icons";
import { VideoPreview } from "./VideoPreview";

interface Props {
  video: VideoAsset | null;
  previewUrl: string | null;
  duration?: number;
  onUploaded: (
    video: VideoAsset | null,
    localUrl: string | null,
    duration: number,
  ) => void;
}

export function UploadPanel({
  video,
  previewUrl,
  duration = 0,
  onUploaded,
}: Props) {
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
      const probedDuration = await new Promise<number>((resolve, reject) => {
        const probe = document.createElement("video");
        probe.preload = "metadata";
        probe.onloadedmetadata = () => resolve(probe.duration);
        probe.onerror = () =>
          reject(new Error("O navegador não conseguiu abrir o vídeo."));
        probe.src = localUrl;
      });
      if (!Number.isFinite(probedDuration) || probedDuration <= 0)
        throw new Error("Duração inválida.");
      const uploaded = await uploadVideo(file);
      onUploaded(uploaded, localUrl, probedDuration);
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

  const hasVideo = Boolean(previewUrl && !loading);

  return (
    <section className="panel panel-studio">
      <div className="panel-head">
        <div>
          <span className="eyebrow">01 · Vídeo</span>
          <h2>Seu conteúdo</h2>
        </div>
        {hasVideo && (
          <span className="status-tag status-sent">
            <span className="status-dot" aria-hidden="true" />
            Pronto
          </span>
        )}
      </div>
      <p className="hint">
        Envie o arquivo uma vez. O mesmo vídeo será entregue nas redes
        selecionadas.
      </p>

      {hasVideo && previewUrl ? (
        <VideoPreview
          src={previewUrl}
          fileName={video?.originalName}
          size={video?.size}
          duration={duration}
        />
      ) : null}

      <label
        className={`dropzone${dragging ? " dragging" : ""}${loading ? " uploading" : ""}${hasVideo ? " dropzone-compact" : ""}`}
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
        {hasVideo ? (
          <div className="dropzone-compact-inner">
            <ReplaceVideoIcon />
            <span>Trocar vídeo ou soltar novo arquivo</span>
          </div>
        ) : (
          <div className="dropzone-inner">
            <span className="dropzone-icon">
              <UploadVideoIcon />
            </span>
            <strong>
              {loading
                ? "Enviando vídeo…"
                : dragging
                  ? "Solte para enviar"
                  : "Toque ou solte o vídeo aqui"}
            </strong>
            <p>
              {loading
                ? "Transferindo arquivo em partes seguras"
                : "MP4 ou MOV · até 64 MB · 9:16 ou horizontal"}
            </p>
            {loading && (
              <div className="upload-progress" aria-hidden="true">
                <div className="upload-progress-bar" />
              </div>
            )}
          </div>
        )}
      </label>

      {error ? (
        <div className="toast error" role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      ) : null}
    </section>
  );
}
