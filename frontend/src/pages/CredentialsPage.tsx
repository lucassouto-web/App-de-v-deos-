import { useEffect, useState } from "react";
import { disconnect, getAuthUrl, listCredentials } from "../api/client";
import {
  AlertIcon,
  CheckMarkIcon,
  CopyIcon,
  ShieldCheckIcon,
} from "../components/Icons";
import { NetworkIcon } from "../components/NetworkIcon";
import {
  NETWORK_LABELS,
  type CredentialsPublicStatus,
  type SocialNetwork,
} from "../types";

const guide = {
  youtube: {
    provider: "Google",
    subtitle: "Canal · YouTube Data API",
    console: "https://console.cloud.google.com/apis/credentials",
    info: "Selecione o canal e autorize a consulta e o envio de vídeos.",
    steps:
      "Ative a YouTube Data API v3 no Google Cloud e crie um cliente OAuth do tipo Aplicativo da Web.",
    keys: "YOUTUBE_CLIENT_ID e YOUTUBE_CLIENT_SECRET",
  },
  instagram: {
    provider: "Facebook",
    subtitle: "Reels · Conta profissional Meta",
    console: "https://developers.facebook.com/apps/",
    info: "Para Reels, selecione uma só Página vinculada à conta profissional do Instagram.",
    steps:
      "Na Meta, configure o Facebook Login for Business com token de usuário e as permissões instagram_basic, instagram_content_publish, pages_show_list e pages_read_engagement. Use o ID e o segredo do app Meta e o ID da configuração.",
    keys: "INSTAGRAM_CLIENT_ID, INSTAGRAM_CLIENT_SECRET e META_CONFIG_ID",
  },
  tiktok: {
    provider: "TikTok",
    subtitle: "Perfil · Content Posting API",
    console: "https://developers.tiktok.com/apps/",
    info: "Se o envio direto não estiver liberado, você pode concluir a postagem no TikTok.",
    steps:
      "Habilite Login Kit para Web e Content Posting API no TikTok for Developers. Solicite user.info.basic e video.publish.",
    keys: "TIKTOK_CLIENT_KEY e TIKTOK_CLIENT_SECRET",
  },
};

function Setup({ account }: { account: CredentialsPublicStatus }) {
  const [copy, setCopy] = useState("Copiar");
  const help = guide[account.network];

  async function copyUri() {
    try {
      await navigator.clipboard.writeText(account.redirectUri);
      setCopy("Copiado");
      window.setTimeout(() => setCopy("Copiar"), 2400);
    } catch {
      setCopy("Selecione o endereço para copiar");
    }
  }

  return (
    <details className="setup">
      <summary>
        <span>
          {account.configured ? "Ver configuração OAuth" : "Como ativar o login"}
        </span>
      </summary>
      <ol>
        <li>
          {help.steps}{" "}
          <a href={help.console} target="_blank" rel="noreferrer">
            Abrir painel ↗
          </a>
        </li>
        <li>
          Cadastre este endereço de redirecionamento:
          <div className="callback">
            <code>{account.redirectUri}</code>
            <button type="button" onClick={copyUri}>
              <CopyIcon />
              <span>{copy}</span>
            </button>
          </div>
        </li>
        <li>
          Salve <strong>{help.keys}</strong> em{" "}
          <a
            href="https://cursor.com/dashboard/apps/security/secrets"
            target="_blank"
            rel="noreferrer"
          >
            App Secrets ↗
          </a>{" "}
          e atualize esta página.
        </li>
      </ol>
    </details>
  );
}

