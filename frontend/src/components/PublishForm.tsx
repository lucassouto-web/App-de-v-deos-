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
import {
  AlertIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckMarkIcon,
} from "./Icons";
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
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [networks, setNetworks] = useState<SocialNetwork[]>([]);
  const [creator, setCreator] = useState<CreatorInfo | null>(null);
  const [manual, setManual] = useState(false);
  const [schedule, setSchedule] = useState(false);
  const [titleLen, setTitleLen] = useState(0);
  const [captionLen, setCaptionLen] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const direct =
    networks.includes("tiktok") &&
    accounts.some((a) => a.network === "tiktok" && a.canPublish);

  useEffect(() => {
    listCredentials()
      .then(setAccounts)
      .catch((e: unknown) =>
        setError(
          e instanceof Error
            ? `Não foi possível carregar as redes. ${e.message}`
            : "Não foi possível carregar as redes.",
        ),
      )
      .finally(() => setLoadingAccounts(false));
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
          | "private"
          | "unlisted"
          | "public",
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
  const submitDisabled =
    loading ||
    !video ||
    !duration ||
    !networks.length ||
    !!tooLong ||
    (direct && !manual && !creator);

  const noDirectAccounts =
    !loadingAccounts &&
    accounts.length > 0 &&
    accounts.every((a) => !a.canPublish);

  let readinessHint = "";
  if (!video || !duration) {
    readinessHint = "Envie um vídeo no passo 1 para liberar a publicação.";
  } else if (!networks.length) {
    readinessHint = "Escolha ao menos uma rede acima.";
  } else if (direct && !manual && !creator) {
    readinessHint = "Verificando opções da conta TikTok…";
  }

  return (
    <section className="panel panel-studio">
      <div className="panel-head">
        <div>
          <span className="eyebrow">02 · Publicação</span>
          <h2>Publicar em</h2>
        </div>
        <Link className="manage" to="/credenciais">
          Conectar contas
          <ArrowRightIcon />
        </Link>
      </div>

      <form onSubmit={submit}>
        <div className="destinations" role="group" aria-label="Redes de destino">
          {loadingAccounts &&
            [0, 1, 2].map((idx) => (
              <div key={idx} className="dest-skeleton" aria-hidden="true" />
            ))}
          {accounts.map(({ network: n, canPublish, name }) => {
            const checked = networks.includes(n);
            const isDisabled = loading || (!canPublish && n !== "tiktok");
            return (
              <label
                key={n}
                className="dest-card"
                data-checked={checked ? "true" : "false"}
                data-disabled={isDisabled ? "true" : "false"}
              >
                <NetworkIcon network={n} size="md" />
                <span className="dest-info">
                  <span className="dest-name">{NETWORK_LABELS[n]}</span>
                  <small className={canPublish ? "dest-ready" : undefined}>
                    {canPublish
                      ? name
                      : n === "tiktok"
                        ? "Publicação manual assistida"
                        : "Conecte a conta para ativar"}
                  </small>
                </span>
                <input
                  className="sr-checkbox"
                  aria-label={NETWORK_LABELS[n]}
                  type="checkbox"
                  checked={checked}
                  disabled={isDisabled}
                  onChange={() =>
                    setNetworks((prev) =>
                      prev.includes(n)
                        ? prev.filter((v) => v !== n)
                        : [...prev, n],
                    )
                  }
                />
                <span className="dest-check" aria-hidden="true">
                  {checked && <CheckMarkIcon />}
                </span>
              </label>
            );
          })}
        </div>

        {noDirectAccounts && (
          <div className="inline-note">
            <span>Nenhuma conta conectada para envio direto.</span>
            <Link to="/credenciais" className="inline-note-link">
              Ativar em Contas
              <ArrowRightIcon />
            </Link>
          </div>
        )}

        <div className="field-group">
          <label className="field">
            <span className="field-label">
              <span>Título</span>
              <span className="char-count">{titleLen}/100</span>
            </span>
            <input
              name="title"
              maxLength={100}
              placeholder="Ex.: Bastidores da gravação de hoje"
              onChange={(e) => setTitleLen(e.target.value.length)}
            />
          </label>
          <label className="field">
            <span className="field-label">
              <span>Legenda</span>
              <span className="char-count">{captionLen}/2200</span>
            </span>
            <textarea
              name="caption"
              maxLength={2200}
              placeholder="Escreva a legenda e as hashtags do vídeo…"
              onChange={(e) => setCaptionLen(e.target.value.length)}
            />
          </label>
        </div>

        {networks.includes("youtube") && (
          <div className="platform-box">
            <div className="platform-box-head">
              <NetworkIcon network="youtube" size="xs" />
              <span>YouTube</span>
            </div>
            <label className="field field-compact">
              <span className="field-label">Visibilidade no YouTube</span>
              <select name="youtube" defaultValue="private">
                <option value="private">Privado</option>
                <option value="unlisted">Não listado</option>
                <option value="public">Público</option>
              </select>
            </label>
          </div>
        )}

        {networks.includes("instagram") && (
          <div className="platform-box">
            <div className="platform-box-head">
              <NetworkIcon network="instagram" size="xs" />
              <span>Instagram Reels</span>
            </div>
            <p className="platform-box-note">
              O Reel será publicado no perfil profissional selecionado.
            </p>
          </div>
        )}

        {networks.includes("tiktok") && (
          <div className="platform-box">
            <div className="platform-box-head">
              <NetworkIcon network="tiktok" size="xs" />
              <span>TikTok{creator ? ` · ${creator.name}` : ""}</span>
            </div>
            {!direct || manual ? (
              <p className="platform-box-note">
                Envio direto indisponível. Conclua a publicação manualmente no
                TikTok seguindo o Histórico.
              </p>
            ) : !creator ? (
              <p className="platform-box-note">Consultando o TikTok…</p>
            ) : (
              <>
                <label className="field field-compact">
                  <span className="field-label">
                    Visibilidade no TikTok · {creator.name}
                  </span>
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
                  <p className="toast error" role="alert">
                    <AlertIcon />
                    <span>
                      O limite desta conta é de {creator.maxDuration} segundos.
                    </span>
                  </p>
                )}
                <p className="platform-box-note">
                  Comentários, Dueto e Costurar desativados.
                </p>
                <label className="choice choice-legal" key={video?.id}>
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
            )}
          </div>
        )}

        <div className="schedule-box" data-open={schedule ? "true" : "false"}>
          <label className="choice choice-toggle">
            <input
              type="checkbox"
              checked={schedule}
              onChange={(e) => setSchedule(e.target.checked)}
            />
            <CalendarIcon />
            <span className="choice-toggle-text">
              <strong>Agendar publicação</strong>
              <small>Defina data e hora para envio automático</small>
            </span>
          </label>
          {schedule && (
            <div className="field field-schedule">
              <input
                type="datetime-local"
                name="when"
                aria-label="Data e hora local"
                required
              />
              <small className="field-help">
                Horário do dispositivo. Mantenha o app aberto para executar a
                fila no horário escolhido.
              </small>
            </div>
          )}
        </div>

        <div className="submit-area">
          <button
            className="btn btn-primary btn-submit"
            type="submit"
            disabled={submitDisabled}
          >
            {loading
              ? "Enviando…"
              : schedule
                ? "Agendar publicação"
                : onlyManual
                  ? "Ver instruções"
                  : "Publicar agora"}
          </button>
          {readinessHint && !loading && (
            <p className="submit-hint">{readinessHint}</p>
          )}
        </div>

        {error && (
          <p className="toast error" role="alert">
            <AlertIcon />
            <span>{error}</span>
          </p>
        )}
      </form>
    </section>
  );
}
