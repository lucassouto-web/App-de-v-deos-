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
6. Sem as chaves de uma rede, `GET /api/credentials` devolve `configured: false` e `missingKeys` com os **nomes** das variáveis ausentes (nunca valores). Iniciar o login, consultar o TikTok ou processar um item dessa rede responde com uma mensagem em PT-BR que nomeia a rede e as variáveis. Se as chaves sumirem entre o início e o retorno do OAuth, o retorno é `?oauth=unconfigured`.

Todas as rotas, exceto o retorno OAuth, recusam chamadas de outros sites (`Sec-Fetch-Site`); as escritas exigem também o cabeçalho `X-PulsePost`. Veja [segurança](SEGURANCA.md).

## Envio

- `UploadPanel` verifica formato, tamanho e duração, mostra o progresso e exibe `VideoPreview`. `POST /api/upload` cria o registro e `PUT /api/upload?id=...&offset=...` recebe partes sequenciais de 3 MiB. `videos.ts` rejeita arquivos incompletos e partes duplicadas, e reserva uma das 12 vagas do usuário com índice único.
- Em falha de rede, timeout, 429 ou 5xx, o cliente tenta a mesma parte até 3 vezes com espera crescente. Antes de reenviar, consulta `GET /api/upload?id=...` (`received`, `size`): se a parte já chegou e só a resposta se perdeu, continua do byte confirmado. Erros 4xx não são repetidos.
- `DELETE /api/upload?id=...` libera a vaga de um envio abandonado (falha, troca de arquivo ou saída da tela). Vídeos já enfileirados só saem pela fila.
- `PublishForm` mostra somente opções válidas para os perfis. `GET /api/creator` consulta a privacidade e duração máxima no TikTok. `POST /api/publications` valida o vínculo, o consentimento e o horário. O servidor aceita no máximo uma publicação por upload.
- `Layout` aciona `POST /api/queue` enquanto a aba está visível: a cada 10 s, imediatamente ao voltar para a aba ou à internet, e após 1 s quando a resposta traz `more: true` (outra rede do mesmo item já está pronta). Em erro, espera 20 s, 40 s… até 2 min e mostra o motivo. Outras telas pedem uma execução com `requestQueueRun()` em vez de chamar a fila em paralelo.
- `jobs.ts` reivindica um trabalho pendente com `FOR UPDATE SKIP LOCKED` e grava um `lock_id`. O resultado só é salvo se o `lock_id` ainda for o mesmo, então um worker cujo bloqueio expirou (10 min) não sobrescreve o progresso de outro. `publish.ts` envia o vídeo ou consulta o estado pelo ID já recebido. Um envio interrompido sem ID remoto não é repetido automaticamente; uma consulta de status interrompida é retomada.
- `QueueList` consulta `GET /api/queue`. `DELETE /api/queue?id=...` cancela um trabalho ainda não iniciado.
- `HistoryList` consulta `GET /api/publications`. O resultado por rede distingue processamento, confirmação, erro e ação manual. Erros remotos brutos não são exibidos.

Os testes de integração usam PGlite em memória e substituem `fetch` nas chamadas externas. Não comprovam aprovação do aplicativo ou funcionamento de credenciais reais.
