import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PublishForm } from "../components/PublishForm";
import { UploadPanel } from "../components/UploadPanel";
import type { Publication, VideoAsset } from "../types";

export function HomePage() {
  const navigate = useNavigate();
  const [video, setVideo] = useState<VideoAsset | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  function onUploaded(next: VideoAsset, localUrl: string) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setVideo(next);
    setPreviewUrl(localUrl);
  }

  function onPublished(publication: Publication) {
    if (publication.status === "scheduled") {
      navigate("/fila");
    } else {
      navigate("/historico");
    }
  }

  return (
    <div className="home-grid">
      <UploadPanel
        video={video}
        previewUrl={previewUrl}
        onUploaded={onUploaded}
      />
      <PublishForm video={video} onPublished={onPublished} />
    </div>
  );
}
