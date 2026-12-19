# PulsePost — mercado de publicação multi-rede no Brasil

Leitura em 19 de dezembro de 2026, horário de Brasília. A PTAX de referência é a de sexta-feira, 18/12/2026 (sábado não tem boletim): venda a R$ 5,6807. Conversões de dólar para real usam essa taxa, sem IOF e sem spread de cartão. Preço de concorrente muda; a tabela vale para a página citada na data da leitura.

Este documento descreve para quem vender, por quanto, contra quem, e o que impede cobrar agora. Não altera o produto.

## Tese

O PulsePost cabe no criador solo que grava no celular e hoje abre YouTube, Instagram e TikTok para mandar o mesmo corte. A frase que a página de preço aguenta é: um vídeo, três redes, login no site oficial, no celular.

A suíte da agência já tem dono no Brasil. A mLabs e o Gerenciador de Redes Sociais da KingHost (o antigo Etus) falam português, cobram em real, aceitam Pix e entregam calendário, aprovação, relatório e suporte. Buffer, Later, Publer e Metricool fazem o agendamento multi-rede com publicação em segundo plano. Predis.ai vende a peça criativa; o envio automático nem entra no plano de entrada.

Cobrar antes de três condições gera reembolso e avaliação ruim:

1. A fila publica com o celular bloqueado e a aba fechada.
2. A Meta libera Advanced Access para clientes que não têm papel no app.
3. O TikTok conclui a auditoria de Direct Post, e o post pode sair do modo privado.

Até lá o produto serve para as contas de teste de quem opera o app, não para uma base pagante.

## O que esta versão faz

Fonte: `README.md` e o fluxo em `docs/COMPONENTES.md`, nesta branch.

O usuário envia um MP4 ou MOV, escolhe os perfis já autorizados e confirma. O login acontece no Google, na Meta e no TikTok. A interface não pede senha, código nem token. As autorizações ficam cifradas no servidor. Isso é o diferencial de confiança, e é real.

A interface é um site em português, desenhado primeiro para a tela estreita: navegação fixa na base, coluna única, e duas colunas só a partir de 720 px. É um site responsivo. Não há app na App Store nem na Play Store, nem manifesto de PWA.

Limites que mudam a conversa de venda:

| Limite atual | Efeito no cliente |
|---|---|
| Arquivo até 64 MiB | Um Reel ou Short de cerca de um minuto, exportado pelo celular em 1080p, frequentemente passa disso. O YouTube, na API, aceita até 256 GiB. O teto é nosso. |
| Até 12 arquivos por usuário | Aceitável para uma pessoa. Estoura no primeiro freelancer com vários clientes. |
| Uma publicação por upload | Combina com a promessa de "um vídeo". |
| Agendamento de até 30 dias | Serve o criador. A agência planeja o mês seguinte e vai achar curto, sem ser o bloqueio principal. |
| A versão hospedada processa uma rede por vez, com a página aberta e ativa | Se o navegador suspende a aba, o envio espera a próxima abertura e pode sair depois da hora. No celular isso é o caso comum. Concorrente pago publica em servidor. |
| Instagram: conta profissional ligada a uma Página do Facebook, com direito de publicar | Muito criador solo tem conta profissional sem Página. O cadastro trava antes do primeiro Reel. |
| TikTok sem publicação direta cai para instrução manual no Histórico | O usuário termina no app do TikTok. A promessa de "um toque" fica pela metade. |
| Uma legenda e um título para todas as redes | YouTube, Reel e TikTok pedem textos diferentes. O criador que liga para isso edita na rede depois, ou não assina. |
| Sem relatório, caixa de entrada, aprovação, Canva ou equipe | Fora do escopo do criador solo. É o motivo para não vender para agência nesta versão. |

A visibilidade padrão do YouTube no formulário é "privado". Isso é escolha da interface. Desde 2 de novembro de 2026, a política do Google deixou de forçar vídeo privado em projeto não auditado (ver riscos).

## Demanda

O Brasil tem criadores de sobra e poucos dispostos a pagar por mais uma ferramenta.

