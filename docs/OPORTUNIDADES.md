# Oportunidades — PulsePost

Roadmap priorizado em 19 de dezembro de 2026. Nenhum item daqui está implementado. Limites de API mudam; na hora de construir, reler a spec oficial do item e o contrato que o código já cumpre.

O PulsePost hoje faz uma coisa: a pessoa envia um MP4 ou MOV de até 64 MiB, escolhe YouTube, Instagram e TikTok, e confirma. O login é o oficial de cada rede. O arquivo não fica em URL pública. Há uma conta por rede, uma legenda para todas, e a fila só anda com a página aberta. O agendamento aceita até 30 dias. Instagram publica Reel. YouTube usa `videos.insert` com categoria fixa em 22. TikTok usa Direct Post de vídeo, com comentários, dueto e costura desligados.

A prioridade abaixo protege esse contrato. Foto, rede nova e agência que precisem de URL pública, de várias contas ou de review longo ficam atrás dos ajustes que deixam o envio atual cair no formato certo.

## Como ler a matriz

Notas de 1 a 5. Impacto mede o ganho para quem já publica o mesmo vídeo nas três redes. Esforço mede o quanto o item mexe no arquivo único, na conta única, na legenda única e na fila da aba. Risco de API mede review, auditoria, URL pública e restrição geográfica.

| Faixa | Significado |
|---|---|
| Agora | Quick win. Cabe no modelo atual, risco baixo. |
| Em seguida | Vale a pena logo depois, ainda sem virar outro produto. |
| Aposta | Valor real, com modelo novo ou review que pode travar o lançamento. |
| Fora | Sem API orgânica utilizável, ou o caminho quebra o contrato do app. |

## Matriz de prioridade

| # | Oportunidade | Faixa | Imp. | Esf. | Risco | Leitura |
|---|---|---|---|---:|---:|---|
| 1 | Pré-voo Shorts, Reels e TikTok | Agora | 5 | 2 | 1 | O arquivo já decide o destino. O app só mede a duração. |
| 2 | Título, legenda e hashtags por rede | Agora | 5 | 2 | 1 | Um texto de 2.200 caracteres vai inteiro para regras diferentes. |
| 3 | Templates de texto, sem modelo | Agora | 3 | 2 | 1 | Textos salvos por usuário. Entra no mesmo corte do item 2 se couber. |
| 4 | Facebook Reels na Página já ligada | Em seguida | 4 | 3 | 3 | Mesmo login Meta e upload `rupload`. O corte aceito é 3–90 s. |
| 5 | Fila que publica com a aba fechada | Em seguida | 5 | 4 | 1 | Calendário visual em cima da fila atual aumenta post perdido. |
| 6 | Arquivo acima de 64 MiB | Em seguida | 3 | 3 | 1 | O Reel do Instagram aceita até 300 MB. O banco guarda o arquivo inteiro. |
| 7 | Metadados do YouTube | Em seguida | 2 | 2 | 2 | Categoria 22 está fixa. Shorts não tem campo próprio na API. |
| 8 | Pinterest, pin de imagem em base64 | Aposta | 3 | 3 | 2 | Única foto que não pede URL pública. Exige board. |
| 9 | Carrossel no Instagram | Aposta | 4 | 4 | 4 | Imagem pede `image_url` pública. Reel não entra no carrossel. |
| 10 | Threads | Aposta | 3 | 4 | 4 | Texto de 500 caracteres. Mídia por URL pública. Outro login Meta. |
| 11 | Foto no TikTok | Aposta | 3 | 4 | 5 | Só `PULL_FROM_URL` em domínio verificado. Mesma auditoria do vídeo. |
| 12 | LinkedIn, perfil pessoal | Aposta | 2 | 4 | 3 | `w_member_social` é self-serve. O núcleo do app é vídeo curto. |
| 13 | LinkedIn, página de empresa | Fora | 2 | 5 | 5 | Community Management pede pessoa jurídica. App negado não reabre o pedido. |
| 14 | Times e agências | Aposta | 4 | 5 | 3 | Uma identidade e uma conta por rede. Várias Páginas já são recusadas. |
| 15 | Kwai e Kuaishou | Fora | 2 | 5 | 5 | Kwai internacional sem API de post orgânico. Kuaishou é a plataforma chinesa. |
| 16 | Legenda gerada por modelo | Aposta | 4 | 4 | 2 | Só depois do texto por rede, com revisão humana antes de publicar. |

Quick wins são os itens 1 a 3. A primeira rede nova é o item 4, e ela espera o pré-voo. Grandes apostas são fotos, Threads, LinkedIn pessoal, times e texto gerado. Kwai e página de empresa no LinkedIn ficam de fora.

## Próximo sprint

