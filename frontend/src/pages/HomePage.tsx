import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { processQueue } from "../api/client";
import { PublishForm } from "../components/PublishForm";
import { UploadPanel } from "../components/UploadPanel";
import type { Publication, VideoAsset } from "../types";

export function HomePage() {
  const navigate = useNavigate();
  const [video, setVideo] = useState<VideoAsset | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  function onUploaded(
    next: VideoAsset | null,
    localUrl: string | null,
    seconds: number,
  ) {
    setDuration(seconds);
    setVideo(next);
    setPreviewUrl(localUrl);
  }

  function onPublished(publication: Publication) {
    if (publication.status === "scheduled") {
      navigate("/fila");
    } else {
      void processQueue().catch(() => {
        /* Layout retries pending jobs. */
      });
      navigate("/historico");
    }
  }

  return (
    <main className="home-grid">
      <UploadPanel
        video={video}
        previewUrl={previewUrl}
        duration={duration}
        onUploaded={onUploaded}
      />
      <PublishForm
        video={video}
        duration={duration}
        onPublished={onPublished}
      />
    </main>
  );
}
