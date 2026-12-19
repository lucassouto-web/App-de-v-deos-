import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  discardUpload,
  requestQueueRun,
} from "../api/client";
import { PublishForm } from "../components/PublishForm";
import { UploadPanel } from "../components/UploadPanel";
import type { Publication, VideoAsset } from "../types";

export function HomePage() {
  const navigate = useNavigate();
  const [video, setVideo] = useState<VideoAsset | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const unpublished = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );
  // Leaving the page loses the upload reference, so free its server slot.
  useEffect(
    () => () => {
      if (unpublished.current) discardUpload(unpublished.current);
      unpublished.current = null;
    },
    [],
  );

  function onUploaded(
    next: VideoAsset | null,
    localUrl: string | null,
    seconds: number,
  ) {
    if (unpublished.current && unpublished.current !== next?.id)
      discardUpload(unpublished.current);
    unpublished.current = next?.id ?? null;
    setDuration(seconds);
    setVideo(next);
    setPreviewUrl(localUrl);
  }

  function onPublished(publication: Publication) {
    unpublished.current = null;
    if (publication.status === "scheduled") {
      navigate("/fila");
    } else {
      requestQueueRun();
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
