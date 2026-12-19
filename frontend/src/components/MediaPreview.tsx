function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function MediaPreview({
  src,
  fileName,
  size,
  duration,
  image,
}: {
  src: string;
  fileName?: string;
  size?: number;
  duration?: number;
  image?: boolean;
}) {
  return (
    <div className="preview-wrap">
      <div className="preview">
        {image ? (
          <img src={src} alt={fileName || "Imagem selecionada"} />
        ) : (
          <video src={src} controls playsInline preload="metadata" />
        )}
      </div>
      {(fileName || size || duration) && (
        <div className="preview-meta">
          <div className="preview-file">
            <span className="ready-dot" aria-hidden="true" />
            <span className="preview-name" title={fileName}>
              {fileName || "Vídeo selecionado"}
            </span>
          </div>
          <div className="preview-specs">
            {duration ? <span>{formatDuration(duration)}</span> : null}
            {size ? <span>{formatBytes(size)}</span> : null}
          </div>
        </div>
      )}
    </div>
  );
}
