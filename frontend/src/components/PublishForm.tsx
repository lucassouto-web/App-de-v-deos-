import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { createPublication, creatorInfo, listCredentials } from "../api/client";
import {
  NETWORK_LABELS,
  type CreatorInfo,
  type CredentialsPublicStatus,
  type Publication,
  type SocialNetwork,
  type VideoAsset,
} from "../types";
import { NetworkIcon } from "./NetworkIcon";

const privacyLabels: Record<string, string> = {
  PUBLIC_TO_EVERYONE: "Todos",
  MUTUAL_FOLLOW_FRIENDS: "Amigos",
  FOLLOWER_OF_CREATOR: "Seguidores",
  SELF_ONLY: "Somente eu",
};

interface Props {
  video: VideoAsset | null;
  duration: number;
  onPublished: (item: Publication) => void;
}

export function PublishForm({ video, duration, onPublished }: Props) {
  const [accounts, setAccounts] = useState<CredentialsPublicStatus[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [networks, setNetworks] = useState<SocialNetwork[]>([]);
  const [creator, setCreator] = useState<CreatorInfo | null>(null);
  const [manual, setManual] = useState(false);
  const [schedule, setSchedule] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const direct =
    networks.includes("tiktok") &&
    accounts.some((a) => a.network === "tiktok" && a.canPublish);
  useEffect(() => {
    listCredentials()
      .then((list) => {
        setAccounts(list);
        setLoaded(true);
      })
      .catch((e: unknown) =>
        setError(
          e instanceof Error
            ? `Não foi possível carregar as redes. ${e.message}`
            : "Não foi possível carregar as redes.",
        ),
      );
  }, []);
  useEffect(() => {
    let active = true;
    setCreator(null);
    setManual(false);
    if (direct)
      creatorInfo()
        .then((info) => {
          if (active && info.privacy.length) setCreator(info);
          else if (active) setManual(true);
        })
        .catch(() => {
          if (active) setManual(true);
        });
    return () => {
      active = false;
    };
  }, [direct]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!video || !duration || loading) return;
    const data = new FormData(event.currentTarget);
    const when = schedule ? new Date(String(data.get("when"))) : null;
    if (when && Number.isNaN(when.getTime())) {
      setError("Escolha uma data e hora válidas para o agendamento.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const item = await createPublication({
        videoId: video.id,
        duration,
        networks,
        title: String(data.get("title")),
        caption: String(data.get("caption")),
        connections: Object.fromEntries(
          accounts.map((a) => [a.network, a.connectionId]),
        ),
        youtubePrivacy: (data.get("youtube") || "private") as
          "private" | "unlisted" | "public",
        tiktokPrivacy: data.get("privacy")?.toString(),
        tiktokConsent: data.has("consent"),
        tiktokManual: manual,
        scheduledAt: when ? when.toISOString() : null,
      });
      onPublished(item);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível criar a publicação. Tente novamente.",
      );
    } finally {
      setLoading(false);
    }
  }

  const tooLong = direct && creator && duration > creator.maxDuration;
  const onlyManual =
    networks.length === 1 && networks.includes("tiktok") && (!direct || manual);
  return (
    <section className="panel">
      <div className="item-head">
        <h2>Publicar em</h2>
        <Link className="manage" to="/credenciais">
          Conectar contas →
        </Link>
      </div>
      <form onSubmit={submit}>
        {!loaded && !error && (
          <p className="hint" role="status">
            Carregando redes…
          </p>
        )}
        {loaded && !accounts.some((a) => a.canPublish) && (
          <p className="hint" role="note">
            Nenhuma conta conectada para envio direto.{" "}
            <Link to="/credenciais">Conecte uma conta</Link> ou use o TikTok
            com publicação manual.
          </p>
        )}
        {!video && (
          <p className="hint" role="note">
            Envie um vídeo para liberar a publicação.
          </p>
        )}
        <div className="destinations">
          {accounts.map(({ network: n, canPublish, name }) => (
            <label key={n}>
              <NetworkIcon network={n} />
              <span>
                {NETWORK_LABELS[n]}
                <small>
                  {canPublish
                    ? name
                    : n === "tiktok"
                      ? "Publicação manual"
                      : "Conecte a conta"}
                </small>
              </span>
              <input
                aria-label={NETWORK_LABELS[n]}
                type="checkbox"
                checked={networks.includes(n)}
                disabled={loading || (!canPublish && n !== "tiktok")}
                onChange={() =>
                  setNetworks((prev) =>
                    prev.includes(n)
                      ? prev.filter((v) => v !== n)
                      : [...prev, n],
                  )
                }
              />
            </label>
          ))}
        </div>
        <label className="field">
          Título
          <input name="title" maxLength={100} placeholder="Título do vídeo" />
        </label>
        <label className="field">
          Legenda
          <textarea
            name="caption"
            maxLength={2200}
            placeholder="Escreva uma legenda…"
          />
        </label>
        {networks.includes("youtube") && (
          <label className="field">
            Visibilidade no YouTube
            <select name="youtube" defaultValue="private">
              <option value="private">Privado</option>
              <option value="unlisted">Não listado</option>
              <option value="public">Público</option>
            </select>
          </label>
        )}
        {networks.includes("instagram") && (
          <p className="hint">
            O Reel será publicado no perfil profissional selecionado.
          </p>
        )}
        {networks.includes("tiktok") &&
          (!direct || manual ? (
            <p className="hint">
              Envio direto indisponível. Conclua a publicação manualmente no
              TikTok seguindo o Histórico.
            </p>
          ) : !creator ? (
            <p className="hint">Consultando o TikTok…</p>
          ) : (
            <>
              <label className="field">
                Visibilidade no TikTok · {creator.name}
                <select name="privacy" required defaultValue="">
                  <option value="" disabled>
                    Escolha o público
                  </option>
                  {creator.privacy.map((p) => (
                    <option key={p} value={p}>
                      {privacyLabels[p]}
                    </option>
                  ))}
                </select>
              </label>
              {tooLong && (
                <p role="alert">
                  O limite desta conta é de {creator.maxDuration} segundos.
                </p>
              )}
              <p className="hint">Comentários, Dueto e Costurar desativados.</p>
              <label className="choice" key={video?.id}>
                <input type="checkbox" name="consent" required />
                <span>
                  Autorizo o envio deste vídeo não comercial e aceito a{" "}
                  <a
                    href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en"
                    target="_blank"
                    rel="noreferrer"
                  >
                    confirmação de uso de música do TikTok
                  </a>
                  .
                </span>
              </label>
            </>
          ))}
        <label className="choice">
          <input
            type="checkbox"
            checked={schedule}
            onChange={(e) => setSchedule(e.target.checked)}
          />
          Agendar publicação
        </label>
        {schedule && (
          <div className="field">
            <input
              type="datetime-local"
              name="when"
              aria-label="Data e hora local"
              required
            />
            <small>
              Horário do dispositivo. Mantenha o app aberto para executar a fila
              no horário escolhido.
            </small>
          </div>
        )}
        <button
          className="btn btn-primary"
          type="submit"
          disabled={
            loading ||
            !video ||
            !duration ||
            !networks.length ||
            !!tooLong ||
            (direct && !manual && !creator)
          }
        >
          {loading
            ? "Enviando…"
            : schedule
              ? "Agendar"
              : onlyManual
                ? "Ver instruções"
                : "Publicar agora"}
        </button>
        {error && (
          <p className="toast error" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