- A Influency.me contabilizou 2,1 milhões de influenciadores em 2025, cerca de 100 mil a mais que no ano anterior (+8%). A Exame republicou o levantamento em 6 de novembro de 2026 e lembrou que outras metodologias chegam a 3,8 milhões só no Instagram.
- O Estadão, em matéria de 25 de junho de 2025 atualizada em 17 de novembro de 2025, cita o Influencer Marketing Hub: o Brasil teria mais de 3,8 milhões de criadores no Instagram (15,8% do total global) e a segunda maior fatia de posts patrocinados (14,5%, atrás dos Estados Unidos).
- A página do relatório 2026 da HypeAuditor fala em mais de 4,4 milhões de criadores só no Instagram e chama o Brasil de segundo maior mercado de influenciadores.
- A mesma matéria da Exame resume o Censo dos Criadores de Conteúdo, da Wake Creators, com mais de 4,5 mil respostas: 83% têm até 100 mil seguidores e só 9% vivem exclusivamente de conteúdo.
- Verba de anúncio em mídia social no Brasil em 2024: mais de R$ 20 bilhões, 53% do digital, segundo Kantar Ibope e IAB Brasil citados pelo Estadão. Isso é mídia paga de marca. Não é o mercado de software de agendamento. Usar os R$ 20 bilhões como tamanho do PulsePost infla o plano.

Os números de criadores divergem porque cada um define "influenciador" de um jeito. Para este produto, a leitura útil é outra: a maior parte posta pouco, para uma audiência pequena, e já tem três aplicativos oficiais de graça. Quem paga mensalidade hoje é quem vive de publicar para cliente.

Há mais de 500 agências e plataformas de influência no país (levantamento da 140 Online, 11 de agosto de 2026). Elas gerem talento e campanha. O comprador de mLabs é outro: social media freelancer e agência pequena que precisa de calendário, aprovação e relatório. Os dois grupos aparecem no mesmo debate e compram coisas diferentes.

## Concorrentes

Preço para uma pessoa que publica em YouTube, Instagram e TikTok. "Marca" ou "social set", quando o fornecedor usa o termo, é um cliente com um perfil de cada rede. "Canal" ou "conta" é um perfil só: três redes contam três.

| Produto | Preço lido | O que a pessoa leva | Onde ganha do PulsePost | Onde o PulsePost pode ganhar |
|---|---|---|---|---|
| Apps oficiais (YouTube Studio, app do Instagram / Meta Business Suite, app do TikTok) | R$ 0 | Agendar em cada rede, no app de cada uma | De graça, estável, sem revisão de app de terceiro | Três uploads, três textos, três sessões. É o hábito que o PulsePost substitui. |
| mLabs | R$ 49,90/mês por marca no mensal; no anual, R$ 29,90/mês equivalentes e R$ 358,80 à vista no Pix. Inbox e automações + R$ 19,90/mês por marca. Usuários ilimitados. Teste de 7 dias sem cartão. | Agendamento ilimitado, várias redes além das três, calendário, aprovação, Canva, relatório, IA de legenda, WhatsApp | Produto completo em português, Pix, nota e suporte. Desconto por volume a partir de 5 marcas; 10 ou mais vão para o comercial. | Preço e complexidade sobram para quem só quer mandar um vídeo. |
| KingHost, Gerenciador de Redes Sociais (ex-Etus) | A página oficial, em 19/12/2026, anuncia "a partir de R$ 17,99/mês". A grade mensal/trimestral/anual não veio no conteúdo público dessa URL. Leituras de outubro e novembro de 2026, feitas por terceiros na página da KingHost, descreviam R$ 19,90 mensal, R$ 17,90 trimestral e R$ 15,90 anual para contratação nova, com renovação no preço cheio (havia valor riscado de R$ 27,90) e tributos em torno de 10,5%. | Agendamento multi-rede, workflow, relatório mensal, IA Hal-2 | Barato, em português, com equipe e relatório. Teste citado de 14 dias. | A página vende "gestão". O criador que não quer painel de agência compara mal. |
| Reportei | Até 5 projetos, mensal: Starter R$ 74,90, Pro R$ 109,90, Premium R$ 199,90. Anual à vista: R$ 749, R$ 1.099 e R$ 1.999. Teste de 3 dias. | Relatório e dashboard. O agendamento fica no Flux, produto à parte (uma leitura de 20/10/2026 citava R$ 29,90 para 1 projeto). | É a ferramenta de prestação de contas da agência. | Outro trabalho. Não é substituto nem alvo. |
| Buffer | Grátis: 3 canais e 10 posts agendados por canal. Essentials: US$ 5 por canal/mês no anual (US$ 6 no mensal), 1 usuário. Team: US$ 10 / US$ 12, usuários ilimitados e aprovação. Preço atualizado pelo Buffer em novembro de 2025. Três redes no Essentials anual: US$ 15 ≈ R$ 85, mais IOF se o cartão for internacional. | Agendamento de verdade, analytics, inbox, API | Publica sem a aba aberta. Marca conhecida. | Dólar por canal. Três redes já passam de R$ 85 antes do IOF de 3,5% do cartão internacional. Interface em inglês. |
| Later | Starter US$ 18,75/mês no anual (a página mostra 25% de desconto, "3 months free"); Growth US$ 37,50; Scale US$ 82,50. Cada social set inclui um perfil de cada plataforma suportada (entre elas Instagram, TikTok e YouTube). Starter: 1 set, 1 usuário, 30 posts por perfil. ≈ R$ 107/mês no Starter anual. | Visual do Instagram, melhores horários, link in bio | Mais rede e mais analytics no mesmo set. | Caro para um corte só. Pouco falado no balcão brasileiro em relação à mLabs. |
| Publer | Professional a partir de US$ 5 por conta/mês (US$ 4 no anual, −20%), Business a partir de US$ 10 (US$ 8 no anual). Cada 10ª conta sai grátis. Leitura do calculador por terceiro em 28/11/2026: 3 contas no Professional anual ≈ US$ 9,60/mês ≈ R$ 55. | Agendamento, bulk, e no Business analytics e aprovação | Preço por conta ainda competitivo em dólar, e publica em background. | Três contas já não são "um plano de criador" redondo. Inglês. Cobrança em dólar. |
| Metricool | Grátis: 1 marca, 20 posts/mês, analytics de 30 dias, sem LinkedIn nem X. Starter desde US$ 20/mês no anual para até 5 marcas (US$ 36 para 10); no mensal, US$ 25 e US$ 45. Advanced desde US$ 53 no anual. | Marca inteira, não por canal. Plano grátis utilizável. Relatório. | O grátis cobre o criador ocasional. Cinco marcas a US$ 20 competem com a mLabs. | Para uma marca, o pago é caro (≈ R$ 114). O grátis lembra o criador de que agendar pode custar zero. |
| Predis.ai | Na página, em promoção de Natal até 26/12/2026: Core US$ 19/mês no anual (US$ 32 ao lado) e Rise US$ 40 (US$ 79). Enterprise+ US$ 212 no anual. Core: 1 marca, 10 canais, sem auto-post. Rise: até 4 marcas e auto-post. Trial de 3 dias com cartão. | Gera imagem, vídeo e anúncio | Resolve "não tenho o vídeo". | Outro trabalho. Sem auto-post, o Core não substitui o PulsePost. Com auto-post, o Rise custa ≈ R$ 227/mês na promo anual. |

