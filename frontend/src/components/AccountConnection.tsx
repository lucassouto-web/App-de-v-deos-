import { useEffect, useRef, useState } from "react";
import { getAuthUrl } from "../api/client";
import { CopyIcon } from "./Icons";
import { NetworkIcon } from "./NetworkIcon";
import { useStudio, type useAccounts } from "../studio";
import {
  oauthKeys,
  publishedCallback,
  publishedOrigin,
  NETWORK_LABELS,
  type CredentialsPublicStatus,
  type SocialNetwork,
} from "../types";

const secretsUrl = "https://cursor.com/dashboard/apps/security/secrets";
const site = publishedOrigin;
const privacy = `${site}/#/privacidade`;
const terms = `${site}/#/termos`;

// Text between ** is shown in bold: exact names, fields and buttons.
type Step = {
  title: string;
  items: string[];
  copy?: [string, string][];
};
type Guide = {
  provider: string;
  subtitle: string;
  info: string;
  start: [string, string];
  before: string[];
  steps: (redirect: string) => Step[];
  keys: Record<string, string>;
  login: string;
};

export const guide: Record<SocialNetwork, Guide> = {
  youtube: {
    provider: "Google",
    subtitle: "Vídeos e Shorts",
    info: "Escolha a conta Google que administra o canal.",
    start: ["Abrir o Google Cloud", "https://console.cloud.google.com/"],
    before: [
      "Use o computador e entre com a **mesma conta Google do canal**.",
      "É grátis. Não precisa de cartão.",
      "Tudo acontece numa **única aba** do Google Cloud. Use a **barra de pesquisa do topo** para achar cada tela.",
    ],
    steps: (redirect) => [
      {
        title: "Criar o projeto",
        items: [
          "No topo, clique em **Selecionar projeto** e depois em **Novo projeto**.",
          "Em **Nome do projeto**, digite **PulsePost**.",
          "Clique em **Criar**. Espere uns segundos até **PulsePost** aparecer no topo.",
        ],
      },
      {
        title: "Ligar a API do YouTube",
        items: [
          "Na barra de pesquisa do topo, digite **YouTube Data API v3** e abra o resultado.",
          "Clique em **Ativar**.",
        ],
      },
      {
        title: "Criar a tela de permissão",
        items: [
          "Na barra de pesquisa, digite **Google Auth Platform** e abra.",
          "Clique em **Começar**.",
          "**Nome do app**: **PulsePost**. **E-mail para suporte**: o seu. Clique em **Próxima**.",
          "**Público**: marque **Externo**. Clique em **Próxima**.",
          "**Informações de contato**: o seu e-mail. Clique em **Próxima**.",
          "Marque **Concordo** e clique em **Continuar** e depois em **Criar**.",
        ],
      },
      {
        title: "Liberar o seu e-mail",
        items: [
          "No menu da esquerda, clique em **Público**.",
          "Em **Usuários de teste**, clique em **Add users**.",
          "Digite o **Gmail do seu canal** e clique em **Salvar**.",
        ],
      },
      {
        title: "Criar o cliente",
        items: [
          "No menu da esquerda, clique em **Clientes** e depois em **Criar cliente**.",
          "**Tipo de aplicativo**: **Aplicativo da Web**.",
          "**Nome**: **PulsePost**.",
          "Em **URIs de redirecionamento autorizados**, clique em **Adicionar URI** e cole o endereço abaixo. Se houver outro endereço do PulsePost, apague-o na **lixeira**.",
          "Clique em **Criar**.",
        ],
        copy: [["Endereço para colar", redirect]],
      },
      {
        title: "Copiar as duas chaves",
        items: [
          "Vai abrir uma janela. Copie o **ID do cliente** e a **Chave secreta do cliente** (guarde num bloco de notas).",
        ],
      },
    ],
    keys: {
      YOUTUBE_CLIENT_ID: "**ID do cliente** (termina em .apps.googleusercontent.com)",
      YOUTUBE_CLIENT_SECRET: "**Chave secreta do cliente** (começa com GOCSPX-)",
    },
    login:
      "Se aparecer **O Google não verificou este app**, clique em **Avançado** e em **Acessar PulsePost**. O app é seu, então é seguro. Marque **todas** as caixas do YouTube. A cada 7 dias o Google pode pedir para conectar de novo.",
  },
  instagram: {
    provider: "Facebook",
    subtitle: "Reels · Fotos manuais",
    info: "Use uma conta profissional vinculada a uma Página do Facebook.",
    start: ["Abrir a Meta for Developers", "https://developers.facebook.com/apps/"],
    before: [
      "Seu Instagram precisa ser **conta profissional** (no app: **Perfil** → **☰** → **Tipo de conta e ferramentas** → **Mudar para conta profissional**).",
      "Ele precisa estar ligado a uma **Página do Facebook** que você administra.",
      "Na primeira vez, a Meta pede para você virar **desenvolvedor**. É grátis: só aceitar.",
    ],
    steps: (redirect) => [
      {
        title: "Criar o app",
        items: [
          "Clique em **Criar app**.",
          "**Nome do app**: **PulsePost**. **E-mail**: o seu. Clique em **Avançar**.",
          "Em caso de uso, escolha **Outro** e clique em **Avançar**.",
          "Em tipo de app, escolha **Empresa** e clique em **Criar app**.",
        ],
      },
      {
        title: "Preencher o básico",
        items: [
          "No menu da esquerda: **Configurações do app** → **Básico**.",
          "Cole os dois endereços abaixo em **URL da Política de Privacidade** e **URL dos Termos de Serviço**.",
          "Clique em **Salvar alterações**.",
        ],
        copy: [
          ["Política de Privacidade", privacy],
          ["Termos de Serviço", terms],
        ],
      },
      {
        title: "Ligar o login",
        items: [
          "Volte ao **Painel**. Em **Adicionar produtos**, ache **Login do Facebook para Empresas** e clique em **Configurar**.",
          "Em **Configurações**, cole o endereço abaixo em **URIs de redirecionamento do OAuth válidos**.",
          "Clique em **Salvar alterações**.",
        ],
        copy: [["Endereço para colar", redirect]],
      },
      {
        title: "Criar a configuração",
        items: [
          "Ainda em **Login do Facebook para Empresas**, abra **Configurações** (Configurations) e clique em **Criar configuração**.",
          "**Nome**: **PulsePost**. **Tipo de token**: **Token de acesso do usuário**.",
          "Em permissões, marque **instagram_basic**, **instagram_content_publish**, **pages_show_list** e **pages_read_engagement**.",
          "Clique em **Criar** e copie o **ID da configuração**.",
        ],
      },
      {
        title: "Copiar as chaves",
        items: [
          "Volte em **Configurações do app** → **Básico**.",
          "Copie o **ID do app**.",
          "Em **Chave secreta do app**, clique em **Mostrar** e copie.",
        ],
      },
    ],
    keys: {
      INSTAGRAM_CLIENT_ID: "**ID do app** (só números)",
      INSTAGRAM_CLIENT_SECRET: "**Chave secreta do app**",
      META_CONFIG_ID: "**ID da configuração**",
    },
    login:
      "Na janela do Facebook, clique em **Editar acesso** e escolha **só a Página ligada ao seu Instagram**. Deixe todas as permissões ligadas.",
  },
  tiktok: {
    provider: "TikTok",
    subtitle: "Vídeos · Fotos manuais",
    info: "O envio direto depende das permissões da sua conta e do app.",
    start: ["Abrir o TikTok for Developers", "https://developers.tiktok.com/apps/"],
    before: [
      "Entre com a **mesma conta do TikTok** que vai publicar.",
      "O site é em inglês: os nomes em negrito são exatamente o que aparece na tela.",
      "Até o TikTok aprovar o app, os vídeos ficam **visíveis só para você**.",
    ],
    steps: (redirect) => [
      {
        title: "Criar o app",
        items: [
          "Clique em **Connect an app** (ou **Create app**). Se perguntar, escolha **Individual**.",
        ],
      },
      {
        title: "Preencher os dados",
        items: [
          "**App icon**: qualquer imagem quadrada.",
          "**App name**: **PulsePost**. **Category**: **Lifestyle**.",
          "**Description**: **Publica meus vídeos no TikTok**.",
          "Cole os endereços abaixo em **Terms of Service URL**, **Privacy Policy URL** e, em **Platforms**, marque **Web** e cole o site.",
        ],
        copy: [
          ["Site (Web)", site],
          ["Terms of Service URL", terms],
          ["Privacy Policy URL", privacy],
        ],
      },
      {
        title: "Ligar o login e a publicação",
        items: [
          "Clique em **Add products** e adicione **Login Kit** e **Content Posting API**.",
          "Em **Login Kit**, cole o endereço abaixo em **Redirect URI**.",
          "Em **Content Posting API**, ligue **Direct Post**.",
          "Em **Scopes**, confira **user.info.basic** e **video.publish** e clique em **Save**.",
        ],
        copy: [["Endereço para colar", redirect]],
      },
      {
        title: "Usar o modo de teste",
        items: [
          "No topo, troque **Production** por **Sandbox** e clique em **Create Sandbox**.",
          "No Sandbox, repita o passo 3.",
          "Em **Target Users**, adicione a sua conta do TikTok.",
        ],
      },
      {
        title: "Copiar as chaves",
        items: [
          "Ainda no **Sandbox**, copie o **Client key** e o **Client secret**.",
        ],
      },
    ],
    keys: {
      TIKTOK_CLIENT_KEY: "**Client key**",
      TIKTOK_CLIENT_SECRET: "**Client secret**",
    },
    login:
      "Entre com a conta que você colocou em **Target Users** e clique em **Authorize**.",
  },
  pinterest: {
    provider: "Pinterest",
    subtitle: "Pins de imagem · Vídeos manuais",
    info: "Escolha uma pasta para publicar suas imagens como Pins.",
    start: ["Abrir o Pinterest Developers", "https://developers.pinterest.com/apps/"],
    before: [
      "Sua conta precisa ser **comercial** (grátis: **Configurações** → **Gerenciamento de conta** → **Converter para conta comercial**).",
      "Tenha **pelo menos uma pasta** criada.",
      "O Pinterest **analisa o app antes de liberar**. Pode levar alguns dias.",
    ],
    steps: (redirect) => [
      {
        title: "Pedir o app",
        items: [
          "Clique em **Connect app**.",
          "**App name**: **PulsePost**. **Description**: **Publica minhas imagens como Pins**.",
          "Cole o site em **Company website** e o endereço de privacidade em **Privacy policy**.",
          "Envie e espere o **e-mail de aprovação**.",
        ],
        copy: [
          ["Company website", site],
          ["Privacy policy", privacy],
        ],
      },
      {
        title: "Colar o endereço de retorno",
        items: [
          "Depois de aprovado, clique em **Manage** no app **PulsePost**.",
          "Em **Redirect URIs**, cole o endereço abaixo, clique em **Add** e salve.",
        ],
        copy: [["Endereço para colar", redirect]],
      },
      {
        title: "Copiar as chaves",
        items: [
          "Na mesma página, copie o **App id**.",
          "Ao lado de **App secret key**, clique em **Show** e copie.",
        ],
      },
    ],
    keys: {
      PINTEREST_CLIENT_ID: "**App id**",
      PINTEREST_CLIENT_SECRET: "**App secret key**",
    },
    login:
      "Clique em **Give access**. Ao terminar, clique em **Voltar às contas**. Se os Pins não forem criados, peça **Upgrade access** na página do app.",
  },
};

