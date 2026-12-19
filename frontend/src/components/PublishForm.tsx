import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  createPublication,
  creatorInfo,
  discardUpload,
  listBoards,
  requestQueueRun,
  uploadMedia,
} from "../api/client";
import { blankDraft, useAccounts, useStudio } from "../studio";
import {
  delivery,
  networks,
  NETWORK_LABELS,
  type Board,
  type CreatorInfo,
  type SocialNetwork,
} from "../types";
import { CalendarIcon, CheckMarkIcon, ArrowRightIcon } from "./Icons";
import { NetworkIcon } from "./NetworkIcon";
import { ManualActions } from "./ManualActions";

const privacyLabels: Record<string, string> = {
  PUBLIC_TO_EVERYONE: "Todos",
  MUTUAL_FOLLOW_FRIENDS: "Amigos",
  FOLLOWER_OF_CREATOR: "Seguidores",
  SELF_ONLY: "Somente eu",
};
const names = (items: SocialNetwork[]) =>
  items.map((n) => NETWORK_LABELS[n]).join(", ");

function PinFields({ connection }: { connection: string }) {
  const [folders, setFolders] = useState<Board[] | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    setError(false);
    listBoards(connection)
      .then((data) => {
        if (active) setFolders(data);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [connection, attempt]);
  return (
    <div className="platform-box">
      <label className="field">
        Pasta do Pinterest
        <select name="board" required defaultValue="">
          <option disabled value="">
            {error
              ? "Falha ao carregar pastas"
              : !folders
                ? "Carregando pastas…"
                : folders.length
                  ? "Selecione uma pasta"
                  : "Crie uma pasta no Pinterest"}
          </option>
          {folders?.map((b) => (
            <option value={b.id} key={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      {(error || folders?.length === 0) && (
        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
        >
          Atualizar pastas
        </button>
      )}
      <label className="field">
        Texto alternativo (opcional)
        <input
          name="alt"
          maxLength={500}
          placeholder="Descreva a imagem para quem não pode vê-la"
        />
      </label>
    </div>
  );
}

export function PublishForm() {
  const { draft, setDraft, settings, pending, setPending } = useStudio();
  const { media, title, caption, selected, schedule, when } = draft;
  const kind = draft.kind ?? settings.media;
  const { accounts, loading, error: accountsError, reload } = useAccounts();
  const navigate = useNavigate();
  const [creator, setCreator] = useState<CreatorInfo | null>(null);
  const [fallback, setFallback] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const consent = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (consent.current) consent.current.checked = false;
  }, [media, caption]);
  useEffect(() => {
    // Reconfirm if reconnection changes delivery mode or the active profile.
    dialog.current?.close();
  }, [accounts, media]);
  const find = (n: SocialNetwork) => accounts.find((a) => a.network === n);
  const mode = (n: SocialNetwork) =>
    delivery(n, kind, !!find(n)?.canPublish && !(n === "tiktok" && fallback));
  const direct = selected.filter((n) => mode(n) === "direct");
  const manual = selected.filter((n) => mode(n) === "manual");
  const localOnly = !direct.length && !schedule;
  const tiktok =
    kind === "video" &&
    selected.includes("tiktok") &&
    find("tiktok")?.canPublish;
  const tikConnection = find("tiktok")?.connectionId;
  const pin = direct.includes("pinterest");
  const limit = pin ? 800 : 2200;
  const tooLong = !!(
    direct.includes("tiktok") &&
    creator &&
    media &&
    media.duration > creator.maxDuration
  );
  const needsCreator = direct.includes("tiktok") && !creator;
  useEffect(() => {
    let active = true;
    setCreator(null);
    setFallback(false);
    if (tiktok)
      creatorInfo()
        .then((info) => {
          if (active && info.privacy.length) setCreator(info);
          else if (active) setFallback(true);
        })
        .catch(() => {
          if (active) setFallback(true);
        });
    return () => {
      active = false;
    };
  }, [tiktok, tikConnection]);

  const blocked =
    pending ||
    !media ||
    !selected.length ||
    loading ||
    tooLong ||
    needsCreator ||
    caption.length > limit;
  const action = schedule
    ? direct.length
      ? "Agendar publicação"
      : "Agendar lembrete"
    : localOnly
      ? "Preparar compartilhamento"
      : "Publicar agora";
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked) return;
    setError("");
    if (
      schedule &&
      (!when ||
        +new Date(when) <= Date.now() ||
        +new Date(when) > Date.now() + 30 * 86400000)
    ) {
      setError("Escolha uma data futura nos próximos 30 dias.");
      return;
    }
    if (localOnly || settings.confirm || manual.length)
      dialog.current?.showModal();
    else void send();
  }

  async function send() {
    if (blocked || !form.current?.reportValidity() || !media) return;
    const data = new FormData(form.current);
    dialog.current?.close();
    setPending(true);
    setProgress(0);
    setError("");
    let uploadedId: string | undefined;
    try {
      const uploaded = await uploadMedia(media.file, setProgress);
      uploadedId = uploaded.id;
      const item = await createPublication({
        videoId: uploaded.id,
        duration: media.duration,
        title,
        caption,
        networks: selected,
        manualNetworks: manual,
        connections: Object.fromEntries(
          selected.map((n) => [n, find(n)?.connectionId ?? null]),
        ),
        youtubePrivacy: (data.get("youtube") || "private") as
          "private" | "unlisted" | "public",
        tiktokPrivacy: data.get("privacy")?.toString(),
        tiktokConsent: data.has("consent"),
        boardId: data.get("board")?.toString(),
        altText: data.get("alt")?.toString(),
        scheduledAt: schedule ? new Date(when).toISOString() : null,
      });
      setDraft(blankDraft);
      if (item.status !== "scheduled") requestQueueRun();
      navigate(item.status === "scheduled" ? "/fila" : "/historico");
    } catch (e) {
      if (uploadedId) discardUpload(uploadedId);
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível salvar a publicação.",
      );
    } finally {
      setProgress(null);
      setPending(false);
    }
  }
  return (
    <section className="panel panel-studio composer">
      <h2 className="step-title">
        <span>02</span>Detalhes da publicação
      </h2>
      <form ref={form} onSubmit={submit}>
        <fieldset disabled={pending}>
          <div className="field-group">
            <label className="field">
              <span className="field-label">
                Título <span className="char-count">{title.length}/100</span>
              </span>
              <input
                name="title"
                maxLength={100}
                value={title}
                placeholder="Dê um título ao seu post"
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label className="field">
              <span className="field-label">
                Legenda{" "}
                <span className="char-count">
                  {caption.length}/{limit}
                </span>
              </span>
              <textarea
                name="caption"
                maxLength={2200}
                value={caption}
                placeholder="Escreva sua legenda e adicione #hashtags"
                onChange={(e) =>
                  setDraft({ ...draft, caption: e.target.value })
                }
              />
            </label>
            {settings.signature && (
              <button
                className="manage signature"
                type="button"
                disabled={
                  caption.endsWith(settings.signature) ||
                  caption.length +
                    settings.signature.length +
                    (caption ? 2 : 0) >
                    limit
                }
                onClick={() =>
                  setDraft({
                    ...draft,
                    caption: [caption, settings.signature]
                      .filter(Boolean)
                      .join("\n\n"),
                  })
                }
              >
                + Inserir assinatura
              </button>
            )}
            {caption.length > limit && (
              <p className="toast error" role="alert">
                Reduza a legenda do Pin para até {limit} caracteres.
              </p>
            )}
          </div>
          <div className="panel-head">
            <h3>Publicar em</h3>
            <Link className="manage" to="/credenciais">
              Conectar contas <ArrowRightIcon />
            </Link>
          </div>
          <div
            className="destinations"
            role="group"
            aria-label="Redes de destino"
          >
            {networks.map((n) => {
              const checked = selected.includes(n);
              const disabled = mode(n) === "unsupported";
              return (
                <label
                  key={n}
                  className="dest-card"
                  data-checked={checked}
                  data-disabled={disabled}
                >
                  <NetworkIcon network={n} size="sm" />
                  <span className="dest-info">
                    <span className="dest-name">{NETWORK_LABELS[n]}</span>
                    <small className={mode(n) === "direct" ? "dest-ready" : ""}>
                      {disabled
                        ? "Só vídeo"
                        : loading
                          ? "Verificando…"
                          : mode(n) === "direct"
                            ? "Direto"
                            : "Manual"}
                    </small>
                  </span>
                  <input
                    className="sr-checkbox"
                    type="checkbox"
                    aria-label={NETWORK_LABELS[n]}
                    checked={checked}
                    disabled={disabled}
                    onChange={() => {
                      setError("");
                      setDraft({
                        ...draft,
                        kind,
                        selected: checked
                          ? selected.filter((v) => v !== n)
                          : [...selected, n],
                      });
                    }}
                  />
                  <span aria-hidden="true" className="dest-check">
                    {checked && <CheckMarkIcon />}
                  </span>
                </label>
              );
            })}
          </div>
          {accountsError && (
            <div className="toast error" role="alert">
              <span>
                {accountsError} Você ainda pode compartilhar manualmente.
              </span>
              <button
                className="btn btn-secondary"
                type="button"
                onClick={reload}
              >
                Tentar de novo
              </button>
            </div>
          )}
          {!loading && !!manual.length && (
            <div className="manual-note">
              <strong>{names(manual)} · Manual</strong>
              <p>
                {schedule ? "O lembrete aparecerá no Histórico. " : ""}Você
                conclui a postagem no app de cada rede.
              </p>
              {manual.map((n) => {
                if (delivery(n, kind, true) !== "direct")
                  return (
                    <p key={n}>
                      {NETWORK_LABELS[n]}: envio direto só de{" "}
                      {kind === "video" ? "imagens" : "vídeos"}.
                    </p>
                  );
                if (n === "tiktok" && fallback)
                  return (
                    <p key={n}>
                      Não foi possível confirmar o público no TikTok.
                    </p>
                  );
                return (
                  <Link
                    key={n}
                    className="manage"
                    to={`/credenciais?rede=${n}`}
                  >
                    Conectar {NETWORK_LABELS[n]} <ArrowRightIcon />
                  </Link>
                );
              })}
            </div>
          )}
          {direct.map((n) => (
            <div key={n} className="direct-profile">
              <NetworkIcon network={n} size="xs" />
              {NETWORK_LABELS[n]} · {find(n)?.name}
            </div>
          ))}
          {pin && (
            <PinFields
              key={find("pinterest")!.connectionId}
              connection={find("pinterest")!.connectionId!}
            />
          )}
          {direct.includes("youtube") && (
            <label key={settings.youtubePrivacy} className="field platform-box">
              Visibilidade no YouTube
              <select name="youtube" defaultValue={settings.youtubePrivacy}>
                <option value="private">Privado</option>
                <option value="unlisted">Não listado</option>
                <option value="public">Público</option>
              </select>
            </label>
          )}
          {direct.includes("instagram") && (
            <p className="platform-box-note platform-box">
              O vídeo será publicado como Reel no perfil profissional.
            </p>
          )}
          {needsCreator && <p role="status">Consultando opções do TikTok…</p>}
          {direct.includes("tiktok") && creator && (
            <div className="platform-box">
              <label className="field">
                Visibilidade no TikTok · {creator.name}
                <select required name="privacy" defaultValue="">
                  <option value="" disabled>
                    Escolha o público
                  </option>
                  {creator.privacy.map((p) => (
                    <option key={p} value={p}>
                      {privacyLabels[p] || p}
                    </option>
                  ))}
                </select>
              </label>
              {tooLong && (
                <p className="toast error" role="alert">
                  O limite desta conta é de {creator.maxDuration} segundos.
                </p>
              )}
              <p className="platform-box-note">
                Comentários, Dueto e Costurar desativados.
              </p>
              <label className="choice">
                <input
                  ref={consent}
                  type="checkbox"
                  name="consent"
                  required
                  disabled={!media}
                />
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
            </div>
          )}
          <div className="schedule-box" data-open={schedule}>
            <label className="choice choice-toggle">
              <CalendarIcon />
              <span className="choice-toggle-text">
                <strong>
                  {selected.length && !direct.length
                    ? "Agendar lembrete"
                    : "Agendar publicação"}
                </strong>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={schedule}
                onChange={(e) =>
                  setDraft({ ...draft, schedule: e.target.checked })
                }
              />
            </label>
            {schedule && (
              <label className="field field-schedule">
                Data e hora local
                <input
                  required
                  type="datetime-local"
                  value={when}
                  onChange={(e) => setDraft({ ...draft, when: e.target.value })}
                />
                <small className="field-help">
                  Deixe o PulsePost aberto e visível. Se a aba for suspensa, a
                  fila continua quando você voltar.
                </small>
              </label>
            )}
          </div>
          <div className="submit-area">
            <button
              type="submit"
              className="btn btn-primary btn-submit"
              disabled={blocked}
            >
              {progress !== null
                ? `Enviando… ${Math.floor(progress * 100)}%`
                : !selected.length
                  ? "Continuar"
                  : action}
              <ArrowRightIcon />
            </button>
            {progress !== null ? (
              <progress
                aria-label="Progresso do envio"
                value={progress}
                max={1}
              />
            ) : (
              (!media || !selected.length) && (
                <p className="submit-hint">
                  {!media
                    ? "Adicione um arquivo para continuar."
                    : "Selecione pelo menos uma rede."}
                </p>
              )
            )}
          </div>
          {error && (
            <p className="toast error" role="alert">
              {error}
            </p>
          )}
        </fieldset>
      </form>
      <dialog ref={dialog} className="review" aria-labelledby="review-title">
        <h2 id="review-title">
          {localOnly ? "Compartilhar manualmente" : "Revisar publicação"}
        </h2>
        <p className="review-name">{title || media?.file.name}</p>
        {!!direct.length && (
          <p>
            Envio direto:{" "}
            {direct
              .map((n) => `${NETWORK_LABELS[n]} (${find(n)?.name})`)
              .join(", ")}
            .
          </p>
        )}
        {schedule && (
          <p>
            {new Date(when).toLocaleString("pt-BR")} · horário do dispositivo
          </p>
        )}
        {!!manual.length && (
          <>
            <p className="hint">
              {names(manual)}:{" "}
              {schedule
                ? "apenas lembrete. Guarde o original."
                : "selecione o arquivo original e cole a legenda na rede. Nada é publicado automaticamente nesses destinos."}
            </p>
            {!schedule && (
              <ManualActions
                targets={manual}
                file={media?.file}
                image={kind === "image"}
                caption={caption}
                title={title}
              />
            )}
          </>
        )}
        {localOnly && (
          <p className="hint">
            Salvar no histórico envia o arquivo ao PulsePost e registra a etapa
            manual, sem marcar como publicado.
          </p>
        )}
        <div className="row review-buttons">
          <button
            className="btn btn-secondary"
            onClick={() => dialog.current?.close()}
          >
            Voltar
          </button>
          <button
            className={`btn ${localOnly ? "btn-secondary" : "btn-primary"}`}
            disabled={blocked}
            onClick={send}
          >
            {localOnly ? "Salvar no histórico" : action}
          </button>
        </div>
      </dialog>
    </section>
  );
}
