# Esboço dos componentes principais

## Frontend

```
Layout
├── brand PulsePost
├── <Outlet />  → páginas
└── Nav (Publicar | Fila | Histórico | Contas)

HomePage
├── UploadPanel          → dropzone + upload multipart
│   └── VideoPreview     → <video> local / URL
└── PublishForm          → título, legenda, redes, agendar

QueuePage
└── QueueList            → pendente / agendado / processando

HistoryPage
└── HistoryList
    └── StatusBadge      → enviado | agendado | falhou | manual
        + error-log / instruções manuais (TikTok)

CredentialsPage
└── formulário por rede (client id/secret, tokens, extras JSON)
    + botão Abrir OAuth (URL stub do backend)
```

## Backend

```
POST /api/upload
  → multer → JsonStore.videos

POST /api/publications
  → QueueService.enqueue
       ├─ scheduled? → status=scheduled (tick a cada 30s)
       └─ agora     → PublisherService.processPublication
            → Adapter YouTube | Instagram | TikTok (stubs)

GET  /api/queue | DELETE /api/queue/:id
GET  /api/publications
GET/PUT /api/credentials/:network
GET  /api/credentials/:network/auth-url
GET  /api/credentials/:network/callback   (stub OAuth)
```

## Fluxo feliz (stub)

1. Usuário sobe vídeo no painel  
2. Escolhe redes + legenda (+ horário opcional)  
3. Backend grava publicação e chama adapters  
4. Histórico mostra status e logs por rede  
5. TikTok sem API liberada → `manual_required` + passos  