Hootsuite e Sprout ficam de fora da tabela de propósito. O preço deles é de time de marketing, uma faixa em que o PulsePost não entra.

Leitura da tabela: o criador solo brasileiro compara o PulsePost com R$ 0 (três apps) e com cerca de R$ 18 a R$ 50 (KingHost e mLabs). Ferramenta em dólar só entra na conta de quem já opera em inglês. O plano grátis do Metricool é o lembrete de que "agendar um pouco" não precisa custar nada.

## Cliente ideal

### Agora: criador solo

Pessoa física no Brasil, grava no celular, publica o mesmo vídeo curto no YouTube (Shorts ou vídeo curto), no Instagram (Reel, conta profissional) e no TikTok, várias vezes por semana. Audiência típica até 100 mil seguidores, que é a faixa de 83% do censo citado. Não tem cliente para prestar contas. Aceita uma legenda só se o envio for rápido. Paga no Pix. Fala com suporte pelo WhatsApp, em horário de Brasília.

O trabalho que ela compra: sair de três apps para um envio, sem entregar a senha.

Sinais de que é ela: reclama do tempo de repostar, já tomou susto com "painel que pede a senha do Instagram", posta do ônibus ou da loja, não pede relatório na primeira conversa.

### Em seguida: social media freelancer, com uma condição

Uma pessoa, 3 a 8 marcas de comércio local, ainda sem equipe. Só entra quando existirem fila em servidor, arquivo bem acima de 64 MiB, legenda por rede e mais de uma marca na mesma conta. Aprovação do cliente e relatório continuam fora. Enquanto a mLabs entrega isso por menos de R$ 50 por marca no mensal, esse freelancer não troca.

### Fora desta fase: agência

Agência compara usuários, permissão, aprovação por link ou WhatsApp, calendário do mês, relatório com logo, várias marcas com desconto e nota fiscal recorrente. A mLabs foi desenhada para essa conversa. Chegar lá pedindo "um upload" perde a reunião nos primeiros cinco minutos. Voltar nesse segmento pede outro documento, depois que o criador solo renovar.

## Preço sugerido

Cobrar o valor abaixo só depois dos três portões (fila em background, Meta, TikTok). Antes disso, lista de espera. Design partner não paga.

