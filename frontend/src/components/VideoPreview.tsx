export function VideoPreview({
  src,
  fileName,
}: {
  src: string;
  fileName?: string;
}) {
  return (
    <div>
      <div className="preview">
        <video src={src} controls playsInline preload="metadata" />
      </div>
      {fileName ? (
        <p className="item-meta" style={{ textAlign: "center", marginTop: 8 }}>
          {fileName}
        </p>
      ) : null}
    </div>
  );
}
