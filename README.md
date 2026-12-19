# PulsePost

Escolha Vídeo ou Imagem, escreva o título e a legenda e marque os destinos em **Publicar em**. O rascunho permanece na memória enquanto você navega entre telas, mas se perde ao recarregar ou fechar a aba. Em **Perfil**, salve nome, assinatura, formato inicial, visibilidade do YouTube e revisão antes de publicar. O login é feito nos sites oficiais. O PulsePost não pede senhas, códigos de autenticação nem tokens na interface.

## Ativar as contas

Em **Contas** ou **Perfil**, escolha uma rede. **Configurar** mostra a ativação inicial; **Conectar** abre o login oficial quando a rede está pronta. Se houver um rascunho ou uma edição, abra o link de login em outra aba e volte à original. A consulta das contas não inicia o login. Se ela falhar, **Atualizar contas** refaz a consulta e **Ver opções** mantém o guia e o acesso ao login disponíveis.

Para ativar uma rede, cadastre o PulsePost no painel da plataforma e salve as credenciais **do aplicativo**, não da conta pessoal, em [Apps → App Secrets](https://cursor.com/dashboard/apps/security/secrets). Não coloque valores no GitHub, no chat ou em variáveis `VITE_`. Cada rede pode ser habilitada separadamente.

| Rede e painel | Configuração | URI de redirecionamento exata |
|---|---|---|
| [YouTube / Google Cloud](https://console.cloud.google.com/apis/credentials) | Habilite a YouTube Data API v3 e configure o consentimento e os usuários de teste. Cliente OAuth Web: `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`. | `https://pulsepost.apps.grok.bot/api/oauth/youtube` |
| [Instagram / Meta](https://developers.facebook.com/apps/) | Facebook Login for Business. Em Configurações básicas, use o ID e o segredo do **app Meta** em `INSTAGRAM_CLIENT_ID` e `INSTAGRAM_CLIENT_SECRET`. Em Configurações do login, crie uma configuração de token de usuário e salve seu ID em `META_CONFIG_ID`. | `https://pulsepost.apps.grok.bot/api/oauth/instagram` |
| [TikTok for Developers](https://developers.tiktok.com/apps/) | Login Kit Web + Content Posting API (Direct Post). Em App details, copie Client key para `TIKTOK_CLIENT_KEY` e Client secret para `TIKTOK_CLIENT_SECRET`. | `https://pulsepost.apps.grok.bot/api/oauth/tiktok` |
| [Pinterest](https://developers.pinterest.com/apps/) | Após aprovação, use App ID (`PINTEREST_CLIENT_ID`) e App secret (`PINTEREST_CLIENT_SECRET`). | `https://pulsepost.apps.grok.bot/api/oauth/pinterest` |

Atualize **Contas**, toque em **Conectar** e autorize no mesmo navegador em que abriu o app privado. Confira o perfil antes de publicar. Desconectar apaga o vínculo local, invalida o destino dos agendamentos existentes e pede ao Google ou ao TikTok que revogue o acesso. Na Meta e no Pinterest, ou se a revogação falhar, remova o aplicativo também nas configurações da rede. Não é possível cancelar um envio já iniciado.

- **Google:** autorize `youtube.readonly` (canal e processamento) e `youtube.upload`. A visibilidade inicial é privada. O Google pode restringir uploads de projetos não auditados a vídeos privados. [Documentação](https://developers.google.com/youtube/v3/docs/videos/insert).
- **Meta:** na configuração, inclua `instagram_basic`, `instagram_content_publish`, `pages_read_engagement`, `pages_show_list`. Autorize uma única Página ligada a uma conta profissional Business/Creator, com direito de publicar. Solicite a revisão/acesso avançado quando exigido. O [envio de Reels sem expor o vídeo por uma URL pública](https://developers.facebook.com/documentation/instagram-platform/content-publishing/resumable-uploads) usa Facebook Login for Business, não as chaves do produto Instagram Login.
- **TikTok:** solicite `user.info.basic` e `video.publish`. A rede decide se libera publicação direta e quais públicos estão disponíveis. Apps não auditados têm restrições; uma ferramenta de uso pessoal pode não ser aprovada. Este fluxo atende vídeos não comerciais, com comentários, Dueto e Costurar desativados. Sem acesso, consulte a orientação manual no Histórico. [Diretrizes](https://developers.tiktok.com/doc/content-sharing-guidelines/).

- **Pinterest:** com `user_accounts:read`, `boards:read`, `boards:write`, `pins:read` e `pins:write`, selecione uma das primeiras 250 pastas e publique uma imagem como Pin pela [API v5](https://developers.pinterest.com/docs/api/v5/pins-create/), com descrição de até 800 caracteres. O servidor envia o arquivo em base64, sem expor um link público.

## Limites desta versão

Sem autorização, prepare o compartilhamento manual: copie o texto e abra a rede ou compartilhe o arquivo se o dispositivo permitir. Imagens no Instagram e TikTok e vídeos no Pinterest são manuais; o YouTube aqui aceita apenas vídeos. O compartilhamento manual local não faz upload. Agendar um lembrete ou salvar no Histórico inclui o arquivo na fila e não comprova postagem.

MP4/MOV de até 64 MiB ou JPG/PNG de até 10 MiB, enviados em partes de 3 MiB. Até 12 arquivos por usuário. Os arquivos não são servidos publicamente. A fila exclui o arquivo ao concluir ou cancelar. Arquivos abandonados expiram após 24 horas; arquivos enfileirados, 7 dias após o horário previsto. A limpeza ocorre na próxima execução da fila ou novo upload. O histórico mostra as últimas 100 publicações.

Agende para os próximos 30 dias. A versão hospedada processa uma rede por vez **com a página aberta e ativa**. Se o navegador suspender a aba, o processamento continua na próxima abertura e pode ocorrer depois do horário previsto. Não há cron externo. Uma conta alterada ou desconectada exige um novo envio; o app não redireciona agendamentos para outro perfil.

## Desenvolvimento local

Node.js 22.12+ e npm. A identidade de desenvolvimento é fictícia e só é aceita em `localhost`, `127.0.0.1`, `[::1]` ou no host de `APP_ORIGIN`; não exponha o servidor local à internet. Sem credenciais aparecem as instruções de configuração. Não há sucesso simulado em produção.

```sh
cp .env.example backend/.env
npm run install:all
npm run dev
# em outro terminal
npm run build
npm test            # o mesmo que npm test --prefix frontend
```

Sem as chaves de uma rede, a aba Contas mostra quais variáveis faltam (somente os nomes) ao tocar em Configurar. A seleção de redes funciona mesmo sem login. As migrações em `frontend/migrations/` rodam sozinhas no PGlite local e, em produção, no `npm run build` quando há `DATABASE_URL`. Para recomeçar o banco local, pare o servidor e apague `backend/.pglite/`.

Interface: `http://localhost:5173`. A API local escuta em `127.0.0.1:3001`; o Vite encaminha `/api`. Para OAuth local, cadastre a URI exibida em Contas se o provedor aceitar localhost. Em produção, publique a pasta `frontend/` com identidade privada e Postgres. Se o domínio mudar, atualize `publishedOrigin` em `frontend/src/types.ts` e os cadastros.

```text
backend/src/index.ts     servidor e temporizador locais
frontend/
  api/                   funções HTTP publicadas, incluindo oauth/
  cursor/                identidade verificada da hospedagem
  migrations/            esquema de contas, vídeos e fila
  scripts/               migrações de produção
  server/                lógica compartilhada pelo servidor local e pelas funções
  src/                   React, cliente HTTP, telas e estilos
  test/                  testes sem contas ou publicações reais
docs/COMPONENTES.md       fluxo e rotas
docs/SEGURANCA.md         ameaças, correções e riscos aceitos
```

O banco local usa `backend/.pglite/`. Os dados fictícios do esqueleto em JSON não são importados. Veja [componentes e rotas](docs/COMPONENTES.md), [segurança](docs/SEGURANCA.md) e o roadmap em [oportunidades](docs/OPORTUNIDADES.md).
