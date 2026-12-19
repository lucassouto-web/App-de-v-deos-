# Componentes e rotas

`backend/src/index.ts` executa localmente os mesmos handlers de `frontend/server/http.ts` expostos pelas funções `frontend/api`. Fora de `/api/health`, a identidade verificada determina o dono de cada registro. A prévia da hospedagem não inicia OAuth nem usa os dados de produção. A identidade local é simulada.

## Perfil e documentos legais

`ProfilePage` (`#/perfil`) consulta `GET /api/me`, que devolve somente nome, e-mail e indicadores de prévia/identidade simulada da identidade verificada, sem o identificador interno. O login continua pelo Grok Build; o login com e-mail e senha aparece apenas como "Em breve". `PrivacyPage` (`#/privacidade`) e `TermsPage` (`#/termos`) são conteúdo estático, também ligados no rodapé de `Layout`. Se `server/videos.ts`, `jobs.ts` ou `accounts.ts` mudarem retenção, escopos ou cifragem, atualize o texto.

## Contas

1. `CredentialsPage` consulta `GET /api/credentials`. O servidor informa o perfil, disponibilidade, referência opaca do vínculo e URI de retorno, sem segredos.
2. `POST /api/credentials?network=youtube|instagram|tiktok` inicia uma autorização. `accounts.ts` grava o hash do estado aleatório por usuário/rede por dez minutos; só vale a tentativa mais recente. Google usa também PKCE S256.
3. `GET /api/oauth/{rede}` consome o estado uma vez. `providers.ts` troca o código no servidor, verifica as permissões e identifica o perfil. A resposta redireciona para `#/credenciais` sem repassar o código.
4. As autorizações ficam no banco cifradas com AES-256-GCM. A chave deriva do segredo do app por rede e usuário. Rotacionar o segredo requer reconexão. Google e TikTok renovam o acesso no uso quando possível. Na Meta, reconecte quando o vínculo expirar.
5. `DELETE /api/credentials?network=...` exclui a autorização e a tentativa pendente e, em seguida, tenta revogar o acesso no Google ou no TikTok. Na Meta, a revogação é manual.

Todas as rotas, exceto o retorno OAuth, recusam chamadas de outros sites (`Sec-Fetch-Site`); as escritas exigem também o cabeçalho `X-PulsePost`. Veja [segurança](SEGURANCA.md).

## Envio

- `UploadPanel` verifica a duração e exibe `VideoPreview`. `POST /api/upload` cria o registro e `PUT /api/upload?id=...&offset=...` recebe partes sequenciais. `videos.ts` rejeita arquivos incompletos e partes duplicadas, e reserva uma das 12 vagas do usuário com índice único.
- `PublishForm` mostra somente opções válidas para os perfis. `GET /api/creator` consulta a privacidade e duração máxima no TikTok. `POST /api/publications` valida o vínculo, o consentimento e o horário. O servidor aceita no máximo uma publicação por upload.
- `Layout` aciona `POST /api/queue` enquanto a página está ativa. `jobs.ts` reivindica um trabalho pendente com bloqueio no Postgres. `publish.ts` envia o vídeo ou consulta o estado pelo ID já recebido. Um envio interrompido de resultado incerto não é repetido automaticamente.
- `QueueList` consulta `GET /api/queue`. `DELETE /api/queue?id=...` cancela um trabalho ainda não iniciado.
- `HistoryList` consulta `GET /api/publications`. O resultado por rede distingue processamento, confirmação, erro e ação manual. Erros remotos brutos não são exibidos.

Os testes de integração usam PGlite em memória e substituem `fetch` nas chamadas externas. Não comprovam aprovação do aplicativo ou funcionamento de credenciais reais.