| Plano | Preço | Inclui | Fica de fora |
|---|---|---|---|
| Grátis, perpétuo | R$ 0 | 1 marca (um YouTube, um Instagram, um TikTok). 8 envios por mês. Publicar na hora. | Agendamento. Histórico longo. Segunda marca. |
| Criador | R$ 19/mês no cartão ou no Pix. R$ 190/ano no Pix (R$ 15,83 por mês, dois meses de desconto). | Agendamento de 30 dias, envio com o aparelho bloqueado, os 8 envios deixam de ser teto (um teto alto e explícito, por exemplo 60/mês, evita abuso da cota do YouTube). 1 marca. | Equipe, aprovação, relatório, segunda marca, legenda diferente por rede na v1 paga. |
| Estúdio | Não abrir agora. Quando abrir: R$ 79/mês ou R$ 790/ano, 5 marcas, 1 login. | O plano Criador vezes cinco, legenda por rede, arquivo grande. | Aprovação, relatório, usuários extras. |

Por que R$ 19 e R$ 190:

- Fica abaixo da mLabs mensal (R$ 49,90) e da mLabs anual (R$ 29,90). O PulsePost faz menos, então precisa custar menos, senão a pessoa racional assina a mLabs.
- O anual fica na faixa do "a partir de R$ 17,99" da KingHost e abaixo do preço cheio de renovação que terceiros leram em 2026. Dá para explicar em uma frase: "menos que a suíte, porque só publica o vídeo".
- R$ 19 é uma decisão de Pix, não uma reunião. R$ 49 já compete com a ferramenta completa e pede comparação de funcionalidade, que esta versão perde.
- Três canais no Buffer Essentials anual saem por volta de R$ 85, mais IOF. O preço em real é, sozinho, um argumento contra a ferramenta gringa para esse cliente.
- O anual a R$ 149 ficaria agressivo demais para pagar nota, gateway e WhatsApp. R$ 190 ainda é simples e deixa um colchão.

Regras de cobrança:

- Mensal é o padrão. Anual só para quem já publicou de verdade, ou para quem aceita a ressalva de que uma rede pode pausar o app. Se a Meta ou o TikTok revogam o acesso no meio de um ano pago, o prejuízo é nosso.
- Pix e cartão. Nota fiscal de serviço desde o primeiro pago. Boleto fica fora do plano Criador: inadimplência de boleto não combina com ticket de R$ 19.
- Sem marca d'água. A diretriz de content sharing do TikTok proíbe logo, marca ou texto promocional sobreposto ao vídeo enviado pela API.
- Sem preço em dólar na página brasileira. IOF de 3,5% no cartão internacional é o que o criador paga na ferramenta de fora; não precisa ser o nosso problema.
- Quando o Estúdio existir, o desconto é por marca na mesma conta, no modelo que a mLabs já ensinou o mercado. Negociar caso a caso antes disso só atrasa.

O que não colocar no preço desta fase: crédito de IA, "melhor horário", inbox, impulsionamento, white label. Cada um desses itens puxa uma comparação com quem já cobra por isso.

## Objeções

| Objeção | O que sustenta | Resposta honesta |
|---|---|---|
| "A mLabs já faz isso em português." | Faz, e faz mais. | "A mLabs é a suíte. Aqui é um envio no celular, com login no site de cada rede, por R$ 19. Se você precisa de relatório e aprovação, fica na mLabs." |
| "Eu agendo de graça em cada app." | Verdade, e é o concorrente principal. | Mostrar o relógio: o mesmo arquivo, três destinos, sem digitar a senha. Se a demonstração não for claramente mais curta, a pessoa não assina. |
| "64 MB não cabe o meu vídeo." | Verdade hoje. | Não contornar na conversa. Subir o limite antes de chamar criador para testar. |
| "Fechei a tela e não saiu na hora." | Verdade hoje. | Não vender agendamento enquanto a fila depender da aba. O plano grátis futuro publica na hora; agendar é o que o pago entrega, com servidor. |
| "Saiu privado no TikTok." | Regra de app não auditado: só `SELF_ONLY`, e no máximo 5 usuários em 24 horas, com a conta privada no momento do envio. | Não prometer alcance. Dizer antes. Público só depois da auditoria. |
| "Meu Instagram não conecta." | O fluxo atual pede Página do Facebook ligada à conta profissional. | Explicar no primeiro passo, com um print. Quem não tem Página não é lead ainda; é um pedido de ajuda que não converte. |
| "Não vou dar a senha." | Medo justificado de ferramenta não oficial. | O botão leva ao Google, à Meta ou ao TikTok. O PulsePost não vê a senha. Mostrar a barra de endereço na demonstração. |
| "Cadê o relatório para o cliente?" | Não existe. | "Se o seu cliente cobra relatório, este plano não é o seu." Apontar Reportei ou mLabs sem fingir que está no roadmap do mês. |
| "E se a rede derrubar o app?" | Pode. Advanced Access e auditoria são revogáveis. | Mensal, aviso no mesmo dia, pausa da cobrança no mês em que a rede afetada não publicar. Sem cláusula de "melhor esforço" escondida. |
| "A legenda do TikTok não serve no YouTube." | Uma legenda só, título de até 100 caracteres, texto de até 2.200. | No plano Criador, assumir o limite. Legenda por rede entra no Estúdio, não como promessa solta. |
| "Vocês emitem nota?" | Agência trava sem nota. Criador solo quase não pede, e confia mais quando existe. | NFS-e em todo pago. |
| "No grupo falaram que ferramenta de agência é melhor." | O grupo é de social media, o cliente da mLabs. | Não disputar esse grupo. O criador solo não está nele. |