Três entregas, nesta ordem. A terceira sai do sprint se o pré-voo e o texto por rede ocuparem o corte.

### 1. Pré-voo de formato

Antes de enfileirar, ler duração, largura e altura no próprio navegador. O preview de vídeo já abre o arquivo. Mostrar o destino de cada rede marcada e impedir o envio quando a API daquela rede recusa o arquivo.

| Destino | O que mostrar |
|---|---|
| YouTube | Short se a altura for maior ou igual à largura e a duração for de até 3 minutos. Fora disso, vídeo longo. `#Shorts` não muda a classificação. |
| Instagram | Reel entre 3 segundos e 15 minutos. Recomendar 9:16. Abaixo de 3 segundos ou acima de 15 minutos, a API recusa. |
| TikTok | Manter o teto que `creator_info` já devolve. Mostrar esse teto ao lado dos outros dois cortes. |
| Facebook Reels | Ainda sem publicar. Se a duração sair de 3–90 segundos, avisar que essa rede, quando existir, não recebe o arquivo. |

Avisos fixos, sem bloquear à toa:

- Projeto Google sem auditoria tende a deixar o vídeo privado. O formulário já abre em privado.
- App TikTok sem auditoria só publica em privado (`SELF_ONLY`) e tem teto de usuários. O código já trata esses erros como ação manual.
- Short acima de 1 minuto com reivindicação ativa de Content ID fica bloqueado no YouTube inteiro.
- Este sprint não transcodifica, não corta e não gera legenda.

### 2. Texto por rede

Um campo base e uma sobrescrita por rede, com contador ao vivo.

| Rede | Limite a mostrar |
|---|---|
| YouTube | Título de 100 caracteres. Descrição de até 5.000. Hoje a legenda compartilhada corta em 2.200. |
| Instagram | 2.200 caracteres, 30 hashtags e 20 menções. A legenda do carrossel, no futuro, fica no container pai. |
| TikTok | 2.200 caracteres no campo `title` do Direct Post de vídeo. |

Hashtags entram como contagem e aviso. Sugestão por modelo fica no item 16. Dois ou três templates de texto por usuário cabem neste corte se o contador ficar simples: são strings salvas, sem grade visual e sem IA.

O pedido de publicação já guarda opções em JSON. O modelo ainda tem uma legenda só. A mudança é estender esse pedido, não criar um editor.

### 3. Facebook Reels, só no corte de 3 a 90 segundos

Primeira rede nova. Reusa o login Meta e o upload que o Instagram já faz para o `rupload`, sem expor o arquivo. Escopo novo: `pages_manage_posts`, além dos que o Reel do Instagram já pede (`pages_show_list`, `pages_read_engagement`). A pessoa precisa reconectar. O token da Página já existe; publicar na Página exige esse escopo e a tarefa `CREATE_CONTENT`.

Recusar no pré-voo o que a tabela da Meta recusa: menos de 3 segundos, mais de 90 segundos, ou proporção fora de 9:16 na recomendação oficial. O erro `1363040` aceita entre 16:9 e 9:16; a spec de produto pede 9:16 e no mínimo 540×960. Resolução recomendada: 1080×1920. O guia de Reels da Página limita a 30 posts pela API em 24 horas.

Acesso padrão da Meta publica para quem tem papel no app. Outras pessoas exigem acesso avançado, verificação de negócio e revisão. Para o app privado de um criador, o acesso padrão pode bastar para a própria Página. Tratar isso como limite conhecido, não como lançamento para qualquer conta.

Um Reel de 3 minutos que o Instagram aceita não entra no Facebook. O pré-voo do item 1 é o que impede esse envio.

## Shorts, Reels e TikTok

Não existe um corte único. O mesmo arquivo pode ser Short no YouTube, Reel no Instagram e recusado no Facebook.

| | YouTube Short | Instagram Reel | TikTok, vídeo | Facebook Reel |
|---|---|---|---|---|
| Duração | Até 3 minutos, quadrado ou vertical, em envios desde 15 out 2024 | 3 segundos a 15 minutos | Teto por conta, via `creator_info` | 3 a 90 segundos |
| Como a rede decide | Aspecto e duração. A API não tem campo de Short | `media_type=REELS` | Direct Post em `video/init`, com `FILE_UPLOAD` | `/{page-id}/video_reels` |
| Tamanho na API | Até 256 GiB | Até 300 MB | Acima do teto do app; o envio é em partes | Binário no `rupload` |
| Tamanho no PulsePost | 64 MiB, MP4 ou MOV | Igual | Igual | Igual, quando existir |
| Texto | Título 100; descrição até 5.000 | 2.200; 30 hashtags; 20 @ | 2.200 no `title` | Descrição da Página; confirmar o teto na spec ao implementar |
| Privacidade e cota | Padrão privado no app. `videos.insert` consome cota alta do projeto Google (na prática histórica, 1.600 de 10.000 unidades por dia). Confirmar na console antes de prometer volume | 100 posts pela API em 24 horas móveis. O trecho de carrossel da doc ainda cita 50; ler `content_publishing_limit` | Sem auditoria: privado e até 5 usuários em 24 horas. Cerca de 15 posts por criador em 24 horas, somando todos os clientes Direct Post | 30 posts pela API em 24 horas |
| Música e interação | Short acima de 1 minuto com Content ID ativo bloqueia no mundo todo | App não escolhe trilha | Consentimento de música. Comentário, dueto e costura ficam desligados | Sem equivalente no app |
| O que o app mede hoje | Duração | Duração | Duração contra o teto da conta | Nada |