function Rich({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\*\*(.+?)\*\*/g)
        .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
    </>
  );
}

function CopyValue({ label, value }: { label: string; value: string }) {
  const [state, setState] = useState("Copiar");
  return (
    <div className="callback">
      <span className="copy-label">{label}</span>
      <code>{value}</code>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setState("Copiado");
          } catch {
            setState("Selecione para copiar");
          }
        }}
      >
        <CopyIcon />
        {state}
      </button>
    </div>
  );
}

function Setup({
  network,
  account,
}: {
  network: SocialNetwork;
  account?: CredentialsPublicStatus;
}) {
  const help = guide[network];
  const redirect = account?.redirectUri ?? publishedCallback(network);
  const steps = help.steps(redirect);
  const missing = account?.missingKeys ?? oauthKeys[network];
  const keys = Object.entries(help.keys);
  return (
    <div
      className="setup guide"
      role="region"
      aria-label={`Ativar ${NETWORK_LABELS[network]}`}
    >
      <strong>Passo a passo: ativar o {NETWORK_LABELS[network]}</strong>
      <p>
        Faça <strong>uma vez só</strong>, no computador. Deixe esta janela
        aberta e abra o site abaixo <strong>em outra aba</strong>. Siga os
        passos na ordem.
      </p>
      <a
        className="btn btn-primary guide-start"
        href={help.start[1]}
        target="_blank"
        rel="noreferrer"
      >
        {help.start[0]} ↗
      </a>
      <div className="guide-before">
        <strong>Antes de começar</strong>
        <ul>
          {help.before.map((b) => (
            <li key={b}>
              <Rich text={b} />
            </li>
          ))}
        </ul>
      </div>
      <ol>
        {steps.map((step) => (
          <li key={step.title}>
            <strong>{step.title}</strong>
            <ul>
              {step.items.map((i) => (
                <li key={i}>
                  <Rich text={i} />
                </li>
              ))}
            </ul>
            {step.copy?.map(([label, value]) => (
              <CopyValue key={label} label={label} value={value} />
            ))}
          </li>
        ))}
        <li>
          <strong>Salvar as chaves no PulsePost</strong>
          <ul>
            <li>
              Clique em <strong>Abrir App Secrets</strong> (abre em outra aba).
            </li>
            <li>
              Para cada linha abaixo, clique em <strong>Add</strong>, cole o{" "}
              <strong>nome</strong> no primeiro campo e a{" "}
              <strong>chave copiada</strong> no segundo. Deixe o app{" "}
              <strong>pulsepost</strong> marcado e salve.
            </li>
            <li>Nunca cole as chaves aqui no chat.</li>
          </ul>
          {keys.map(([name, from]) => (
            <div key={name} className="key-row">
              <CopyValue
                label={missing.includes(name) ? "Nome" : "Nome (já salvo ✓)"}
                value={name}
              />
              <span className="hint">
                Valor: <Rich text={from} />
              </span>
            </div>
          ))}
          <a href={secretsUrl} target="_blank" rel="noreferrer">
            Abrir App Secrets ↗
          </a>
        </li>
        <li>
          <strong>Voltar aqui e conectar</strong>
          <ul>
            <li>
              Clique em <strong>Verificar configuração</strong> (no fim desta
              janela).
            </li>
            <li>
              Quando aparecer <strong>Conectar</strong>, clique e entre na sua
              conta.
            </li>
            <li>
              <Rich text={help.login} />
            </li>
          </ul>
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
