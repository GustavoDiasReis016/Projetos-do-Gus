# RandomChat

Chat aleatório anônimo (texto e vídeo) com Next.js + Socket.io + WebRTC.

## Requisitos

- Node.js 18+

## Rodar localmente

1) Instale dependências:

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

2) Crie variáveis de ambiente:

- `backend/.env` (use `backend/.env.example`)
- `frontend/.env.local` (use `frontend/.env.example`)

Se for fazer deploy do frontend, configure `NEXT_PUBLIC_SITE_URL` com a URL pública do site.

3) Dev (front + back):

```bash
npm run dev
```

- Frontend: http://localhost:3000
- Backend (Socket.io): http://localhost:3001

## Deploy

- Frontend: Vercel (usar variáveis do `frontend/.env.example`)
- Backend: VPS/Render (usar variáveis do `backend/.env.example`)
