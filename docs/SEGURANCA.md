# Segurança do PulsePost

Revisão de segurança de `frontend/server/**`, `frontend/api/**`, `frontend/src/api`, das rotas OAuth e do cliente React, feita em dezembro de 2026 sobre o branch `cursor/official-oauth-3d2f`. Nenhum teste usa contas reais, publica posts ou automatiza logins: as chamadas externas são substituídas por respostas simuladas.

## Modelo de ameaça

O PulsePost publicado é um app **privado ou de equipe** na hospedagem da Grok Build. A hospedagem autentica o visitante e envia uma identidade assinada; o servidor confere a assinatura em `cursor/identity.ts` e usa `estágio:sub` como dono de todos os registros. Os ataques considerados foram:

- um site de terceiros aberto no mesmo navegador (CSRF, leitura entre origens, DNS rebinding contra o servidor local);
- outro usuário autenticado do mesmo app tentando ler ou alterar dados alheios (IDOR);
- abuso de recursos por um usuário autenticado (corpo de requisição, armazenamento);
- respostas maliciosas ou adulteradas de um provedor (SSRF via URLs de upload, redirecionamentos);
- vazamento do banco, de logs ou do bundle do navegador.

## Resumo

| ID | Ameaça | Severidade | Situação |
|---|---|---|---|
| S1 | Identidade simulada de desenvolvimento aceita de qualquer Host (DNS rebinding, porta ou proxy expostos) | Média | Corrigida |
| S2 | Corpo JSON sem `Content-Length` lido sem limite (esgotamento de memória) | Média | Corrigida |
| S3 | Cota de 12 vídeos por usuário burlável com requisições paralelas | Baixa | Corrigida |
| S4 | "Desconectar" não revogava o acesso no Google e no TikTok | Baixa | Corrigida (Meta continua manual) |
| S5 | Leituras da API aceitas de outros sites; Fetch Metadata só nas escritas | Baixa | Corrigida |
| S6 | Navegador seguia a URL de autorização sem validar o destino | Baixa | Corrigida |
| S7 | Nomes de arquivo com caracteres de controle e de inversão de direção | Baixa | Corrigida |
| S8 | Respostas da API sem `X-Content-Type-Options: nosniff` | Informativa | Corrigida |

## O que foi corrigido

### S1 — Identidade simulada só em loopback

**Problema.** Sem `CURSOR_APP_ID` nem `VERCEL`, `getIdentity` devolve o visitante fictício de `cursor/identity.dev.ts` para qualquer requisição sem cabeçalho de identidade. O servidor local escuta em `127.0.0.1`, mas uma página maliciosa podia usar DNS rebinding (`http://rebind.atacante:3001` resolvendo para `127.0.0.1`). Assim a requisição ficava *same-origin*, passava pela verificação de origem e agia como o desenvolvedor: lia contas e histórico e enfileirava publicações nas contas reais conectadas. O mesmo valia para um deploy fora da hospedagem ou atrás de um proxy reverso, onde qualquer visitante virava o desenvolvedor. A falha foi reproduzida: Host `rebind.attacker.example` recebia `200`.

**Correção.** `server/http.ts` só aceita a identidade simulada quando o Host é `localhost`, `127.x.x.x`, `[::1]` ou o host de `APP_ORIGIN`. Assim o túnel de OAuth local continua funcionando. Os demais Hosts recebem `401`. Na hospedagem a identidade nunca é simulada, então nada muda em produção.

### S2 — Corpo de requisição limitado pelos bytes lidos

**Problema.** `body()` rejeitava `Content-Length > 32 KiB`, mas sem esse cabeçalho (corpo *chunked*) chamava `request.text()` e só media o tamanho depois de ler tudo. No teste, 64 MiB foram lidos antes da recusa; com um fluxo sem fim, a leitura não terminava.

**Correção.** `server/body.ts` (`readBody`) conta os bytes durante a leitura e cancela o fluxo ao passar do limite. Os pedidos JSON (32 KiB) e as partes do upload (3 MiB) usam o mesmo leitor.

### S3 — Cota de vídeos atômica

**Problema.** O limite de 12 vídeos era um `count(*)` no mesmo `INSERT`. Em `READ COMMITTED`, requisições paralelas veem a mesma contagem e todas passam, ultrapassando o limite de armazenamento por usuário.

**Correção.** A migração `migrations/002_video_slots.sql` adiciona `videos.slot` com índice único `(owner, slot)`. `createVideo` escolhe a menor vaga livre entre 0 e 11; duas requisições que disputam a mesma vaga não podem ser gravadas juntas, e a perdedora recebe a mensagem de limite. A migração numera os vídeos já existentes.

### S4 — Revogação ao desconectar

**Problema.** Desconectar apagava só o vínculo local. O refresh token do Google e o token do TikTok continuavam válidos no provedor, inclusive em cópias de backup do banco, que podem ser decifradas com o segredo do app.