## Diferenciação

Três frases, cada uma com o limite ao lado.

**Um upload.** Um arquivo, os perfis ligados, uma confirmação. O histórico separa o resultado de cada rede (enviado, falhou, manual). Isso é o produto inteiro. Não é calendário editorial, não é geração de vídeo, não é relatório.

**OAuth oficial.** A autorização é o fluxo de cada plataforma (Google com PKCE, Facebook Login for Business, Login Kit e Content Posting API do TikTok). Escopos usados hoje: YouTube `youtube.readonly` e `youtube.upload`; Meta `instagram_basic`, `instagram_content_publish`, `pages_read_engagement`, `pages_show_list`; TikTok `user.info.basic` e `video.publish`. Senha de rede não passa pela interface. Para o criador brasileiro, isso responde o medo de golpe. Só vale como argumento se a demonstração mostrar a tela oficial. E só vale em produção se o app estiver aprovado para o usuário comum: em modo de desenvolvimento, a Meta restringe quem não tem papel no app.

**Mobile-first.** O layout nasce na largura do telefone, com navegação na base e campos em tamanho que o iOS não amplia sozinho. O criador publica de onde gravou. O que isso não é: app nativo, atalho de compartilhamento do rolo, nem envio que sobrevive ao bloqueio de tela. Later e Buffer têm aplicativo de loja. A nossa vantagem é a página leve em português, desde que a fila não dependa dela ficar aberta. Vender "feito para o celular" junto com "não feche a aba" se anula.

O que não usar como diferencial: inteligência artificial, melhor horário, preço "de agência", quantidade de redes. Nessas linhas a mLabs, a KingHost e o Metricool já falaram primeiro.

## Riscos de aprovação

### Meta (Instagram)

O PulsePost atende várias pessoas, cada uma com o próprio Instagram. Na documentação de App Review da Instagram API, esse é o caso de Tech Provider: Advanced Access e revisão do app. Standard Access, sem revisão, cobre o negócio que a própria pessoa opera, não uma base de clientes.

Permissões que a publicação usa e que a revisão precisa ver no vídeo: `instagram_content_publish` e as de Página ligadas ao Facebook Login (`pages_show_list`, `pages_read_engagement`, `instagram_basic`). A documentação oficial pede app testável por fora, botão de login visível, caso de uso escrito passo a passo, pelo menos uma chamada bem-sucedida de cada permissão pedida, e um screencast do fluxo completo: sair da conta, entrar, conceder permissão, escolher a Página, publicar e mostrar o Reel no Instagram. Pedido que não aparece no vídeo é negado.

A verificação de acesso de Tech Provider, na documentação da Meta, é independente do App Review e dispara justamente em permissões como `instagram_content_publish` quando quem autorizou não tem papel no app. Há relato de mercado, de 2 de dezembro de 2026, de que o formulário dessa verificação foi retirado em 9 de outubro de 2026, com a ressalva de que a Meta pode repor exigências. Confirmar no painel do app. Não decidir isso por blog.

Consequência prática: cliente real não publica no Instagram enquanto o Advanced Access não sair. Teste com a conta de administrador do app passa e engana a equipe.

Atrito de cadastro: o fluxo pede uma Página ligada à conta profissional. Isso é coerente com Facebook Login. A API com Instagram Login usa outras permissões (`instagram_business_content_publish`) e, na documentação, o app não mistura os dois logins. Trocar de login é decisão de produto, não um atalho para pular a revisão. Os dois caminhos passam por App Review para Tech Provider.

### TikTok

Diretriz de Direct Post, atualizada em 30 de novembro de 2026.

Sem auditoria:

- Todo post direto fica em visualização privada (`SELF_ONLY`).
- No máximo 5 usuários postando em uma janela de 24 horas.
- Essas contas precisam estar privadas no momento do envio. Para o vídeo ir a "todos" depois, a pessoa torna a conta pública e muda a privacidade de cada vídeo.