O pré-voo usa essa tabela. Ele não tenta unificar os cortes.

## Fotos e carrossel

O banco é de um vídeo: MIME `video/mp4` ou `video/quicktime`, checagem de `ftyp`, no máximo 12 arquivos por usuário, uma publicação por arquivo. Foto e carrossel pedem álbum, outro MIME e mais de um item por publicação.

| Caminho | O que a API pede | Efeito no contrato atual |
|---|---|---|
| Foto no Instagram | JPEG até 8 MB, proporção entre 4:5 e 1,91:1, `image_url` em servidor público | Quebra a regra de não servir o arquivo |
| Carrossel no Instagram | Até 20 imagens, vídeos ou mistura. Reel não entra. Legenda só no pai, até 2.200 caracteres. Imagem segue `image_url` | O item de vídeo pode usar upload resumable. A imagem, não |
| Stories | Imagem por URL, ou vídeo de 3–60 segundos até 100 MB | Vídeo cabe no `rupload`. Imagem, não. Fora do núcleo |
| Foto no TikTok | Até 35 imagens, `PULL_FROM_URL`, domínio verificado, título de 90 unidades UTF-16 e descrição de 4.000. Escopo `video.publish` | URL pública verificada, mais a auditoria que o vídeo já exige |
| Pinterest | `image_base64` ou URL. JPEG ou PNG. Título 100, descrição 800, link e `board_id`. Carrossel de 2 a 5 imagens no contrato v5 | Base64 preserva o arquivo fora de URL pública. Confirmar o carrossel no OpenAPI ao implementar |
| Vídeo no Pinterest | Registro, upload, espera e pin com capa obrigatória | Mais estados do que o Reel atual, para uma rede que o criador ainda não usa |
| YouTube | Sem post de foto utilizável na Data API | Fora |
| Threads | Imagem ou vídeo por URL pública | Mesmo bloqueio da foto no Instagram |

Fotos esperam uma decisão explícita de produto. A recomendação é manter o arquivo fora de URL pública. Com essa regra, Instagram, Threads e TikTok em foto ficam parados. O único caminho de foto compatível é o pin do Pinterest em base64, e ele vem depois do sprint, porque o hábito do app é vídeo.

Carrossel só de vídeo no Instagram é possível sem URL pública, e mesmo assim é aposta: o modelo deixa de ser um arquivo, Reel não pode ser item, e cada filho tem container próprio. Não entra no próximo sprint.

## Outras redes

**Facebook Reels** é a única rede nova do horizonte curto. O motivo está no sprint, item 3.

**Pinterest** é a aposta de foto, não de vídeo. O OAuth pede escopos de board e de pin. O criador escolhe o board. Vídeo no Pinterest fica atrás da imagem.

**Threads** publica texto, imagem, vídeo e carrossel de 2 a 20 itens, com permissões `threads_basic` e `threads_content_publish`. Sem acesso avançado, só testers do app publicam. O texto para em 500 caracteres e a mídia documentada vem de URL pública. É outro produto Meta, com outro login. Entra quando o contrato de URL mudar, ou quando houver texto puro sem mídia.

**LinkedIn pessoal** usa a Posts API com `w_member_social`, no produto Share on LinkedIn. Dá para postar texto, imagem e vídeo no perfil de quem autorizou. Leitura dos posts do membro é permissão fechada. O esforço é um provedor novo para um formato que não é o vídeo curto das outras três redes.

**LinkedIn empresa** pede o Community Management API: organização, e-mail corporativo, página verificada e review. A negação impede reaplicar com o mesmo app. Fica fora até existir uma empresa disposta a esse processo.

**Kwai internacional** não tem API pública de publicação orgânica. A plataforma web de publicação foi desligada. O que existe em `developers.kwai.com` é Marketing API de anúncio. **Kuaishou** tem upload e publish em `open.kuaishou.com`, para desenvolvedor na plataforma chinesa, com escopo `user_video_publish`. Nenhum dos dois entra no roadmap.

