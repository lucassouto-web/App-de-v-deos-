import { useState, type FormEvent } from "react";
import { createPublication } from "../api/client";
import {
  NETWORK_LABELS,
  type Publication,
  type SocialNetwork,
  type VideoAsset,
} from "../types";

interface Props {
  video: VideoAsset | null;
  onPublished: (publication: Publication) => void;
}

const ALL: SocialNetwork[] = ["youtube", "instagram", "tiktok"];

export function PublishForm({ video, onPublished }: Props) {
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [networks, setNetworks] = useState<SocialNetwork[]>([...ALL]);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function toggleNetwork(network: SocialNetwork) {
    setNetworks((prev) =>
      prev.includes(network)
        ? prev.filter((n) => n !== network)
        : [...prev, network],
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!video) {
      setError("Faça o upload do vídeo primeiro.");
      return;
    }
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const publication = await createPublication({
        videoId: video.id,
        title,
        caption,
        networks,
        scheduledAt:
          scheduleEnabled && scheduledAt
            ? new Date(scheduledAt).toISOString()
            : null,
      });
      onPublished(publication);
      setMessage(
        publication.status === "scheduled"
          ? "Agendado na fila."
          : "Publicação processada (stubs das APIs).",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao publicar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <h2>Publicar</h2>
      <p className="hint">Legenda, redes e agendamento opcional.</p>

      <form onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="title">Título</label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex.: Bastidores do lançamento"
          />
        </div>

        <div className="field">
          <label htmlFor="caption">Legenda</label>
          <textarea
            id="caption"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Texto que vai junto do vídeo"
          />
        </div>

        <div className="field">
          <label>Redes</label>
          <div className="networks">
            {ALL.map((network) => (
              <label key={network}>
                <input
                  type="checkbox"
                  checked={networks.includes(network)}
                  onChange={() => toggleNetwork(network)}
                />
                {NETWORK_LABELS[network]}
              </label>
            ))}
          </div>
        </div>

        <div className="field">
          <label>
            <input
              type="checkbox"
              checked={scheduleEnabled}
              onChange={(e) => setScheduleEnabled(e.target.checked)}
            />{" "}
            Agendar publicação
          </label>
          {scheduleEnabled ? (
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              required={scheduleEnabled}
            />
          ) : null}
        </div>

        <div className="row">
          <button
            className="btn btn-primary"
            type="submit"
            disabled={loading || !video}
          >
            {loading
              ? "Enviando…"
              : scheduleEnabled
                ? "Agendar"
                : "Publicar agora"}
          </button>
        </div>
      </form>

      {message ? <div className="toast">{message}</div> : null}
      {error ? <div className="toast error">{error}</div> : null}
    </section>
  );
}
