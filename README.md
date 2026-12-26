# lei022-projeto-aluguer

Base inicial do sistema de aluguer de carros. O código da API, da interface e do cliente será acrescentado depois, pasta a pasta.

## Portas

- API REST: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/docs`
- GraphQL: `http://localhost:3000/graphql`
- WebSocket: `ws://localhost:3000/ws`
- Frontend: `http://localhost:5173`
- PostgreSQL: `localhost:5432`

## O que já está nesta base

- `docs/contrato-api.md` — contrato da API
- `backend/openapi.yaml` — OpenAPI
- `backend/prisma/schema.prisma` — modelo alinhado ao domínio
- `frontend/src/types/contract.ts` — tipos TypeScript do contrato
- `docker-compose.yml` — PostgreSQL
- `.env.example` em `backend/`, `frontend/` e `client/`

## Arranque da base de dados

```bash
docker compose up -d
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cp client/.env.example client/.env
```

Gera um `JWT_SECRET` com pelo menos 32 caracteres e coloca-o em `backend/.env`.
