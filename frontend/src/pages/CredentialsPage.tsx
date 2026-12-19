import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { disconnect, getAuthUrl } from "../api/client";
import { CheckMarkIcon, CopyIcon, ShieldCheckIcon } from "../components/Icons";
import { NetworkIcon } from "../components/NetworkIcon";
import { useAccounts, useStudio } from "../studio";
import {
  networks,
  NETWORK_LABELS,
  type CredentialsPublicStatus,
  type SocialNetwork,
} from "../types";

const guide = {
  youtube: {
    provider: "Google",
    subtitle: "Vídeos e Shorts",
    console: "https://console.cloud.google.com/apis/credentials",
    info: "Escolha a conta Google que administra o canal.",
    steps:
      "Ative a YouTube Data API v3 no Google Cloud, configure a tela de consentimento e crie um cliente OAuth do tipo Aplicativo da Web.",
  },
  instagram: {
    provider: "Facebook",
    subtitle: "Reels · Fotos manuais",
    console: "https://developers.facebook.com/apps/",
    info: "Use uma conta profissional vinculada a uma Página do Facebook.",
    steps:
      "Na Meta, configure o Facebook Login for Business com token de usuário e as permissões instagram_basic, instagram_content_publish, pages_show_list e pages_read_engagement. Use o ID e o segredo do app Meta e o ID da configuração.",
  },
  tiktok: {
    provider: "TikTok",
    subtitle: "Vídeos · Fotos manuais",
    console: "https://developers.tiktok.com/apps/",
    info: "O envio direto depende das permissões da sua conta e do app.",
    steps:
      "Habilite Login Kit para Web e Content Posting API no TikTok for Developers. Solicite user.info.basic e video.publish.",
  },
  pinterest: {
    provider: "Pinterest",
    subtitle: "Pins de imagem · Vídeos manuais",
    console: "https://developers.pinterest.com/apps/",
    info: "Escolha uma pasta para publicar suas imagens como Pins.",
    steps:
      "Cadastre o aplicativo em My apps com uma conta comercial. Após a aprovação, abra Manage para obter App ID e App secret e configurar o retorno.",
  },
};

function Setup({
  account,
  reload,
}: {
  account: CredentialsPublicStatus;
  reload: () => void;
}) {
  const [copy, setCopy] = useState("Copiar");
  const help = guide[account.network];
  return (
    <div
      className="setup"
      role="region"
      aria-label={`Ativar ${NETWORK_LABELS[account.network]}`}
    >
      <strong>Antes do primeiro login</strong>
      <p>
        O responsável pelo PulsePost precisa cadastrar o aplicativo nesta rede
        uma vez. Depois, basta autorizar seu perfil pelo site oficial.
      </p>
      <ol>
        <li>
          {help.steps}{" "}
          <a href={help.console} target="_blank" rel="noreferrer">
            Abrir painel do {help.provider} ↗
          </a>
        </li>
        <li>
          Cadastre o endereço de retorno:
          <div className="callback">
            <code>{account.redirectUri}</code>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(account.redirectUri);
                  setCopy("Copiado");
                } catch {
                  setCopy("Selecione o endereço para copiar");
                }
              }}
            >
              <CopyIcon />
              {copy}
            </button>
          </div>
        </li>
        <li>
          Salve as chaves do aplicativo em{" "}
          <a
            href="https://cursor.com/dashboard/apps/security/secrets"
            target="_blank"
            rel="noreferrer"
          >
            App Secrets ↗
          </a>
          . Não use sua senha pessoal.
          <div className="keys">
            {account.missingKeys.map((k) => (
              <code key={k}>{k}</code>
            ))}
          </div>
        </li>
      </ol>
      <button className="btn btn-primary" onClick={reload}>
        Verificar configuração
      </button>
      <Link className="manage" to="/">
        Continuar no modo manual
      </Link>
    </div>
  );
}