## Legendas, calendário e times

**Hashtags assistidas**, neste ciclo, são contagem e teto por rede. Lista pronta gerada por modelo espera o texto por rede existir, porque cada destino corta em um lugar diferente. Publicar texto de modelo sem revisão esbarra em `spam_risk_text` no TikTok e em hashtag além do teto no Instagram.

**Templates** são poucos textos reutilizáveis por usuário. Grade de layout, pack de agência e variação automática ficam fora.

**Calendário** já tem data e hora, janela de 30 dias e uma fila. Quem executa a fila é a página aberta: o layout chama a fila ao carregar e de novo a cada 10 segundos. Uma vista de mês, sem um processo que rode com a aba fechada, faz o horário combinado falhar em silêncio quando o navegador suspende a guia. A ordem é a fila independente (item 5) e, só depois, a vista de calendário. O processo novo precisa manter o que a fila já garante: um trabalho por vez, sem repetir envio de resultado incerto, e cancelamento só antes de começar.

**Times e agências** pedem outro dono dos dados. Hoje a identidade verificada é uma pessoa, `social_accounts` tem uma linha por rede, e o login da Meta recusa quem tem mais de uma Página ligada. Agência significa várias contas na mesma rede, escolha de Página, papéis e fila por cliente. Isso vem depois do criador solo publicar no formato certo. Várias contas na mesma rede são o primeiro degrau, ainda sem papel de agência, e também ficam fora deste sprint.

## Fora deste ciclo

- Implementar qualquer item deste arquivo.
- Servir mídia em URL pública para Instagram, Threads ou TikTok.
- Kwai, Kuaishou e página de empresa no LinkedIn.
- Legenda por modelo, calendário visual e assentos de agência.
- Transcodificar para forçar 9:16 ou cortar para 60 ou 90 segundos.
- Subir segredo, mudar deploy ou pedir review de app. Review, quando chegar, é consequência do item 4, não deste documento.

## Onde isso mora hoje

| Comportamento | Lugar |
|---|---|
| Redes `youtube`, `instagram`, `tiktok` | `frontend/src/types.ts` |
| MP4/MOV, 64 MiB, `ftyp` | `frontend/server/videos.ts` |
| Reel, `videos.insert`, Direct Post | `frontend/server/publish.ts` |
| Uma legenda, 30 dias, um envio por vídeo | `frontend/server/jobs.ts` |
| Fila com a página aberta | `frontend/src/components/Layout.tsx` |
| Uma conta por rede; várias Páginas recusadas | `frontend/server/providers.ts`, tabela `social_accounts` |

## Fontes

Checadas em 19 de dezembro de 2026.

- [IG User Media](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media) — imagem, Reel, Story, carrossel e `image_url`.
- [Content Publishing](https://developers.facebook.com/documentation/instagram-platform/content-publishing) — 100 posts em 24 horas; o texto de carrossel ainda cita 50.
- [YouTube, vídeos de até 3 minutos](https://support.google.com/youtube/answer/15424877) — Short por aspecto e duração; Content ID acima de 1 minuto.
- [videos.insert](https://developers.google.com/youtube/data/reference/rest/v3/videos/insert) — atualizado em 3 de dezembro de 2026; até 256 GiB; sem campo de Shorts.
- [TikTok Content Sharing Guidelines](https://developers.tiktok.com/docs/en/content-sharing-guidelines) — 30 de novembro de 2026; app sem auditoria.
- [TikTok, post de foto](https://developers.tiktok.com/docs/en/content-posting-api-reference-photo-post) — 16 de dezembro de 2026; `PULL_FROM_URL`.
- [TikTok, Direct Post](https://developers.tiktok.com/docs/en/content-posting-api-get-started) — 16 de dezembro de 2026.
- [Facebook Reels Publishing](https://developers.facebook.com/documentation/video-api/guides/reels-publishing) — 3–90 segundos, `pages_manage_posts`, 30 posts em 24 horas.
- [Threads, posts](https://developers.facebook.com/documentation/threads/posts) — 500 caracteres e URL pública.
- [Pinterest, criar pin](https://developers.pinterest.com/docs/api/v5/pins-create/) e [vídeo](https://developers.pinterest.com/docs/work-with-organic-content-and-users/create-boards-and-pins/).
- [LinkedIn Posts API](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api) — perfil e organização são permissões diferentes.
- [Kwai, plataforma de publicação desligada](https://cp.kwai.com/newCreator/) e [Marketing API](https://developers.kwai.com/) — anúncio, não post orgânico.
- [Kuaishou Open Platform](https://open.kuaishou.com/platform/openApi?menu=20) — publish de vídeo na plataforma chinesa.
