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

const secretsUrl = "https://cursor.com/dashboard/apps/security/secrets";
const site = publishedOrigin;
const privacy = `${site}/#/privacidade`;
const terms = `${site}/#/termos`;

type Step = {
  title: string;
  text: string;
  items?: string[];
  copy?: [string, string][];
  link?: [string, string];
};
type Guide = {
  provider: string;
  subtitle: string;
  info: string;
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
    before: [
      "Use no computador a mesma conta Google dona do canal do YouTube.",
      "Não é preciso cartão de crédito nem pagar nada.",
    ],
    steps: (redirect) => [
      {
        title: "Crie um projeto no Google Cloud",
        text: "No topo da página, clique no seletor de projetos (ao lado do logo Google Cloud) e depois em “Novo projeto”.",
        items: [
          "Nome do projeto: PulsePost.",
          "Clique em “Criar” e aguarde a notificação.",
          "Volte ao seletor e confirme que o projeto PulsePost está selecionado.",
        ],
        link: [
          "Abrir Google Cloud",
          "https://console.cloud.google.com/projectcreate",
        ],
      },
      {
        title: "Ative a YouTube Data API v3",
        text: "Abra a biblioteca de APIs, pesquise “YouTube Data API v3”, abra o resultado e clique em “Ativar”.",
        link: [
          "Abrir a API",
          "https://console.cloud.google.com/apis/library/youtube.googleapis.com",
        ],
      },
      {
        title: "Configure a tela de consentimento",
        text: "Abra “Google Auth Platform” e clique em “Começar” (em versões antigas: APIs e serviços → Tela de consentimento OAuth).",
        items: [
          "Informações do app: nome PulsePost e seu e-mail como suporte. Avançar.",
          "Público: escolha “Externo”. Avançar.",
          "Dados de contato: seu e-mail. Avançar.",
          "Marque que concorda com a política e clique em “Criar”.",
        ],
        link: [
          "Abrir Google Auth Platform",
          "https://console.cloud.google.com/auth/overview",
        ],
      },
      {
        title: "Adicione seu e-mail como usuário de teste",
        text: "No menu da esquerda, abra “Público”. Em “Usuários de teste”, clique em “Add users”, digite o e-mail Gmail do canal e salve.",
        items: [
          "Sem isso, o Google mostra “Acesso bloqueado” ao conectar.",
          "Em modo de teste, o Google pode pedir para reconectar após 7 dias. Para evitar, clique em “Publicar app” nessa mesma tela.",
        ],
        link: [
          "Abrir Público",
          "https://console.cloud.google.com/auth/audience",
        ],
      },
      {
        title: "Crie o cliente OAuth",
        text: "No menu da esquerda, abra “Clientes” e clique em “Criar cliente”.",
        items: [
          "Tipo de aplicativo: “Aplicativo da Web”.",
          "Nome: PulsePost.",
          "Em “URIs de redirecionamento autorizados”, clique em “Adicionar URI” e cole o endereço abaixo, sem espaços e sem barra no final.",
          "Deixe “Origens JavaScript autorizadas” em branco e clique em “Criar”.",
        ],
        copy: [["URI de redirecionamento", redirect]],
        link: [
          "Abrir Clientes",
          "https://console.cloud.google.com/auth/clients",
        ],
      },
      {
        title: "Copie o ID e a chave secreta",
        text: "Uma janela mostra “ID do cliente” e “Chave secreta do cliente”. Copie os dois agora (a chave pode não aparecer de novo; se perder, crie outra no mesmo cliente).",
      },
    ],
    keys: {
      YOUTUBE_CLIENT_ID:
        "“ID do cliente” (termina em .apps.googleusercontent.com)",
      YOUTUBE_CLIENT_SECRET: "“Chave secreta do cliente” (começa com GOCSPX-)",
    },
    login:
      "Se aparecer “O Google não verificou este app”, clique em “Avançado” e em “Acessar PulsePost”. O app é seu, então é seguro. Marque todas as permissões do YouTube.",
  },
  instagram: {
    provider: "Facebook",
    subtitle: "Reels · Fotos manuais",
    info: "Use uma conta profissional vinculada a uma Página do Facebook.",
    before: [
      "O Instagram precisa ser conta profissional: no app, Perfil → ☰ → Tipo de conta e ferramentas → Mudar para conta profissional (Criador ou Empresa).",
      "Ele precisa estar ligado a uma Página do Facebook: na Página, Configurações → Contas vinculadas → Instagram → Conectar.",
      "Você precisa ser administrador da Página e ter conta de desenvolvedor Meta (é gratuita; o site pede ao entrar).",
    ],
    steps: (redirect) => [
      {
        title: "Crie o app na Meta",
        text: "Em Meus apps, clique em “Criar app”.",
        items: [
          "Nome do app: PulsePost; e-mail de contato: o seu. Avançar.",
          "Caso de uso: escolha “Outro”. Avançar.",
          "Tipo de app: “Empresa” (Business). Avançar e “Criar app”. Confirme sua senha do Facebook se for pedido.",
        ],
        link: ["Abrir Meus apps", "https://developers.facebook.com/apps/"],
      },
      {
        title: "Preencha o básico do app",
        text: "No menu da esquerda: Configurações do app → Básico.",
        items: [
          "URL da Política de Privacidade e URL dos Termos de Serviço: cole os endereços abaixo.",
          "Categoria: “Negócios e páginas” (ou a mais próxima).",
          "Clique em “Salvar alterações” no fim da página.",
        ],
        copy: [
          ["Política de Privacidade", privacy],
          ["Termos de Serviço", terms],
        ],
      },
      {
        title: "Adicione o Login do Facebook para Empresas",
        text: "No Painel do app, em “Adicionar produtos”, encontre “Login do Facebook para Empresas” (Facebook Login for Business) e clique em “Configurar”.",
      },
      {
        title: "Cadastre o endereço de retorno",
        text: "Em Login do Facebook para Empresas → Configurações, cole o endereço abaixo em “URIs de redirecionamento do OAuth válidos” e salve.",
        items: [
          "Deixe ligados “Login do OAuth do cliente” e “Login do OAuth na Web”.",
        ],
        copy: [["URI de redirecionamento", redirect]],
      },
      {
        title: "Crie a configuração de login",
        text: "Em Login do Facebook para Empresas → Configurações (Configurations), clique em “Criar configuração”.",
        items: [
          "Nome: PulsePost. Variação de login: “Geral”.",
          "Tipo de token de acesso: “Token de acesso do usuário”.",
          "Ativos: Páginas e contas do Instagram (se perguntado).",
          "Permissões: marque instagram_basic, instagram_content_publish, pages_show_list e pages_read_engagement.",
          "Clique em “Criar” e copie o número “ID da configuração”.",
        ],
      },
      {
        title: "Copie o ID e a chave secreta do app",
        text: "Volte em Configurações do app → Básico. Copie “ID do app” e, em “Chave secreta do app”, clique em “Mostrar” (pede sua senha) e copie.",
        items: [
          "Enquanto o app está em “Desenvolvimento”, só administradores e testadores do app conseguem conectar, o que basta para a sua conta.",
        ],
      },
    ],
    keys: {
      INSTAGRAM_CLIENT_ID: "“ID do app” (só números)",
      INSTAGRAM_CLIENT_SECRET: "“Chave secreta do app”",
      META_CONFIG_ID: "“ID da configuração” criado no passo 5",
    },
    login:
      "Na janela do Facebook, clique em “Editar acesso” e selecione apenas UMA Página: a que está ligada ao seu Instagram. Deixe todas as permissões ativadas.",
  },
  tiktok: {
    provider: "TikTok",
    subtitle: "Vídeos · Fotos manuais",
    info: "O envio direto depende das permissões da sua conta e do app.",
    before: [
      "Entre no TikTok for Developers com a mesma conta TikTok que vai publicar.",
      "Sem a revisão do TikTok, use o modo Sandbox (passo 6). Nele, os vídeos ficam visíveis só para você até o app ser aprovado.",
    ],
    steps: (redirect) => [
      {
        title: "Crie o app",
        text: "Clique em “Manage apps” e depois em “Connect an app” (ou “Create app”). Escolha conta individual se perguntar.",
        link: [
          "Abrir TikTok for Developers",
          "https://developers.tiktok.com/apps/",
        ],
      },
      {
        title: "Preencha os dados do app",
        text: "Na página do app, preencha:",
        items: [
          "App icon: qualquer imagem quadrada 1024×1024.",
          "App name: PulsePost. Category: a mais próxima (ex.: Lifestyle).",
          "Description: “Publica meus vídeos no TikTok”.",
          "Terms of Service URL e Privacy Policy URL: cole os endereços abaixo.",
          "Platforms: marque “Web” e informe o site abaixo.",
        ],
        copy: [
          ["Site (Web)", site],
          ["Terms of Service URL", terms],
          ["Privacy Policy URL", privacy],
        ],
      },
      {
        title: "Adicione Login Kit",
        text: "Em “Products”, clique em “Add products” e adicione “Login Kit”. Na seção Login Kit, em “Redirect URI” (Web), cole o endereço abaixo.",
        copy: [["Redirect URI", redirect]],
      },
      {
        title: "Adicione Content Posting API",
        text: "Ainda em “Add products”, adicione “Content Posting API” e ligue a opção “Direct Post”.",
      },
      {
        title: "Confira as permissões (Scopes)",
        text: "Em “Scopes”, confirme que estão marcados user.info.basic e video.publish. Clique em “Save”.",
      },
      {
        title: "Teste sem esperar a aprovação (Sandbox)",
        text: "No topo da página do app, troque “Production” por “Sandbox” e clique em “Create Sandbox”.",
        items: [
          "Repita os passos 3 a 5 dentro do Sandbox (ele tem configuração própria).",
          "Em “Target Users”, adicione a sua conta do TikTok.",
          "Use as chaves do Sandbox no próximo passo. Para todos verem os vídeos, depois envie o app para revisão em “Submit for review”.",
        ],
      },
      {
        title: "Copie as chaves",
        text: "Na página do app (Sandbox ou Production), em “App details” / “Credentials”, copie “Client key” e “Client secret”.",
      },
    ],
    keys: {
      TIKTOK_CLIENT_KEY: "“Client key”",
      TIKTOK_CLIENT_SECRET: "“Client secret”",
    },
    login:
      "Entre com a conta adicionada em Target Users e autorize as permissões solicitadas.",
  },
  pinterest: {
    provider: "Pinterest",
    subtitle: "Pins de imagem · Vídeos manuais",
    info: "Escolha uma pasta para publicar suas imagens como Pins.",
    before: [
      "Use uma conta comercial do Pinterest (gratuita): Configurações → Gerenciamento de conta → Converter para conta comercial.",
      "Tenha pelo menos uma pasta criada: os Pins são salvos nela.",
      "O Pinterest revisa o app antes de liberar o acesso. Isso pode levar alguns dias.",
    ],
    steps: (redirect) => [
      {
        title: "Crie o app",
        text: "Em My apps, clique em “Connect app” e preencha:",
        items: [
          "App name: PulsePost. Description: “Publica minhas imagens como Pins”.",
          "Company website: o site abaixo. Privacy policy: o endereço abaixo.",
          "Uso: marque que vai criar Pins na sua própria conta.",
          "Envie o formulário e aguarde o e-mail de aprovação (Trial access).",
        ],
        copy: [
          ["Site", site],
          ["Privacy policy", privacy],
        ],
        link: [
          "Abrir Pinterest Developers",
          "https://developers.pinterest.com/apps/",
        ],
      },
      {
        title: "Cadastre o endereço de retorno",
        text: "Depois de aprovado, em My apps clique em “Manage” no PulsePost. Em “Redirect URIs”, cole o endereço abaixo, clique em “Add” e salve.",
        copy: [["Redirect URI", redirect]],
      },
      {
        title: "Copie o App ID e o App secret",
        text: "Na mesma página “Manage”, copie o “App id” e clique em “Show” ao lado de “App secret key” para copiar a chave.",
      },
      {
        title: "Se os Pins não forem criados",
        text: "O acesso inicial (Trial) pode limitar a publicação. Na página do app, clique em “Upgrade access” para solicitar o acesso Standard.",
      },
    ],
    keys: {
      PINTEREST_CLIENT_ID: "“App id”",
      PINTEREST_CLIENT_SECRET: "“App secret key”",
    },
    login:
      "Autorize o acesso ao perfil, às pastas e aos Pins. Ao terminar, clique em “Voltar às contas”.",
  },
};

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
  const redirect =
    account?.redirectUri ?? `${publishedOrigin}/api/oauth/${network}`;
  const steps = help.steps(redirect);
  const missing = account?.missingKeys ?? oauthKeys[network];
  return (
    <div
      className="setup guide"
      role="region"
      aria-label={`Ativar ${NETWORK_LABELS[network]}`}
    >
      <strong>Passo a passo: ativar o {NETWORK_LABELS[network]}</strong>
      <p>
        Faça isso uma única vez, de preferência no computador. Mantenha esta
        janela aberta e abra os links em outra aba. Você nunca digita sua senha
        no PulsePost.
      </p>
      <div className="guide-before">
        <strong>Antes de começar</strong>
        <ul>
          {help.before.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </div>
      <ol>
        {steps.map((step) => (
          <li key={step.title}>
            <strong>{step.title}</strong>
            <p>{step.text}</p>
            {step.items && (
              <ul>
                {step.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            )}
            {step.copy?.map(([label, value]) => (
              <CopyValue key={label} label={label} value={value} />
            ))}
            {step.link && (
              <a href={step.link[1]} target="_blank" rel="noreferrer">
                {step.link[0]} ↗
              </a>
            )}
          </li>
        ))}
        <li>
          <strong>Salve as chaves no PulsePost</strong>
          <p>
            Abra App Secrets. Para cada nome abaixo, clique em adicionar, cole o
            nome exatamente como está, cole o valor copiado e deixe o app
            pulsepost selecionado. Não cole as chaves no chat.
          </p>
          <ul className="keys">
            {Object.entries(help.keys).map(([k, from]) => (
              <li key={k}>
                <code>{k}</code> {missing.includes(k) ? "→" : "✓ salvo →"}{" "}
                {from}
              </li>
            ))}
          </ul>
          <a href={secretsUrl} target="_blank" rel="noreferrer">
            Abrir App Secrets ↗
          </a>
        </li>
        <li>
          <strong>Volte aqui e conecte</strong>
          <p>
            Toque em “Verificar configuração”. Quando aparecer “Conectar”, toque
            nele e entre na sua conta. {help.login}
          </p>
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
