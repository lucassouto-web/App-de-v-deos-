import { useRef, useState, type DragEvent } from "react";
import { uploadVideo } from "../api/client";
import type { VideoAsset } from "../types";
import { VideoPreview } from "./VideoPreview";

interface Props {
  video: VideoAsset | null;
  previewUrl: string | null;
  onUploaded: (video: VideoAsset, localUrl: string) => void;
}

export function UploadPanel({ video, previewUrl, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setLoading(true);
    const localUrl = URL.createObjectURL(file);
    try {
      const uploaded = await uploadVideo(file);
      onUploaded(uploaded, localUrl);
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

      <div
        className={`dropzone${dragging ? " dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/quicktime,video/webm,video/x-msvideo"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        <div>
          <strong>{loading ? "Enviando…" : "Solte o vídeo aqui"}</strong>
          <p>MP4, MOV, WebM ou AVI · até 512 MB</p>
        </div>
      </div>

      {error ? <div className="toast error">{error}</div> : null}

      {previewUrl ? (
        <VideoPreview src={previewUrl} fileName={video?.originalName} />
      ) : null}
    </section>
  );
}