Com ou sem auditoria:

- Teto de criadores ativos em 24 horas, definido na estimativa que o formulário de auditoria declara.
- Teto por criador na janela de 24 horas, em geral em torno de 15 posts, somando todos os apps que usam Direct Post.

Uso que a diretriz marca como inaceitável:

- App que copia conteúdo arbitrário de outras plataformas para o TikTok.
- Utilitário para subir vídeo nas contas que a própria equipe gerencia, ou ferramenta restrita a uso interno.

O PulsePost precisa chegar na auditoria como produto para um público amplo de criadores publicarem o próprio vídeo original, com a pessoa no controle do que sai. "Repostar sozinho o que está no Instagram" e "ferramenta da nossa equipe" são os dois exemplos que a diretriz recusa. O vídeo de demonstração tem que mostrar o criador escolhendo o arquivo, vendo a prévia, editando o texto e confirmando.

O que o fluxo atual já faz a favor da diretriz: mostra o nome devolvido pelo `creator_info`, lista só as privacidades que a API devolve, começa sem privacidade selecionada, barra vídeo mais longo que `max_video_post_duration_sec`, pede consentimento antes do envio e aponta a Music Usage Confirmation. Há prévia do arquivo.

O que a diretriz pede e o fluxo ainda não entrega:

- Comentário, Dueto e Costurar começam desligados e o usuário liga cada um. Se a API disser que a conta desabilitou a interação, a caixa fica cinza. Hoje a interface informa que os três estão desativados, sem escolha.
- Divulgação de conteúdo comercial, desligada por padrão. Ligada, a pessoa marca "a sua marca", "conteúdo de marca" (branded content), ou os dois, com os textos de rótulo que a diretriz fixa. Branded content não combina com "somente eu".
- A frase de consentimento muda quando há branded content: passa a citar também a Branded Content Policy. O texto atual fala em "vídeo não comercial", o que tira da pessoa a decisão que a diretriz exige.
- Avisar que o vídeo pode levar alguns minutos para aparecer no perfil.
- Se o arquivo já está no servidor do app, a diretriz pede `PULL_FROM_URL` num domínio que o app comprovou, e reserva `FILE_UPLOAD` para arquivo que ainda está no aparelho. Esta versão não oferece o vídeo numa URL pública. Isso tem que estar resolvido no desenho do envio antes do formulário de auditoria, sem passar a servir o arquivo aberto na internet.

Marca d'água do PulsePost no vídeo viola a mesma diretriz.

### YouTube

Em 2 de novembro de 2026 o Google reverteu a regra de 28 de julho de 2020: vídeo enviado por `videos.insert` de projeto não verificado deixou de ficar preso em privado. A página de cota, atualizada em 23 de novembro de 2026, diz o mesmo: não é preciso auditoria para publicar público ou não listado dentro da cota padrão. O README ainda avisa que o Google pode restringir projeto não auditado a vídeo privado. A documentação atual do Google diz o contrário. Vale alinhar o texto do produto quando houver uma mudança de código; este documento só registra a divergência.

A cota padrão é o limite que importa: 100 chamadas de `videos.insert` por dia no projeto inteiro (e 100 por minuto), num balde separado, mais 100 `search.list` e 10.000 unidades para o resto. A cota é do projeto Google Cloud, compartilhada por todos os usuários do PulsePost. Cem envios por dia esgotam um lançamento pequeno se ninguém limitar por pessoa. Extensão de cota exige auditoria de compliance. O formulário de auditoria não é o que destrava "público"; é o que destrava volume.

OAuth do Google continua com tela de consentimento e, enquanto o app não passa pela verificação do Google, usuários de teste. Isso é independente da antiga trava de privacidade.

### Como esses riscos entram no negócio

- Não há receita de Instagram em escala sem Advanced Access, nem TikTok público sem auditoria.
- A cota de 100 uploads de YouTube por dia no projeto inteiro pede teto por usuário no plano, antes de qualquer anúncio.
- Suspensão no meio do mês é cenário de cobrança: mensal, e pausa quando a rede deixa de publicar.
- Suporte vai receber "saiu privado" e "não conectou o Instagram" o dia inteiro se o cadastro não avisar antes.

## Go-to-market inicial

Praça: Brasil, português, real, Pix, horário de Brasília. Uma pessoa operando o suporte. Sem anúncio pago enquanto a Meta não aprovar o app que o anúncio divulgaria.

