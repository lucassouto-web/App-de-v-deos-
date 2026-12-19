import { useEffect, useState } from "react";
import { disconnect, getAuthUrl, listCredentials } from "../api/client";
import {
  NETWORK_LABELS,
  type CredentialsPublicStatus,
  type SocialNetwork,
} from "../types";
import { NetworkIcon } from "../components/NetworkIcon";

const guide = {
  youtube: {
    provider: "Google",
    console: "https://console.cloud.google.com/apis/credentials",
    info: "Selecione o canal e autorize a consulta e o envio de vídeos.",
    steps:
      "Ative a YouTube Data API v3 no Google Cloud e crie um cliente OAuth do tipo Aplicativo da Web.",
    keys: "YOUTUBE_CLIENT_ID e YOUTUBE_CLIENT_SECRET",
  },
  instagram: {
    provider: "Facebook",
    console: "https://developers.facebook.com/apps/",
    info: "Para Reels, selecione uma só Página vinculada à conta profissional do Instagram.",
    steps:
      "Na Meta, configure o Facebook Login for Business com token de usuário e as permissões instagram_basic, instagram_content_publish, pages_show_list e pages_read_engagement. Use o ID e o segredo do app Meta e o ID da configuração.",
    keys: "INSTAGRAM_CLIENT_ID, INSTAGRAM_CLIENT_SECRET e META_CONFIG_ID",
  },
  tiktok: {
    provider: "TikTok",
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
    } catch {
      setCopy("Selecione o endereço para copiar");
    }
  }
  return (
    <details className="setup">
      <summary>
        {account.configured ? "Ver configuração" : "Como ativar o login"}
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
              {copy}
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
      );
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
  return (
    <main className="panel accounts">
      <h2>Minhas contas</h2>
      <p className="hint">
        Faça login no site de cada rede. O PulsePost não recebe sua senha.
      </p>
      {error && (
        <p className="toast error" role="alert">
          {error}
        </p>
      )}
      {network &&
        oauth &&
        (oauth === "connected" ? (
          network.connected && (
            <p role="status" className="toast">
              {NETWORK_LABELS[network.network]} conectado com sucesso.
            </p>
          )
        ) : (
          <p className="toast error" role="alert">
            {oauth === "denied"
              ? "Autorização cancelada."
              : oauth === "invalid"
                ? "A solicitação expirou ou já foi usada. Conecte novamente."
                : oauth === "unconfigured"
                  ? `O login do ${NETWORK_LABELS[network.network]} não está configurado no servidor. Siga "Como ativar o login" abaixo.`
                  : `Não foi possível conectar. ${guide[network.network].info} Confira as permissões e tente novamente.`}
          </p>
        ))}
      {!accounts.length && !error && <p role="status">Carregando contas…</p>}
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
          return (
            <article key={n} className="item">
              <div className="row">
                <NetworkIcon network={n} />
                <h3>{NETWORK_LABELS[n]}</h3>
                <span
                  className={`badge ${account.connected ? "badge-ok" : "badge-pending"}`}
                >
                  {account.needsReconnect
                    ? "Reconectar"
                    : account.connected
                      ? account.canPublish
                        ? "Conectada"
                        : "Manual"
                      : account.configured
                        ? "Desconectada"
                        : "Falta configurar"}
                </span>
              </div>
              <p>
                {account.name && <strong>{account.name} · </strong>}
                {help.info}
              </p>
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
                <div className="row">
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
