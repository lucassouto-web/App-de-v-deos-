import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { disconnect } from "../api/client";
import { CheckMarkIcon, ShieldCheckIcon } from "../components/Icons";
import { ConnectButton, guide } from "../components/AccountConnection";
import { NetworkIcon } from "../components/NetworkIcon";
import { useAccounts, useStudio } from "../studio";
import {
  readTikTokDiagnostic,
  tiktokStages,
  type TikTokDetail,
} from "../tiktokDiagnostic";
import { networks, NETWORK_LABELS, type SocialNetwork } from "../types";

function TikTokAlert({ detail }: { detail: TikTokDetail }) {
  const { stage, error, logId, checks } = detail;
  return (
    <div className="toast error tiktok-diagnostic" role="alert">
      <strong>TikTok · Falha na conexão</strong>
      <div>
        Etapa: <strong>{stage}</strong>
      </div>
      <div>
        Código de erro: <code>{error ?? "Não informado"}</code>
      </div>
      <div>
        log_id: <code>{logId ?? "Não informado"}</code>
      </div>
      {checks && (
        <div className="secret-checks">
          <strong>TIKTOK_CLIENT_SECRET</strong> (sem espaços nas pontas)
          <ul>
            <li>
              É igual ao nome da variável?{" "}
              <strong>{checks.isName ? "Sim" : "Não"}</strong>
            </li>
            <li>
              Está vazio? <strong>{checks.empty ? "Sim" : "Não"}</strong>
            </li>
            <li>
              Contém caracteres além de letras e números?{" "}
              <strong>{checks.nonAlphanumeric ? "Sim" : "Não"}</strong>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

export function CredentialsPage() {
  const state = useAccounts();
  const { accounts, error, loading, reload } = state;
  const { draft } = useStudio();
  const hasDraft = !!(
    draft.media ||
    draft.title ||
    draft.caption ||
    draft.selected.length
  );
  const [params] = useSearchParams();
  const open = params.get("rede");
  const [busy, setBusy] = useState<SocialNetwork | null>(null);
  const [issue, setIssue] = useState("");
  const [result, setResult] = useState(
    () => new URLSearchParams(location.search),
  );
  const returned = accounts.find((a) => a.network === result.get("network"));
  const oauth = result.get("oauth");
  const isTikTok = result.get("network") === "tiktok";
  const [detail] = useState(() =>
    isTikTok && (oauth === "failed" || oauth === "denied")
      ? readTikTokDiagnostic(params)
      : undefined,
  );
  const diagnostic =
    isTikTok &&
    (oauth === "connected" && returned && !returned.connected
      ? { stage: tiktokStages.save }
      : detail);
  useEffect(() => {
    if (result.has("oauth"))
      history.replaceState(
        history.state,
        "",
        location.pathname +
          (isTikTok && detail ? "#/credenciais" : location.hash),
      );
  }, [result, isTikTok, detail]);
  useEffect(() => {
    if (open && !loading)
      document
        .getElementById(`connect-${open}`)
        ?.scrollIntoView({ block: "start" });
  }, [open, loading]);
  async function remove(n: SocialNetwork) {
    if (
      !window.confirm(
        `Desconectar ${NETWORK_LABELS[n]}? Os agendamentos desta conta não serão enviados.`,
      )
    )
      return;
    setIssue("");
    setResult(new URLSearchParams());
    setBusy(n);
    try {
      await disconnect(n);
      await reload();
    } catch (e) {
      setIssue(
        e instanceof Error ? e.message : "Não foi possível alterar a conexão.",
      );
    } finally {
      setBusy(null);
    }
  }
  function refresh() {
    setResult(new URLSearchParams());
    setIssue("");
    void reload();
  }
  return (
    <main className="panel accounts">
      <div className="page-head">
        <div>
          <span className="eyebrow">Conexões oficiais</span>
          <h1>Minhas contas</h1>
        </div>
        <div className="trust-note">
          <ShieldCheckIcon />
          {loading
            ? "Verificando…"
            : error
              ? "Status não verificado"
              : `${accounts.filter((a) => a.connected).length} de ${networks.length} conectadas`}
        </div>
      </div>
      <p className="hint">
        {error
          ? "Você pode consultar as instruções de cada rede em Ver opções."
          : accounts.some((a) => !a.configured)
            ? "Configure a rede uma vez. Depois, toque em Conectar para escolher sua conta no site oficial."
            : "Escolha uma rede e autorize o PulsePost no site oficial. Não pedimos sua senha."}
      </p>
      {issue && (
        <p className="toast error" role="alert">
          {issue}
        </p>
      )}
      {error && !loading && (
        <div className="toast error row" role="alert">
          <span>Não foi possível consultar suas contas. {error}</span>
          <button type="button" className="btn btn-secondary" onClick={refresh}>
            Atualizar contas
          </button>
        </div>
      )}
      {diagnostic ? (
        <TikTokAlert detail={diagnostic} />
      ) : (
        returned &&
        oauth &&
        (oauth === "connected" && returned.connected ? (
          <p className="toast" role="status">
            <CheckMarkIcon />
            {NETWORK_LABELS[returned.network]} conectado.
          </p>
        ) : (
          <p className="toast error" role="alert">
            {oauth === "denied"
              ? "Autorização cancelada."
              : oauth === "invalid"
                ? "Solicitação expirada. Conecte novamente."
                : oauth === "unconfigured"
                  ? "Ative a integração antes de entrar."
                  : `Não foi possível conectar. ${guide[returned.network].info} Confira as permissões.`}
          </p>
        ))
      )}
      <div className="cred-grid">
        {networks.map((n) => {
          const account = accounts.find((a) => a.network === n);
          const help = guide[n];
          const configured = account?.configured;
          const connected = account?.connected;
          return (
            <article
              key={n}
              id={`connect-${n}`}
              className={`item cred-card cred-card-${n}`}
            >
              <div className="cred-head">
                <div className="cred-identity">
                  <NetworkIcon network={n} size="lg" />
                  <div>
                    <h2>{NETWORK_LABELS[n]}</h2>
                    <span className="cred-subtitle">{help.subtitle}</span>
                  </div>
                </div>
                <span
                  className={`status-tag ${connected ? "status-sent" : "status-pending"}`}
                >
                  {loading
                    ? "Verificando"
                    : !account
                      ? "Não verificada"
                      : connected
                        ? account.canPublish
                          ? "Conectada"
                          : "Manual"
                        : !configured
                          ? "Configuração pendente"
                          : account.needsReconnect
                            ? "Acesso expirado"
                            : "Pronta para conectar"}
                </span>
              </div>
              <p className="cred-desc">
                {account?.name ? <strong>{account.name}</strong> : help.info}
                {connected &&
                  !account.canPublish &&
                  " · Sem permissão para envio direto."}
              </p>
              <div className="row cred-actions">
                <ConnectButton network={n} state={state} disabled={!!busy} />
                {account?.connectionId && (
                  <button
                    className="btn btn-danger"
                    disabled={!!busy || loading}
                    onClick={() => remove(n)}
                  >
                    {busy === n ? "Desconectando…" : "Desconectar"}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <div className="row accounts-footer">
        <Link className="manage" to="/">
          {hasDraft ? "Voltar à publicação" : "Criar publicação"}
        </Link>
        {!error && (
          <button
            className="btn btn-secondary"
            disabled={loading}
            onClick={refresh}
          >
            Atualizar contas
          </button>
        )}
      </div>
    </main>
  );
}