Quem chamar: criador solo que já posta o mesmo corte nas três redes e grava no celular. Nichos em que isso é rotina, não experimento: educação curta, gastronomia de balcão, fitness local, loja de bairro, ministério e igreja que publica o recorte do culto. Faixa de seguidores até 100 mil. Filtro de uma pergunta: "você publica o seu perfil ou o de clientes?" Cliente de terceiros sai da lista desta fase.

Onde falar:

- O próprio conteúdo do fundador, nas três redes, mostrando a barra de endereço do Google, da Meta e do TikTok. O produto é a demonstração.
- Indicação dos 15 design partners, não grupo de Facebook de social media. Esse grupo compra relatório.
- Comentário e resposta em vídeo de "como postar nos três", feito por criador, não por agência.

Onde não gastar esta fase: anúncio para agência, comparação de funcionalidade com a mLabs, Product Hunt como canal principal, preço em dólar, parceria com plataforma de influência.

Oferta, na ordem:

1. Lista de espera com o combinado escrito: Instagram profissional com Página, TikTok pode sair privado, arquivo que caiba no limite do dia, e uma pergunta no fim: pagaria R$ 19 por mês.
2. Quinze design partners, sem cobrança, usando a conta real deles só quando a Meta permitir (papel no app, ou Advanced Access). Medir o que está na seção de ações.
3. Plano Criador aberto só com fila em background, Meta aprovada e TikTok auditado. Grátis com 8 envios e sem agendamento. Pago com agendamento. Trial de 14 dias sem cartão no Criador, no lugar de trial com cartão no estilo Predis: neste ticket, cartão antecipado espanta.
4. Suporte por WhatsApp em dias úteis, horário de Brasília, com resposta pronta para Página do Facebook, post privado e arquivo grande. Nota fiscal em todo pago.

Mensagem: "Um vídeo. Três redes. Login no site oficial. No celular." Qualquer frase a mais (IA, melhor horário, relatório) convida a comparação que esta versão perde.

Meta de leitura, nos primeiros 90 dias depois dos três portões, com os 15 partners: a maioria publica nas três redes; o tempo do envio, com a página aberta, fica na casa de poucos minutos; com a fila em servidor, o agendamento dispara perto do horário com o telefone bloqueado; pelo menos metade diz que pagaria R$ 19 sem pedir relatório. Se a metade não diz, o preço ou o fluxo está errado, e o anúncio espera.

## Cinco ações imediatas

1. Segurar venda e cadastro público até a fila publicar com o celular bloqueado, a Meta conceder Advanced Access (Tech Provider e App Review) e o TikTok concluir a auditoria de Direct Post. Antes disso, só contas com papel no app da Meta, e no máximo cinco usuários TikTok em 24 horas, em modo privado.
2. Ajustar a tela do TikTok ao que a diretriz de 30 de novembro de 2026 pede, antes de gravar o vídeo da auditoria: a pessoa liga comentário, Dueto e Costurar; a divulgação comercial nasce desligada e, ligada, oferece "a sua marca" e "branded content"; o texto de consentimento cita a Branded Content Policy quando for o caso; a privacidade continua sem valor inicial. O enquadramento do app é criador publicando o próprio vídeo original.
3. Subir o teto de 64 MiB antes de colocar criador real para testar. Um minuto em 1080p vertical passa desse tamanho com facilidade. O limite de 256 GiB é o da API do YouTube, não o nosso.
4. Tratar os 100 `videos.insert` por dia como cota do projeto inteiro, compartilhada por todos os usuários, até uma extensão aprovada pelo Google. No plano, limitar cada pessoa (um ponto de partida: 3 envios ao YouTube por dia) para um pico não derrubar os outros.
5. Recrutar 15 criadores solo, nenhum perfil de cliente, com o combinado sobre Página do Facebook e post privado no TikTok. Medir tempo até as três redes, quantos agendamentos se perdem com a aba fechada, e quantos pagariam R$ 19 por mês.

## Fontes

Páginas lidas em 19 de dezembro de 2026, salvo quando a própria fonte traz outra data.