export function CredentialsPage() {
  const { accounts, error, loading, reload } = useAccounts();
  const { draft } = useStudio();
  const hasDraft = !!(
    draft.media ||
    draft.title ||
    draft.caption ||
    draft.selected.length
  );
  const [params] = useSearchParams();
  const [open, setOpen] = useState<string | null>(params.get("rede"));
  const [busy, setBusy] = useState<SocialNetwork | null>(null);
  const [issue, setIssue] = useState("");
  const [login, setLogin] = useState<{
    network: SocialNetwork;
    url: string;
  } | null>(null);
  const [result] = useState(() => new URLSearchParams(location.search));
  const returned = accounts.find((a) => a.network === result.get("network"));
  const oauth = result.get("oauth");
  useEffect(() => {
    if (result.has("oauth"))
      history.replaceState(
        history.state,
        "",
        location.pathname + location.hash,
      );
  }, [result]);
  useEffect(() => {
    if (open && !loading)
      document
        .getElementById(`connect-${open}`)
        ?.scrollIntoView({ block: "start" });
  }, [open, loading]);
  async function act(n: SocialNetwork, remove = false) {
    if (
      remove &&
      !window.confirm(
        `Desconectar ${NETWORK_LABELS[n]}? Os agendamentos desta conta não serão enviados.`,
      )
    )
      return;
    setIssue("");
    setLogin(null);
    setBusy(n);
    try {
      if (remove) {
        await disconnect(n);
        await reload();
      } else {
        const { url } = await getAuthUrl(n);
        if (hasDraft) setLogin({ network: n, url });
        else window.location.assign(url);
      }
    } catch (e) {
      setIssue(
        e instanceof Error ? e.message : "Não foi possível alterar a conexão.",
      );
    } finally {
      setBusy(null);
    }
  }
  function refresh() {
    setLogin(null);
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
              ? "Sem conexão"
              : `${accounts.filter((a) => a.connected).length} de ${networks.length} conectadas`}
        </div>
      </div>
      <p className="hint">
        Conecte uma rede para publicar direto. Se ela ainda não estiver
        configurada, toque em Conectar para ver o passo a passo.
      </p>
      {(issue || error) && (
        <p className="toast error" role="alert">
          {issue || error}
        </p>
      )}
      {returned &&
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
        ))}
      <div className="cred-grid">
        {networks.map((n) => {
          const account = accounts.find((a) => a.network === n);
          const help = guide[n];
          const configured = account?.configured;
          const connected = account?.connected;
          const expanded = open === n && !configured && !!account;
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
                      ? "Indisponível"
                      : connected
                        ? account.canPublish
                          ? "Conectada"
                          : "Manual"
                        : account.needsReconnect
                          ? "Reconectar"
                          : configured
                            ? "Desconectada"
                            : "Falta ativar"}
                </span>
              </div>
              <p className="cred-desc">
                {account?.name ? <strong>{account.name}</strong> : help.info}
              </p>
              <div className="row cred-actions">
                <button
                  className={`btn ${connected || expanded ? "btn-secondary" : "btn-primary"}`}
                  disabled={!!busy || loading}
                  aria-expanded={account && !configured ? expanded : undefined}
                  onClick={() =>
                    !account
                      ? refresh()
                      : configured
                        ? act(n)
                        : setOpen(expanded ? null : n)
                  }
                >
                  {busy === n
                    ? "Aguarde…"
                    : !account && !loading
                      ? "Tentar novamente"
                      : expanded
                        ? "Fechar instruções"
                        : account?.connectionId
                          ? `Reconectar ${NETWORK_LABELS[n]}`
                          : `Conectar ${NETWORK_LABELS[n]}`}
                </button>
                {account?.connectionId && (
                  <button
                    className="btn btn-danger"
                    disabled={!!busy}
                    onClick={() => act(n, true)}
                  >
                    Desconectar
                  </button>
                )}
              </div>
              {expanded && <Setup account={account} reload={refresh} />}
              {login?.network === n && (
                <div className="setup">
                  <p>
                    Para preservar seu rascunho, entre em outra aba. Depois
                    volte aqui e atualize a conexão.
                  </p>
                  <a
                    className="manage"
                    target="_blank"
                    rel="noreferrer"
                    href={login.url}
                  >
                    Entrar com {help.provider} ↗
                  </a>
                  <button className="btn btn-secondary" onClick={refresh}>
                    Atualizar conexão
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
      <div className="row accounts-footer">
        <Link className="manage" to="/">
          {hasDraft ? "Voltar à publicação" : "Criar publicação"}
        </Link>
        <button
          className="btn btn-secondary"
          disabled={loading}
          onClick={refresh}
        >
          Atualizar contas
        </button>
      </div>
    </main>
  );
}
