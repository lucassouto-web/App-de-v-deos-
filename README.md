# Video Publisher

App de automação de publicações de vídeo para **Instagram**, **TikTok** e **YouTube**.

O usuário sobe o vídeo uma vez; o app enfileira e publica (ou agenda) em todas as redes configuradas.

## Stack

| Camada    | Tecnologia                                      |
|-----------|-------------------------------------------------|
| Frontend  | React + Vite + TypeScript (mobile-first, PT-BR) |
| Backend   | Express + TypeScript                            |
| Persistência | JSON local (`backend/data`) + arquivos em `uploads` |
| Integrações | Adapters stubados (preencher chaves OAuth)    |

## Árvore de pastas

```
├── backend/
│   ├── src/
│   │   ├── adapters/          # YouTube, Instagram, TikTok (stubs)
│   │   ├── routes/            # upload, fila, histórico, credenciais
│   │   ├── services/          # fila, publisher, storage, credentials
│   │   ├── types/
│   │   ├── app.ts
│   │   └── index.ts
│   ├── data/                  # criado em runtime (gitignored)
│   └── uploads/               # criado em runtime (gitignored)
├── frontend/
│   └── src/
│       ├── api/
│       ├── components/        # UploadPanel, QueueList, HistoryList…
│       ├── pages/             # Home, Fila, Histórico, Credenciais
│       └── styles/
├── .env.example
└── package.json
```

## Componentes principais

1. **UploadPanel** — seleção de arquivo + preview do vídeo
2. **PublishForm** — legenda, redes-alvo, agendamento opcional
3. **QueueList** — fila de publicação (pendente / agendado / processando)
4. **HistoryList** — histórico com status e logs de erro
5. **CredentialsPage** — OAuth e tokens por rede (tela separada)
6. **Adapters** — `YouTubeAdapter`, `InstagramAdapter`, `TikTokAdapter`

## Como rodar localmente

```bash
cp .env.example .env
npm run install:all
npm run dev
```

- Frontend: http://localhost:5173  
- Backend:  http://localhost:3001  
- Health:  http://localhost:3001/api/health  

Preencha as chaves no `.env` e/ou na tela **Credenciais**. As integrações estão stubadas: retornam sucesso simulado até você implementar as chamadas reais das APIs.

## APIs (visão geral)

| Rede       | API                         | Observação                                      |
|------------|-----------------------------|-------------------------------------------------|
| YouTube    | Data API v3                 | Upload direto de vídeo                          |
| Instagram  | Graph API (Reels)           | Requer app Meta aprovado + conta Business/Creator |
| TikTok     | Content Posting API         | Onde restringir → orientação de publicação manual |

## Rotas do backend

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET`  | `/api/health` | Saúde do serviço |
| `POST` | `/api/upload` | Upload de vídeo |
| `GET`  | `/api/publications` | Histórico |
| `POST` | `/api/publications` | Criar publicação (agora ou agendada) |
| `GET`  | `/api/queue` | Itens da fila |
| `DELETE` | `/api/queue/:id` | Remover da fila |
| `GET`  | `/api/credentials` | Status das credenciais (sem secrets) |
| `PUT`  | `/api/credentials/:network` | Salvar client id/secret / tokens |
| `GET`  | `/api/credentials/:network/auth-url` | URL OAuth (stub) |
| `GET`  | `/api/credentials/:network/callback` | Callback OAuth (stub) |

## Próximos passos (para você)

1. Criar apps nas consoles Google / Meta / TikTok  
2. Preencher `.env` e concluir OAuth na tela Credenciais  
3. Trocar os stubs em `backend/src/adapters/*` pelas chamadas reais  
4. Em produção: persistência (Postgres), fila (Bull/Redis) e armazenamento de mídia (S3)

**Deploy não está incluído neste esqueleto.**