- mLabs, planos e FAQ: [mlabs.com.br/planos](https://www.mlabs.com.br/planos/). Central de ajuda, assinatura (R$ 49,90 mensal e R$ 29,90 equivalentes no anual para 1 marca): [ajuda.mlabs.com.br](https://ajuda.mlabs.com.br/pt-BR/articles/5120283-como-funciona-a-assinatura-da-mlabs).
- KingHost, Gerenciador de Redes Sociais, título com "a partir de R$ 17,99/mês": [king.host/gerenciador-de-redes-sociais](https://king.host/gerenciador-de-redes-sociais). Grade antiga citada por terceiros que leram a página oficial: [Posttar, 16/11/2026](https://posttar.com/posttar-vs-etus) e [Tarrafa, atualizada em 30/10/2026](https://tarrafa.app/alternativa-ao-etus).
- Reportei, até 5 projetos: [reportei.com/pt-pt/planos-e-precos](https://reportei.com/pt-pt/planos-e-precos/). Conferência de terceiro em 15/10/2026: [Fibo Hub](https://fibohub.com/comparativos/reportei-precos-e-planos). Flux à parte, leitura de 20/10/2026: [Mytric Hub](https://hub.mytric.com.br/guias/mytric-hub-x-reportei).
- Buffer, preços e definição de canal: [buffer.com/pricing](https://buffer.com/pricing). A página informa atualização em novembro de 2025.
- Later, preços anuais com 25% de desconto: [later.com/pricing](https://later.com/pricing/). Comparação Buffer x Later, 17/09/2026, inclusive plano grátis do Later e preço mensal cheio: [buffer.com/resources/buffer-vs-later](https://buffer.com/resources/buffer-vs-later/).
- Publer, partida de US$ 5 e US$ 10 por conta: [central de ajuda](https://publer.com/help/en/article/professional-vs-business-vs-enterprise-plans-1sge3f7.md). Calculador (3 contas no Professional anual ≈ US$ 9,60), leitura de 28/11/2026: [PostWire](https://postwire.io/guides/publer-pricing/).
- Metricool, página de preços (grátis, Starter desde US$ 20 no anual, Advanced desde US$ 53): [metricool.com/pricing](https://metricool.com/pricing/). Separação anual/mensal conferida em 11/12/2026: [Fero](https://ferohq.com/guides/metricool-pricing/).
- Predis.ai, Core / Rise / Enterprise+ e a promoção anual até 26/12/2026: [predis.ai/pricing](https://predis.ai/pricing/). Plano sem auto-post no Core, na central: [help.predis.ai](https://help.predis.ai/knowledgebase/en/article/predisai-pricing-plans).
- YouTube, fim da restrição de vídeo privado em projeto não verificado (2/11/2026): [revision history](https://developers.google.com/youtube/data/revision_history). Cota padrão de 100 `videos.insert` por dia e auditoria só para cota extra (página atualizada em 23/11/2026): [Quota and Compliance Audits](https://developers.google.com/youtube/data/guides/quota_and_compliance_audits). Tamanho máximo de 256 GiB: [videos.insert](https://developers.google.com/youtube/data/reference/rest/v3/videos/insert).
- TikTok, Direct Post, tetos, usos inaceitáveis e UX obrigatória, atualizado em 30/11/2026: [Content Sharing Guidelines](https://developers.tiktok.com/docs/en/content-sharing-guidelines). Vídeo de demonstração da revisão: [App Review Guidelines](https://developers.tiktok.com/docs/en/app-review-guidelines).
- Meta, quando o App Review é obrigatório: [App Review for Instagram API](https://developers.facebook.com/documentation/instagram-platform/app-review). O que o screencast precisa mostrar: [Screen Recordings](https://developers.facebook.com/docs/app-review/submission-guide/screen-recordings/). Verificação de Tech Provider: [Access Verification](https://developers.facebook.com/docs/development/release/access-verification/). Relato de que o formulário foi retirado em 9/10/2026: [easycoexistence.com, 2/12/2026](https://easycoexistence.com/meta-tech-provider-instagram-facebook).
- Criadores no Brasil, 2,1 milhões e o censo da Wake: [Exame, 6/11/2026](https://exame.com/carreira/brasil-tem-21-milhoes-de-influenciadores-o-que-o-profissional-de-marketing-precisa-saber/). Recorte da Influency.me: [influency.me/blog](https://influency.me/blog/mercado-de-influenciadores-no-brasil/). 3,8 milhões no Instagram e R$ 20 bilhões de mídia social (Kantar Ibope e IAB Brasil): [Estadão, 25/06/2025, atualizada em 17/11/2025](https://www.estadao.com.br/midia-mkt/mercado-marketing-influencia-20-bi-receita-anunciante/). 4,4 milhões no Instagram: [HypeAuditor, panorama 2026](https://hypeauditor.com/pt/resources/whitepapers/panorama-marketing-de-influencia-brasil-2026/). Agências de influência: [140 Online, 11/08/2026](https://140online.com.br/2026/08/11/as-maiores-agencias-de-influenciadores-do-pais-lista-atualizada/).
- PTAX de venda em 18/12/2026, R$ 5,6807: [boletim diário](https://moed.as/ptax/boletins/). IOF de 3,5% em cartão internacional, usado só como contexto de ferramenta gringa: [Valor Dólar, fechamento de 18/12/2026](https://valordolar.com.br/blog/dolar-hoje-18-12-2026/).