export function CredentialsPage() {
  const [accounts, setAccounts] = useState<CredentialsPublicStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<SocialNetwork | null>(null);
  const [error, setError] = useState("");
  const [result] = useState(() => new URLSearchParams(location.search));
  const network = accounts.find((a) => a.network === result.get("network"));
  const oauth = result.get("oauth");

  useEffect(() => {
    if (result.has("oauth"))
      history.replaceState(
        history.state,
        "",
        location.pathname + location.hash,
      );
    listCredentials()
      .then(setAccounts)
      .catch(() =>
        setError("Não foi possível carregar as contas. Atualize a página."),
      )
      .finally(() => setLoading(false));
  }, [result]);

  async function act(n: SocialNetwork, remove = false) {
    if (
      remove &&
      !window.confirm(
        "Desconectar do PulsePost? Os agendamentos desta conta não serão enviados.",
      )
    )
      return;
    setBusy(n);
    setError("");
    try {
      if (!remove) {
        const { url } = await getAuthUrl(n);
        window.location.assign(url);
        return;
      }
      await disconnect(n);
      setAccounts(await listCredentials());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível alterar a conexão.",
      );
    }
    setBusy(null);
  }

  const connectedCount = accounts.filter((a) => a.connected).length;

  return (
    <main className="panel accounts">
      <div className="page-head">
        <div>
          <span className="eyebrow">Conexões oficiais</span>
          <h1>Minhas contas</h1>
          <p className="hint">
            Faça login no site oficial de cada rede. O PulsePost nunca recebe
            sua senha.
          </p>
        </div>
        <div className="trust-note">
          <ShieldCheckIcon />
          <span>
            {loading
              ? "Verificando…"
              : `${connectedCount} de ${accounts.length || 3} conectadas`}
          </span>
        </div>
      </div>

      {error && (
        <p className="toast error" role="alert">
          <AlertIcon />
          <span>{error}</span>
        </p>
      )}

      {network &&
        oauth &&
        (oauth === "connected" ? (
          network.connected && (
            <p role="status" className="toast">
              <CheckMarkIcon />
              <span>
                {NETWORK_LABELS[network.network]} conectado com sucesso.
              </span>
            </p>
          )
        ) : (
          <p className="toast error" role="alert">
            <AlertIcon />
            <span>
              {oauth === "denied"
                ? "Autorização cancelada."
                : oauth === "invalid"
                  ? "A solicitação expirou ou já foi usada. Conecte novamente."
                  : oauth === "unconfigured"
                    ? `O login do ${NETWORK_LABELS[network.network]} não está configurado no servidor. Siga "Como ativar o login" abaixo.`
                    : `Não foi possível conectar. ${guide[network.network].info} Confira as permissões e tente novamente.`}
            </span>
          </p>
        ))}

      {loading && !error && (
        <div className="cred-grid" role="status" aria-label="Carregando contas">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="cred-skeleton" aria-hidden="true" />
          ))}
        </div>
      )}

      {accounts.length > 0 && accounts.every((a) => !a.configured) && (
        <p className="toast" role="status">
          Nenhuma rede está configurada no servidor ainda. Abra "Como ativar o
          login" em cada rede, salve as credenciais do aplicativo em App Secrets
          e atualize esta página. Sem isso, o TikTok continua disponível apenas
          com publicação manual.
        </p>
      )}

      <div className="cred-grid">
        {accounts.map((account) => {
          const n = account.network;
          const help = guide[n];
          const statusClass = account.needsReconnect
            ? "status-manual_required"
            : account.connected
              ? account.canPublish
                ? "status-sent"
                : "status-manual_required"
              : "status-pending";
          const statusLabel = account.needsReconnect
            ? "Reconectar"
            : account.connected
              ? account.canPublish
                ? "Conectada"
                : "Manual"
              : account.configured
                ? "Desconectada"
                : "Falta configurar";

          return (
            <article key={n} className={`item cred-card cred-card-${n}`}>
              <div className="cred-head">
                <div className="cred-identity">
                  <NetworkIcon network={n} size="lg" />
                  <div>
                    <h2>{NETWORK_LABELS[n]}</h2>
                    <span className="cred-subtitle">{help.subtitle}</span>
                  </div>
                </div>
                <span className={`status-tag ${statusClass}`}>
                  <span className="status-dot" aria-hidden="true" />
                  {statusLabel}
                </span>
              </div>

              {account.name && (
                <div className="connected-profile">
                  <span className="connected-profile-label">Perfil ativo</span>
                  <strong>{account.name}</strong>
                </div>
              )}

              <p className="cred-desc">{help.info}</p>

              {!account.configured && (
                <p className="hint" role="note">
                  Login indisponível: falta configurar{" "}
                  {account.missingKeys.length ? (
                    account.missingKeys.map((k, i) => (
                      <span key={k}>
                        {i > 0 && ", "}
                        <code>{k}</code>
                      </span>
                    ))
                  ) : (
                    <strong>{help.keys}</strong>
                  )}{" "}
                  no servidor.
                </p>
              )}

              {account.configured && (
                <div className="row cred-actions">
                  <button
                    className="btn btn-primary"
                    disabled={!!busy}
                    onClick={() => act(n)}
                  >
                    {busy === n
                      ? "Aguarde…"
                      : account.connectionId
                        ? "Reconectar"
                        : `Entrar com ${help.provider}`}
                  </button>
                  {account.connectionId && (
                    <button
                      className="btn btn-danger"
                      disabled={!!busy}
                      onClick={() => act(n, true)}
                    >
                      Desconectar
                    </button>
                  )}
                </div>
              )}

              <Setup account={account} />
            </article>
          );
        })}
      </div>
    </main>
  );
}