**Correção.** `disconnect` apaga o vínculo primeiro e depois chama, sem bloquear a desconexão em caso de falha, os endpoints oficiais `https://oauth2.googleapis.com/revoke` e `https://open.tiktokapis.com/v2/oauth/revoke/`. O token vai no corpo do POST, nunca na URL, com timeout de 5 s e `redirect: "error"`. Tokens de Página da Meta não podem ser revogados assim: a pessoa remove a integração em Configurações → Integrações comerciais.

### S5 — Fetch Metadata em todas as rotas da API

**Problema.** A verificação de `Sec-Fetch-Site` e do cabeçalho `X-PulsePost` valia só para métodos diferentes de GET. Na hospedagem, o filtro de cookies para outras origens já impede o ataque. No servidor local, que não tem esse filtro, um site de terceiros podia, conforme o navegador, disparar qualquer GET; por exemplo `GET /api/creator`, que consulta o TikTok com o token do desenvolvedor. A regra também protege contra outros apps de `apps.grok.bot`, que são *same-site*, caso o filtro da hospedagem mude.

**Correção.** Qualquer rota da API, exceto o retorno OAuth, recusa `Sec-Fetch-Site` diferente de `same-origin` ou `none`. As escritas continuam exigindo `X-PulsePost: 1`. Sem `Sec-Fetch-Site`, exigem também `Origin` presente e diferente de `null`. **Não** compare `Origin` com o Host ou a URL da requisição: a hospedagem reescreve esses valores para o endereço do provedor e todas as escritas passariam a falhar em produção.

### S6 — Destino do login validado no navegador

**Problema.** `CredentialsPage` fazia `window.location.assign(url)` com a URL devolvida pela API. O servidor monta essa URL com hosts fixos, mas uma resposta adulterada (proxy, extensão, regressão futura) poderia levar a `javascript:` ou a um redirecionamento aberto.

**Correção.** `src/api/client.ts` (`loginUrl`) só aceita `https://accounts.google.com`, `https://www.facebook.com` ou `https://www.tiktok.com`, cada um apenas para a própria rede. Qualquer outro destino gera erro.

### S7 — Nomes de arquivo higienizados

Caracteres de controle e marcas de direção bidirecional (por exemplo U+202E) são removidos de `originalName`. Assim, o nome exibido no histórico e usado como título padrão não pode disfarçar a extensão. Um nome que fica vazio é recusado.

### S8 — `nosniff`

Todas as respostas da API (incluindo 401, 403 e o redirecionamento 303) enviam `X-Content-Type-Options: nosniff`, além de `Cache-Control: private, no-store` e `Referrer-Policy: no-referrer`, que já existiam.

## Verificado e mantido

- **Autorização e IDOR.** Toda consulta SQL filtra por `owner` derivado da identidade verificada, e os IDs são UUIDs validados por zod. Vídeo, publicação, conta e tentativa OAuth de outro usuário não podem ser lidos, cancelados ou publicados. O zod descarta campos extras, então não há atribuição em massa: o cliente não escolhe dono, status nem resultado. A prévia usa o prefixo `preview:` e não inicia OAuth.
- **Parâmetros de consulta.** Só existem `network` (enum), `id` (UUID) e `offset` (inteiro limitado). Nenhum parâmetro concede privilégio ou troca de dono. Na interface, `?oauth=` apenas escolhe uma mensagem fixa, e o sucesso só aparece se o servidor confirmar a conexão.
- **Verificação de identidade.** Toda rota exceto `/api/health` exige pessoa verificada. Chaves de API e bots (`kind: "key"`, `x-cursor-automated-caller`) são recusados.
- **Tokens no front.** Tokens de acesso e de renovação nunca saem do servidor. São gravados com AES-256-GCM, com chave HKDF por rede e por usuário. `GET /api/credentials` devolve só nome, estado e um identificador opaco do vínculo. Não há variáveis `VITE_`.
- **OAuth.** O `state` tem 256 bits, é guardado como hash, vale uma vez por 10 minutos e é ligado ao usuário e à rede. O Google usa PKCE S256. O `redirect_uri` é fixo no servidor e cada rede tem o próprio caminho de retorno, o que evita confusão entre provedores (*mix-up*). O retorno redireciona para um endereço fixo, sem redirecionamento aberto e sem refletir o código ou erros do provedor. Os escopos concedidos são conferidos, e o Google (`prompt=consent`) e o TikTok (`disable_auto_auth`) pedem consentimento explícito.
- **CSRF.** Escritas exigem cabeçalho próprio, que força preflight CORS, e Fetch Metadata. Não existe CORS permissivo. O retorno OAuth é um GET protegido pelo `state`.
- **XSS.** O React escapa todo o texto. Não há `dangerouslySetInnerHTML`, `eval` nem HTML dinâmico, e os links externos são constantes com `rel="noreferrer"`.
- **SSRF.** Os destinos de rede são fixos. As URLs de upload devolvidas pelos provedores precisam usar HTTPS, sem porta nem credenciais, com host e caminho conferidos por expressão regular. IDs externos são validados antes de entrar em URLs. Redirecionamentos são recusados ou tratados manualmente, e toda chamada tem timeout.
- **Upload.** Nada é gravado em disco, então não há *path traversal*. O tipo MIME é validado, o arquivo precisa começar com a assinatura `ftyp`, as partes são sequenciais com tamanho exato e o tamanho total declarado é de até 64 MiB.
- **Logs.** Nenhum log inclui tokens, códigos, URLs de sessão ou erros brutos dos provedores; as mensagens exibidas são locais. Um teste garante que falhas no OAuth não escrevem no console.
- **Cache.** Todas as respostas da API usam `Cache-Control: private, no-store`.
- **Iframes.** A hospedagem só permite que as páginas do próprio app o exibam em iframe.
- **Dependências.** `npm audit` sem vulnerabilidades conhecidas em `frontend/` e `backend/` na data da revisão.

