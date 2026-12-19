# Plano de testes do PulsePost

Este plano descreve o que o agente de testes **faria** quando o responsável o autorizar. Escrevê-lo não executa nada.

## 0. Regras e autorização

- Este documento não autoriza OAuth/login real nem publicação real. Cada execução com conta real exige autorização escrita para a rede e o perfil.
- Ninguém cola secrets, tokens ou códigos no chat, no GitHub, em logs ou em capturas. Os secrets ficam em [Apps → App Secrets](https://cursor.com/dashboard/apps/security/secrets).
- O agente não digita senhas nem códigos de autenticação. O responsável faz o login nos sites oficiais; o agente só observa o resultado do retorno.
- Publicações reais usam um perfil de teste, vídeo curto sem conteúdo sensível e visibilidade privada. Nenhum post fica público.
- Fases A e B (seções 1 a 3 sem conta real) não exigem autorização de conta. A fase C (contas e publicação reais) exige.
- Evidência: captura de tela ou resposta HTTP **sem** cabeçalhos de cookie, tokens, `code` e `state`. Registre data, build e navegador.

## 1. Ambientes e pré-requisitos

| Ambiente | Uso | Limites |
|---|---|---|
| Local (`npm run dev`, identidade fictícia, PGlite) | Fases A e B | Sem OAuth real. Não expor à internet. |
| Prévia da hospedagem | Interface e segurança | Não inicia OAuth (`POST /api/credentials` responde "Conecte a conta no app publicado."). Sem dados de produção. |
| App publicado (privado) | Fase C | Exige secrets, URIs de redirecionamento e usuário de teste cadastrados. |

Pré-requisitos: Node 22.12+, `npm run install:all`, `npm run build`, `npm test --prefix frontend` verdes. Arquivos de teste: MP4 válido (~5 MB), MOV válido, MP4 de exatamente 64 MiB, 64 MiB + 1 byte, arquivo de 11 bytes, `.txt` renomeado para `.mp4`, vídeo de 3 MiB exatos, de 3 MiB + 1 byte e de 6 MiB exatos (limites de partes).

Endpoints sob teste: `/api/health`, `/api/credentials`, `/api/oauth/{youtube|instagram|tiktok}`, `/api/creator`, `/api/upload`, `/api/publications`, `/api/queue`.

## 2. Upload (MP4/MOV, 64 MiB, partes)

Regras do código: tipos `video/mp4` e `video/quicktime`; tamanho de 12 bytes a 64 MiB; partes sequenciais de até 3 MiB; primeira parte com `ftyp` nos bytes 4 a 8; máximo de 12 vídeos por usuário; expiração em 24 h.

| ID | Caso | Passos | Esperado |
|---|---|---|---|
| UP-01 | MP4 válido | Selecionar MP4 de ~5 MB | Prévia exibida, duração lida, barra de progresso até 100%. `POST /api/upload` 201, `PUT` 204 por parte. |
| UP-02 | MOV válido | Selecionar `.mov` | Mesmo resultado de UP-01. |
| UP-03 | Limite exato | MP4 de 64 MiB | Aceito e completo. |
| UP-04 | Acima do limite | 64 MiB + 1 byte | Recusado no cliente e, via API direta, `POST /api/upload` 400. Nenhum registro criado. |
| UP-05 | Tipo inválido | `.txt` renomeado para `.mp4` | Mensagem "Selecione um vídeo MP4 ou MOV válido." (400 na primeira parte). |
| UP-06 | Outro MIME | `mimeType: video/webm` via API | 400. |
| UP-07 | Tamanho mínimo | `size` 11 e 12 | 11 recusado; 12 aceito no registro. |
| UP-08 | Partes | 3 MiB, 3 MiB + 1, 6 MiB, 64 MiB | O número de `PUT` é 1, 2, 2 e 22. O último chega a `received=size`. |
| UP-09 | Parte grande | `PUT` com 3 MiB + 1 | 400 "Parte muito grande." (por `content-length` e por corpo sem `content-length`). |
| UP-10 | Fora de ordem | `PUT` com offset errado | 400; nada gravado. |
| UP-11 | Parte duplicada | Repetir o mesmo offset | 400; `received` não muda. |
| UP-12 | Parte de tamanho errado | Parte intermediária com menos de 3 MiB | 400. |
| UP-13 | Corpo vazio | `PUT` sem corpo | 400 "Parte vazia." |
| UP-14 | Upload incompleto | Interromper a rede na metade e tentar publicar | Publicação recusada: "Envie um vídeo completo". |
| UP-15 | Retomada | Falha de rede e novo envio | O cliente orienta a selecionar de novo; sem registros órfãos além do limite. |
| UP-16 | Limite de 12 | Criar 13 registros | O 13.º recebe 400 "Limite de arquivos em espera". |
| UP-17 | Expiração | Avançar relógio/`expires_at` em 24 h | Registro some no próximo upload ou execução da fila. |
| UP-18 | Corpo JSON | Corpo >32 KiB ou sem `application/json` em `POST` | 400. |
| UP-19 | Cancelar durante o envio | Fechar a aba | Sem publicação criada. |
| UP-20 | Imagens | JPG e PNG de até 10 MiB | Prévia, dimensões e troca; rejeitar tamanho maior ou assinatura incompatível. |
| UP-21 | Rascunho | Escolher imagem, preencher texto e abrir Contas | Ao voltar, manter mídia, título, legenda e seleção até recarregar a aba. |
| UP-22 | Destinos | Alternar vídeo e imagem | YouTube indisponível para foto; Instagram e TikTok manuais para fotos. Vídeos no Pinterest são manuais. |
| UP-23 | Manual | Preparar compartilhamento | Sem upload até salvar no histórico ou agendar. Nunca registrar como envio confirmado. |
| UP-24 | Pin de imagem | Simular perfil, pastas e criação | Exigir pasta, até 800 caracteres, imagem base64 e ID de confirmação. |
| UP-25 | Preferências | Salvar formato, assinatura e nome, recarregar | Formato inicial aplicado, assinatura opcional no editor e identidade de login inalterada. |

## 3. Contas

### 3.1 Sem credenciais (fases A e B)

| ID | Caso | Esperado |
|---|---|---|
| AC-01 | Secrets ausentes (todas as redes) | Em Contas, Perfil e na rede selecionada, **Configurar** abre instruções e o endereço de retorno sem navegar; **Verificar configuração** atualiza o estado. |
| AC-02 | Secrets ausentes numa rede | Só essa rede fica indisponível; as outras continuam. |
| AC-03 | Secret ausente via API | `POST /api/credentials?network=x` 400 "Configure o aplicativo desta rede." Nenhum estado pendente gravado. |
| AC-04 | Instagram sem `META_CONFIG_ID` | Rede indisponível. |
| AC-05 | Sem secrets no cliente | Somente os nomes das chaves podem aparecer no guia e no bundle. Nenhum valor de chave ou token, nem variável `VITE_` com credencial. |
| AC-06 | Rede inválida | `?network=foo` 400; `/api/oauth/foo` 404. |
| AC-07 | Prévia | `POST /api/credentials` 400 "Conecte a conta no app publicado." |
| AC-08 | URIs exibidas | Iguais às da tabela do README, sem barra final. |
| AC-09 | Falha de consulta | Simular 503: repetir GET uma vez, exibir um aviso e **Atualizar contas**, manter **Ver opções** por rede. Não iniciar POST automaticamente. |
| AC-10 | Perfil e rascunho | Com uma rede pronta, o botão de Perfil inicia o login dessa rede. Com alterações, autorizar em outra aba e voltar. Atualizar o status sem descartar os dados locais. |

### 3.2 Com credenciais, após autorização (fase C)

Executar uma vez por rede (YouTube, Instagram, TikTok, Pinterest), com o responsável fazendo o login.

| ID | Caso | Passos | Esperado |
|---|---|---|---|
| CN-01 | Conectar | **Conectar**, login e consentimento no site oficial no mesmo navegador | Retorno em `/?oauth=connected&network=…#/credenciais` (Pinterest: clicar em Voltar às contas); perfil correto e conta conectada. URL da tela de contas sem `code`/`state`. |
| CN-02 | Escopos | Conferir permissões concedidas | Google: `youtube.readonly` e `youtube.upload`. Meta: quatro permissões e uma Página com conta profissional. TikTok: `user.info.basic` e `video.publish`. |
| CN-03 | Permissão parcial | Desmarcar um escopo no consentimento | Falha tratada (`oauth=failed`); nenhuma conta vinculada. |
| CN-04 | Atualizar a página | Recarregar | Estado persistido; a referência do vínculo é opaca; sem token na resposta. |
| CN-05 | Reconectar | Conectar de novo a conta já ligada | Vínculo substituído sem duplicar; o agendamento antigo é invalidado ("A conta mudou") se o perfil mudou. |
| CN-06 | Reconectar outra conta | Entrar com outro perfil | Perfil novo mostrado; agendamentos do perfil anterior não migram. |
| CN-07 | Desconectar | **Desconectar** | `DELETE` 204; vínculo e tentativa pendente apagados; agendamentos existentes invalidados. O aviso informa que a revogação no provedor é manual. |
| CN-08 | Reconectar após desconectar | Entrar de novo | Funciona; novo vínculo. |
| CN-09 | Token expirado | Aguardar expiração (Google/TikTok) ou invalidar no provedor | Google/TikTok renovam no uso; Meta pede reconexão com mensagem clara. |
| CN-10 | Rotação de secret | Rotacionar o secret do app (com autorização) | Vínculos antigos deixam de decifrar; a interface pede reconexão, sem erro 500 bruto. |
| CN-11 | Estado único | Repetir o retorno do callback (F5 no `GET /api/oauth/…`) | A segunda tentativa vira `oauth=failed`; sem vínculo duplicado. |

### 3.3 Negativos de OAuth

| ID | Caso | Esperado |
|---|---|---|
| NG-01 | Usuário nega o consentimento | Retorno `oauth=failed`; mensagem genérica; nada vinculado; sem repetir `error`/`code` do provedor. |
| NG-02 | `state` ausente, inválido ou de outra rede | `oauth=failed`. |
| NG-03 | `state` reutilizado | `oauth=failed` (uso único). |
| NG-04 | `state` expirado (>10 min) | `oauth=failed`. |
| NG-05 | Duas tentativas seguidas | Só a mais recente vale; a anterior falha. |
| NG-06 | `state` de outro usuário | `oauth=failed`; o vínculo não aparece para nenhum dos dois. |
| NG-07 | Callback sem sessão | 401; não vincula. |
| NG-08 | Callback aberto em outro navegador | Falha; sem vínculo. |
| NG-09 | Troca de código falha (provedor 4xx/5xx) | `oauth=failed`; sem detalhe bruto na interface. |
| NG-10 | Google sem PKCE válido | Troca falha; sem vínculo. |
| NG-11 | Instagram sem Página ou sem conta profissional | Falha com mensagem orientativa. |
| NG-12 | Instagram com várias Páginas | Recusado ou orientado a autorizar uma só, conforme o README. |
| NG-13 | TikTok sem `video.publish` ou app não auditado | A conta conecta, mas `GET /api/creator` e a publicação direta indicam indisponibilidade; vale a orientação manual. |
| NG-14 | Google em projeto não auditado | Só visibilidade privada; interface avisa. |

## 4. Publicação

Regras: horário futuro nos próximos 30 dias; no máximo uma publicação por upload; processamento por rede, com a página aberta; envio iniciado não cancela; resultado incerto não repete sozinho; histórico com as últimas 100.

### 4.1 Sem conta real (fases A e B, `fetch` do provedor simulado)

Os testes de `frontend/test` cobrem isso. Ampliar quando houver lacunas.

| ID | Caso | Esperado |
|---|---|---|
| PB-01 | Publicar agora, uma rede | Item entra na fila, `POST /api/queue` o processa; histórico mostra processando e depois confirmado. |
| PB-02 | Publicar agora, três redes | Uma rede por vez; falha em uma não cancela as outras; histórico por rede. |
| PB-03 | Agendar | Horário futuro aceito; item aparece na **Fila** com a hora. Não roda antes da hora. |
| PB-04 | Horário no passado | 400 "Escolha um horário futuro nos próximos 30 dias." |
| PB-05 | Horário > 30 dias | 400 (testar 30 dias exatos e 30 dias + 1 min). |
| PB-06 | Sem consentimento | Publicação recusada. |
| PB-07 | Sem rede selecionada | 400. |
| PB-08 | Rede não conectada | 400 "Conecte a conta na aba Contas antes de publicar." |
| PB-09 | Conta alterada após o agendamento | Item falha com mensagem "A conta mudou"; sem redirecionar a outro perfil. |
| PB-10 | Vídeo já enfileirado | Segunda publicação do mesmo upload: 400 "Este vídeo já foi colocado na fila." |
| PB-11 | Cancelar pendente | `DELETE /api/queue?id=` 204; vídeo excluído. |
| PB-12 | Cancelar em processamento | 400 "Item não encontrado ou já em processamento." |
| PB-13 | Concorrência | Dois `POST /api/queue` simultâneos: só um reivindica o item (sem envio duplicado). |
| PB-14 | Resultado incerto | Queda no meio do envio; sem nova tentativa automática; histórico mostra estado incerto/ação manual. |
| PB-15 | Erro remoto | Interface mostra mensagem genérica; sem texto bruto do provedor. |
| PB-16 | Limpeza | Vídeo concluído/cancelado removido; enfileirado expira 7 dias após o horário previsto. |
| PB-17 | Histórico | Ordem decrescente, máximo 100, rótulos de status corretos. |
| PB-18 | Aba suspensa | Agendamento vencido com a aba fechada roda na próxima abertura, com aviso de que pode atrasar. |
| PB-19 | Opções por rede | `PublishForm` só oferece opções válidas; TikTok sem comentários, Dueto e Costurar, e sem conteúdo comercial. |

### 4.2 Com conta real (fase C, só com autorização, perfil de teste, vídeo privado)

| ID | Caso | Esperado |
|---|---|---|
| PR-01 | YouTube agora | Upload retomável concluído, vídeo **privado**, processamento depois confirmado no histórico. O link abre no YouTube Studio. |
| PR-02 | YouTube agendado | Roda após o horário com a página aberta. |
| PR-03 | Instagram Reel agora | Contêiner criado, estado consultado até concluir; confirmação no histórico. |
| PR-04 | Instagram sem conta profissional | Erro orientativo; nada publicado. |
| PR-05 | TikTok direto | Privacidade escolhida entre as retornadas por `/api/creator`; duração máxima respeitada; estado consultado por ID. |
| PR-06 | TikTok manual | Sem acesso de publicação direta, o histórico mostra a orientação manual e o app não finge sucesso. |
| PR-07 | TikTok vídeo acima da duração máxima | Recusado antes do envio. |
| PR-08 | Limpeza | Remover manualmente os posts de teste nas redes. Registrar na evidência. |

## 5. Mobile e desktop

| Viewport/navegador | Detalhes |
|---|---|
| Desktop 1440×900 | Chrome, Firefox, Safari (macOS) |
| Tablet 820×1180 | Safari iPad |
| Mobile 390×844 | Safari iOS, Chrome Android |
| Mobile pequeno 320×568 | Sem rolagem horizontal |

Casos por viewport:

- MOB-01: navegação (Nav) usável e com alvos de toque de pelo menos 44 px; rotas Início, Fila, Histórico e Contas.
- MOB-02: seletor de arquivo abre a galeria/arquivos; MP4 e MOV aceitos; prévia reproduz inline.
- MOB-03: upload de arquivo grande com a tela bloqueada ou aba em segundo plano: mensagem de falha/retomada clara, sem estado preso.
- MOB-04: seletor de data e hora funciona; fuso horário local correto (testar America/Sao_Paulo).
- MOB-05: retorno do OAuth (redirecionamento por navegador no mesmo contexto) preserva a sessão. Em navegador embutido (webview de app), documentar o comportamento.
- MOB-06: bloqueio de pop-up/cookies de terceiros não impede o fluxo (usa redirecionamento, não pop-up).
- MOB-07: texto sem truncamento ou sobreposição; contraste e foco do teclado (desktop); leitor de tela nomeia botões e status.
- MOB-08: rotação de tela durante upload mantém o progresso.
- MOB-09: Desktop: teclado (Tab/Enter/Esc), zoom 200%, modo escuro se existir.

## 6. Regressão de segurança

Usar duas identidades de teste (A e B) no ambiente local ou na prévia. Nunca contas reais de terceiros.

### 6.1 IDOR e isolamento por dono

| ID | Caso | Esperado |
|---|---|---|
| SEC-01 | B faz `PUT /api/upload?id=<vídeo de A>` | 400; nada gravado nos dados de A. |
| SEC-02 | B publica com o `videoId` de A | 400 "Envie um vídeo completo…"; sem item na fila de A ou B. |
| SEC-03 | B cancela `DELETE /api/queue?id=<item de A>` | 400 "não encontrado"; o item de A continua. |
| SEC-04 | B lista `/api/queue` e `/api/publications` | Só os próprios itens. |
| SEC-05 | B lê `/api/credentials` | Só os próprios vínculos; sem identificadores de A. |
| SEC-06 | B apaga `DELETE /api/credentials?network=` | Só afeta B. |
| SEC-07 | `POST /api/queue` de B | Só processa itens de B. |
| SEC-08 | Referência opaca do vínculo de A usada por B em `POST /api/publications` | Recusada ("A conta mudou"). |
| SEC-09 | Enumeração | IDs são UUID aleatórios; erros de "não existe" e "é de outro dono" são idênticos. |
| SEC-10 | Vídeos | Nenhuma rota serve bytes do vídeo; tentar `GET /api/upload?id=` e caminhos estáticos retorna 404. |

### 6.2 CSRF e origem

Métodos diferentes de `GET` exigem `x-pulsepost: 1` **e** `sec-fetch-site` em `same-origin`/`none`, ou, sem esse cabeçalho, `Origin` presente e diferente de `null`.

| ID | Caso | Esperado |
|---|---|---|
| CS-01 | `POST/PUT/DELETE` sem `x-pulsepost` | 403 "Origem inválida." em todas as rotas de escrita. |
| CS-02 | `x-pulsepost: 0`, vazio ou `true` | 403. |
| CS-03 | Cabeçalho correto + `sec-fetch-site: cross-site` ou `same-site` | 403. |
| CS-04 | Sem `sec-fetch-site` e sem `Origin` | 403. |
| CS-05 | `Origin: null` | 403. |
| CS-06 | `same-origin` + cabeçalho correto | Aceito. |
| CS-07 | Formulário HTML de outra origem (`<form method=POST>`) | Bloqueado (não envia `x-pulsepost`; o navegador também não envia `application/json`). |
| CS-08 | `GET` não altera estado | Nenhum `GET` cria, apaga ou publica. Exceção: o callback OAuth consome `state` de uso único. |
| CS-09 | CORS | Sem `Access-Control-Allow-Origin` aberto; preflight de origem externa sem sucesso. |

### 6.3 Autenticação e demais controles

| ID | Caso | Esperado |
|---|---|---|
| SEC-11 | Rotas sem identidade | 401, exceto `/api/health`. |
| SEC-12 | `x-cursor-automated-caller` presente | 401. |
| SEC-13 | Identidade não verificada ou não pessoal | 401. |
| SEC-14 | Prévia vs publicado | Dono `preview:` ≠ `production:`; dados não se cruzam. |
| SEC-15 | Respostas e logs | Sem tokens, `code`, `state`, segredos ou corpo bruto do provedor. Cabeçalhos `Cache-Control: private, no-store` e `Referrer-Policy: no-referrer`. |
| SEC-16 | Vazamento por URL | Callback redireciona sem `code` na URL final nem em `Referer`. |
| SEC-17 | Tokens em repouso | Banco contém só texto cifrado (AES-256-GCM); sem tokens em claro. Verificar com banco local de teste. |
| SEC-18 | Injeção | `originalName` com `<script>`, aspas, nomes de 255/256 caracteres: renderizado como texto, 256 recusado. |
| SEC-19 | Parâmetros | `id` não UUID, `offset` negativo/decimal/enorme: 400, nunca 500. |
| SEC-20 | Dependências | `npm audit` sem vulnerabilidade alta/crítica não justificada. |
| SEC-21 | Repositório | Varredura por secrets no histórico (git) e em `.env.example` sem valores reais. |

## 7. Critérios de aceite

Release candidato aprovado quando:

1. `npm run build` e `npm test --prefix frontend` passam, sem avisos de tipo.
2. Todos os casos **P0** passam: UP-01 a UP-05, UP-08 a UP-11, UP-16, AC-01 a AC-03, NG-01 a NG-07, PB-01 a PB-04, PB-08 a PB-13, SEC-01 a SEC-08, CS-01 a CS-06, SEC-11 a SEC-17.
3. Nenhum defeito aberto de severidade crítica ou alta; os médios têm responsável e data.
4. Nenhum segredo, token, `code` ou `state` aparece em respostas, logs, capturas ou no repositório.
5. Mobile e desktop sem bloqueio nos caminhos principais (envio, conectar, publicar, agendar, cancelar, histórico).
6. Fase C: cada rede autorizada conclui conectar, reconectar, desconectar e uma publicação privada ou orientação manual, ou fica registrada como "bloqueada pela rede" com a causa (auditoria, escopo, acesso). Redes sem autorização ficam "não testadas", nunca "aprovadas".
7. Comportamentos documentados (agendamento depende da aba aberta, limites de partes, limites de cada rede) conferem com a interface e o README.

Severidade: **Crítica** (vazamento de dados/token, IDOR, publicação indevida), **Alta** (fluxo principal quebrado, publicação duplicada), **Média** (mensagem errada, falha com contorno), **Baixa** (visual).

## 8. Ordem de execução

1. **Fase A, estático e automático:** instalar, compilar, testes existentes, `npm audit`, varredura de secrets, bundles (AC-05, SEC-20, SEC-21).
2. **Fase B, local com identidade fictícia, sem redes:**
   1. Segurança primeiro: CS-01 a CS-09, SEC-11 a SEC-19, IDOR SEC-01 a SEC-10 (duas identidades).
   2. Upload: UP-01 a UP-19.
   3. Contas sem credenciais e negativos: AC-01 a AC-08, NG-02 a NG-08.
   4. Publicação com provedor simulado: PB-01 a PB-19.
   5. Mobile/desktop sem contas: MOB-01 a MOB-09.
3. **Fase B2, prévia hospedada:** AC-07, interface, segurança de cabeçalhos, MOB.
4. **Ponto de autorização:** o responsável confirma por rede, por escrito, o perfil de teste, o app configurado (secrets salvos por ele) e as URIs cadastradas. Sem isso, parar aqui.
5. **Fase C, app publicado, uma rede por vez** (YouTube, depois TikTok, depois Instagram, do menor para o maior risco de revisão): CN-01 a CN-11, NG-01, NG-09 a NG-14, PR-xx, MOB-05. Antes de cada publicação, confirmar o perfil e a visibilidade privada. Depois, remover posts de teste e desconectar (CN-07).
6. **Regressão final:** repetir os P0 de segurança no app publicado (IDOR, CSRF) e fechar o relatório.

## 9. Relatório

Para cada caso: ID, resultado (passou/falhou/bloqueado/não testado), build, ambiente, evidência sanitizada e defeito vinculado. Resumo final com contagem por fase, lista de bloqueios por rede e recomendação de aprovar ou não.

## 10. Checklist resumido

- [ ] Build e testes automatizados verdes
- [ ] Segurança local: CSRF (CS-01..09), IDOR (SEC-01..10), 401 (SEC-11..13)
- [ ] Upload: tipos, 64 MiB, partes de 3 MiB, ordem/duplicata, limite de 12, expiração
- [ ] Contas sem secrets e OAuth negado/estado inválido tratados sem vazamento
- [ ] Publicar agora, agendar, fila, cancelar, histórico, manual TikTok (provedor simulado)
- [ ] Mobile 320/390 e desktop 1440, sem bloqueio
- [ ] **Autorização do responsável por rede** (ponto de parada)
- [ ] YouTube: conectar, reconectar, desconectar, publicação privada
- [ ] TikTok: conectar, reconectar, desconectar, direto ou manual
- [ ] Instagram: conectar, reconectar, desconectar, Reel
- [ ] Regressão de segurança no app publicado
- [ ] Posts de teste removidos; relatório entregue
