import { useEffect, useRef, useState } from "react";
import { getAuthUrl } from "../api/client";
import { CopyIcon } from "./Icons";
import { NetworkIcon } from "./NetworkIcon";
import { useStudio, type useAccounts } from "../studio";
import {
  oauthKeys,
  publishedOrigin,
  NETWORK_LABELS,
  type CredentialsPublicStatus,
  type SocialNetwork,
} from "../types";

export const guide = {
  youtube: {
    provider: "Google",
    subtitle: "Vídeos e Shorts",
    console: "https://console.cloud.google.com/apis/credentials",
    info: "Escolha a conta Google que administra o canal.",
    steps:
      "No Google Cloud, ative a YouTube Data API v3 e configure a tela de consentimento. Se o app estiver em teste, adicione seu e-mail aos usuários de teste. Crie um cliente OAuth do tipo Aplicativo da Web.",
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
  network,
  account,
}: {
  network: SocialNetwork;
  account?: CredentialsPublicStatus;
}) {
  const [copy, setCopy] = useState("Copiar");
  const help = guide[network];
  const redirect =
    account?.redirectUri ?? `${publishedOrigin}/api/oauth/${network}`;
  return (
    <div
      className="setup"
      role="region"
      aria-label={`Ativar ${NETWORK_LABELS[network]}`}
    >
      <strong>
        {account ? "Ative o login desta rede" : "Como configurar esta rede"}
      </strong>
      <p>
        O cadastro do PulsePost é feito uma vez por rede. Depois, você escolhe
        sua conta e autoriza o acesso no site do {help.provider}.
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
            <code>{redirect}</code>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(redirect);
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
          . Não use sua senha pessoal.{" "}
          {account ? "Ainda faltam:" : "Chaves necessárias:"}
          <div className="keys">
            {(account?.missingKeys ?? oauthKeys[network]).map((k) => (
              <code key={k}>{k}</code>
            ))}
          </div>
        </li>
      </ol>
    </div>
  );
}

export function ConnectButton({
  network,
  state,
  surface = "accounts",
  dirty = false,
  disabled = false,
}: {
  network: SocialNetwork;
  state: ReturnType<typeof useAccounts>;
  surface?: "accounts" | "profile" | "studio";
  dirty?: boolean;
  disabled?: boolean;
}) {
  const { accounts, loading, error, reload } = state;
  const account = accounts.find((a) => a.network === network);
  const { draft } = useStudio();
  const preserve =
    dirty ||
    draft.media ||
    draft.title ||
    draft.caption ||
    draft.selected.length ||
    draft.when ||
    draft.schedule;
  const modal = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState("");
  const [checked, setChecked] = useState(false);
  const [login, setLogin] = useState<{
    url: string;
    previous: string | null | undefined;
  } | null>(null);
  const label = NETWORK_LABELS[network];
  const action = loading
    ? "Verificando…"
    : busy
      ? "Abrindo…"
      : !account
        ? "Ver opções"
        : !account.configured
          ? "Configurar"
          : account.connectionId
            ? "Reconectar"
            : "Conectar";

  // Refresh only while returning to an open setup/login dialog, never start a
  // second OAuth attempt on focus. A new connection ID confirms a new grant.
  useEffect(() => {
    const resume = () => {
      if (modal.current?.open) void reload();
    };
    window.addEventListener("focus", resume);
    return () => window.removeEventListener("focus", resume);
  }, [reload]);
  const connected =
    login &&
    login.previous !== undefined &&
    account?.connected &&
    account.connectionId !== login.previous;
  async function startLogin() {
    setIssue("");
    setChecked(false);
    setBusy(true);
    try {
      const { url } = await getAuthUrl(network);
      if (!modal.current) return;
      if (!preserve) {
        window.location.assign(url);
        return;
      }
      setLogin({ url, previous: account?.connectionId });
      modal.current.showModal();
    } catch (err) {
      setIssue(
        err instanceof Error
          ? err.message
          : "Não foi possível iniciar o login.",
      );
      modal.current?.showModal();
      void reload();
    } finally {
      setBusy(false);
    }
  }
  const profile = surface === "profile";
  return (
    <>
      <button
        type="button"
        className={
          profile
            ? "account-link"
            : surface === "studio"
              ? "manage"
              : `btn ${account?.connected ? "btn-secondary" : "btn-primary"}`
        }
        disabled={busy || loading || disabled}
        onClick={() =>
          account?.configured ? startLogin() : modal.current?.showModal()
        }
      >
        {profile ? (
          <>
            <NetworkIcon network={network} size="sm" />
            {label}
            <span>{action}</span> ›
          </>
        ) : loading || busy ? (
          action
        ) : (
          `${action} ${!account ? "de " : ""}${label}`
        )}
      </button>
      <dialog
        className="review connection-dialog"
        ref={modal}
        aria-label={`Conexão do ${label}`}
        onClose={() => {
          setLogin(null);
          setIssue("");
          setChecked(false);
        }}
      >
        <div className="row">
          <NetworkIcon network={network} size="sm" />
          <h2>{label}</h2>
          <button
            type="button"
            className="manage"
            onClick={() => modal.current?.close()}
          >
            Fechar
          </button>
        </div>
        {issue && (
          <p className="toast error" role="alert">
            {issue}
          </p>
        )}
        {error && !loading && (
          <p className="toast error" role="alert">
            Não foi possível consultar as contas. {error}
          </p>
        )}
        {connected ? (
          <p className="toast" role="status">
            Conta conectada: {account.name || label}.
          </p>
        ) : login ? (
          <div className="setup">
            <p>
              Para manter suas alterações, autorize o acesso em outra aba e
              volte aqui. O link vale por 10 minutos.
            </p>
            <a
              className="manage"
              target="_blank"
              rel="noreferrer"
              href={login.url}
            >
              Entrar com {guide[network].provider} ↗
            </a>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={() => {
                modal.current?.close();
                void reload();
              }}
            >
              Voltar e atualizar conta
            </button>
          </div>
        ) : account?.configured ? (
          <div className="setup">
            <p>{guide[network].info}</p>
            <button
              type="button"
              className="btn btn-primary"
              disabled={loading || busy}
              onClick={startLogin}
            >
              Entrar com {guide[network].provider}
            </button>
          </div>
        ) : (
          <>
            {!account && !loading && (
              <div className="setup">
                <p>
                  Se a rede já estiver configurada, você pode iniciar o login.
                  Autorizar outra conta substitui o vínculo anterior.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={startLogin}
                >
                  Entrar com {guide[network].provider}
                </button>
              </div>
            )}
            <Setup network={network} account={account} />
            {checked && account && !loading && (
              <p role="status" className="hint">
                O PulsePost ainda não recebeu as chaves indicadas acima.
              </p>
            )}
            <button
              type="button"
              className="btn btn-primary"
              disabled={loading}
              onClick={() => {
                setChecked(true);
                setIssue("");
                void reload();
              }}
            >
              {loading ? "Verificando…" : "Verificar configuração"}
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