## Riscos remanescentes (aceitos), por prioridade

1. **Chave de cifragem derivada do segredo do app (média).** Quem obtiver o segredo de uma rede e uma cópia do banco decifra os tokens dessa rede. Trocar o segredo exige reconectar as contas. Recomendação: um segredo dedicado (por exemplo `TOKEN_ENCRYPTION_KEY`) com versão de chave, mantendo o comportamento atual quando ele não existir.
2. **Sem limite de taxa por usuário (média).** `POST /api/queue`, `GET /api/creator` e o upload podem ser chamados repetidamente por um usuário autenticado, consumindo cota das APIs das redes e até 12 × 64 MiB de Postgres por usuário. A exposição é baixa porque o app é privado ou de equipe; um limitador exigiria armazenamento compartilhado.
3. **Meta e TikTok sem PKCE; Meta sem revogação automática nem `appsecret_proof` (média/baixa).** Injetar um código roubado exigiria obter o código da vítima. O `state` ligado ao usuário, o `redirect_uri` fixo e `Referrer-Policy: no-referrer` reduzem o risco. Na Meta, a pessoa precisa remover a integração manualmente.
4. **Código de autorização em logs de acesso (baixa).** A query string do retorno OAuth pode aparecer nos logs da hospedagem. O código é de uso único, expira em minutos e é trocado na hora; no Google, também exige o verificador PKCE.
5. **Efeito colateral da revogação no Google (baixa).** O Google revoga a autorização do app para a conta Google inteira. Num app de equipe, se duas pessoas conectarem o mesmo canal, desconectar uma exige que a outra reconecte. Reconectar com outra conta não revoga a anterior, para não derrubar o novo vínculo da mesma conta.
6. **Sem Content-Security-Policy no HTML (baixa).** Não há HTML dinâmico e a hospedagem já bloqueia iframes de terceiros. Uma CSP aplicada só no build pode ser adicionada depois de testada na hospedagem.
7. **Google Fonts (baixa, privacidade).** O navegador envia IP e origem ao Google ao carregar as fontes. Hospedar as fontes no próprio app se a LGPD exigir.
8. **Desenvolvimento local (baixa).** A identidade é fictícia e não verificada. Se `APP_ORIGIN` apontar para um túnel público, quem acessar o túnel age como o desenvolvedor. Use túnel só durante o teste de OAuth e nunca com contas de produção.
9. **Retenção de dados (baixa).** O histórico de publicações (legendas, IDs externos) não expira. Vídeos abandonados só são apagados quando o próprio dono volta ao app; não há limpeza global.
10. **Duração informada pelo navegador (baixa).** A checagem do limite de duração do TikTok usa o valor enviado pelo cliente; o TikTok revalida no envio.
11. **Verificador PKCE em texto no banco por até 10 minutos (baixa).** Sozinho, sem o código, não concede acesso.

## Testes

```sh
npm test --prefix frontend
```

`frontend/test/security.test.ts` cobre S1 a S7: identidade simulada por Host, Fetch Metadata em leituras e escritas, retorno OAuth vindo de outro site, corpos sem `Content-Length`, cota sob requisições paralelas e índice único, higienização de nomes, revogação no Google e no TikTok sem token na URL, desconexão mesmo com o provedor fora do ar, ausência de logs e validação da URL de login. Os testes de `connections.test.ts` e `publish.test.ts` continuam cobrindo `state`, PKCE, cifragem, isolamento entre usuários e validação das URLs dos provedores.

## Ao alterar o código

- Inclua `owner=$1` em toda consulta; o dono vem só de `handle`.
- Toda nova função em `frontend/api` deve delegar para `handle`.
- Nunca devolva, registre em log ou coloque em URL um token, código ou segredo.
- Nunca monte `redirect_uri` nem compare `Origin` com o Host ou a URL da requisição.
- Valide com `uploadUrl` e `identifier` qualquer URL ou ID recebido de um provedor antes de usá-lo.
- Leia corpos com `readBody` e um limite explícito.
- Não use `VITE_` para segredos.
