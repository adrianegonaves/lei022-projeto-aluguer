# LEI022 — Sistema de aluguer de carros
Unidade Curricular: Laboratório de Desenvolvimento de Software

Alunos:
  - Adriane A. Gonçalves (240000004)
  - Bruno Hortelão (240001083)

Aplicação desenvolvido no ambito da unidade curricular Laboratório de Desenvolvimento de Software, para consultar a frota, criar conta, alugar um veículo e acompanhar alugueres. Um administrador gere os veículos, as fotos e consulta os eventos assíncronos gerados pelos alugueres.

O problema a resolver é a gestão simples de uma rent-a-car: saber que carros existem, quem os alugou, impedir dois alugueres ativos no mesmo veículo e distinguir o que um cliente pode fazer do que só um administrador pode fazer.

## Tipos de utilizador

| Tipo | O que pode fazer |
| --- | --- |
| Visitante | Ver a frota e o detalhe de um veículo. Consultar veículos em GraphQL. Receber, só em leitura, avisos quando o estado de um veículo muda. Não cria, edita nem aluga veículos. |
| `USER` | Tudo o que o visitante faz, mais autenticar-se, alugar um veículo disponível, ver e devolver os seus alugueres. |
| `ADMIN` | Tudo o que o `USER` faz, mais criar, editar e apagar veículos, ver todos os alugueres e listar eventos outbox. |

## Funcionalidades principais

- Registo e login com JWT.
- Listagem paginada da frota, com filtros de marca, modelo, categoria e estado.
- Aluguer e devolução, com cálculo do preço e mudança de estado do veículo.
- Gestão da frota pelo administrador, incluindo upload de foto.
- Atualização da interface em tempo real quando o estado de um veículo muda.
- Processamento assíncrono dos eventos de aluguer e devolução.
- Cliente de linha de comandos independente da interface Web.

## Arquitetura

```
frontend (React) ──REST/JSON──► backend (Express)
       │                           │
       └── WebSocket /ws           ├── GraphQL /graphql
                                   ├── Prisma ORM ──► PostgreSQL
                                   └── OutboxEvent ──► worker
client CLI ── GraphQL + REST ─────► backend
```

- **Interface:** `frontend/`, React + Vite. Fala só com a API e com o WebSocket. Não acede à base de dados.
- **Backend/API:** `backend/`, Express. REST em `/api` é a interface principal. GraphQL em `/graphql`, WebSocket em `/ws` e Swagger em `/docs`.
- **Persistência:** Prisma sobre PostgreSQL. Os dados mantêm-se depois de reiniciar a API.
- **Comunicação alternativa:** GraphQL para consulta e gestão da frota; WebSocket para avisar a interface de mudanças de estado.
- **Comunicação assíncrona:** ao criar ou devolver um aluguer, a API grava um `OutboxEvent` `PENDING` e responde logo. O worker marca o evento `PROCESSED`.
- **Cliente independente:** `client/`, processo Node separado. Lista a frota por GraphQL e aluga por REST.

## Tecnologias

| Componente | Tecnologia | Versão |
| --- | --- | --- |
| Runtime | Node.js | 20+ (testado com 24.8.0) |
| API | Express | 5.3.x |
| ORM | Prisma / Prisma Client | 6.19.x |
| Base de dados | PostgreSQL | 16 |
| Validação | Zod | 4.x |
| Auth | jsonwebtoken + bcryptjs | 9.x / 3.x |
| GraphQL | graphql + graphql-http | 17.x / 1.x |
| Tempo real | ws | 8.x |
| Interface | React / React Router / Vite | 19.x / 8.x / 8.x |
| Contentores | Docker Compose | PostgreSQL 16 Alpine |
| Testes | Postman CLI | collection em `postman/` |

## Pré-requisitos

- Node.js 20 ou superior
- Docker e Docker Compose
- Postman CLI, para correr os testes (`postman --version`)

As portas por omissão são `5432` (PostgreSQL), `3000` (API), `5173` (frontend). Têm de estar livres.

## Instalação e configuração

Na raiz do repositório:

```bash
docker compose up -d

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cp client/.env.example client/.env
```

Gera um `JWT_SECRET` com pelo menos 32 caracteres e coloca-o em `backend/.env`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Não commits ficheiros `.env`. Os exemplos não contêm segredos reais.

Instala as dependências:

```bash
cd backend && npm install && npm run prisma:generate && npm run prisma:migrate && npm run prisma:seed
cd ../frontend && npm install
cd ../client && npm install
```

O seed cria as contas e os veículos de demonstração. Podes voltar a corrê-lo; não duplica emails nem matrículas já existentes.

## Execução local

Em terminais separados, a partir da raiz:

```bash
# API
cd backend && npm start

# Worker dos eventos assíncronos
cd backend && npm run worker

# Interface
cd frontend && npm run dev
```

Endereços:

- Interface: http://localhost:5173
- API REST: http://localhost:3000/api
- Swagger: http://localhost:3000/docs
- GraphQL: http://localhost:3000/graphql
- WebSocket: ws://localhost:3000/ws

## Contas de demonstração

| Email | Password | Papel |
| --- | --- | --- |
| `admin@rentacar.pt` | `Admin123!` | `ADMIN` |
| `adriane@rentacar.pt` | `UserA123!` | `USER` |
| `bruno@rentacar.pt` | `UserB123!` | `USER` |

São credenciais de demonstração, não contas reais.

## Modelo de dados

- **User:** `id`, `email` único, `passwordHash`, `role` (`USER` \| `ADMIN`).
- **Vehicle:** `brand`, `model`, `plate` única, `year`, `category`, `dailyRate`, `status` (`AVAILABLE` \| `RENTED` \| `MAINTENANCE`), `photoUrl`.
- **Rental:** liga um `User` a um `Vehicle`, com datas, `totalPrice`, `status` (`ACTIVE` \| `COMPLETED`). Só pode existir um aluguer `ACTIVE` por veículo.
- **OutboxEvent:** `RENTAL_CREATED` ou `RENTAL_RETURNED`, `PENDING` ou `PROCESSED`.

Um veículo com histórico de alugueres não pode ser apagado.

## Autenticação, autorização e segurança

- Login e registo devolvem um JWT HS256. Os pedidos protegidos enviam `Authorization: Bearer <token>`.
- O `userId` e o papel usados na autorização vêm do token emitido pelo servidor. O cliente não envia o papel para decidir o acesso.
- `USER` só vê e devolve os seus alugueres. Gestão da frota, fotos, eventos e mutations GraphQL exigem `ADMIN`.
- Passwords são guardadas com bcrypt. As respostas nunca incluem `passwordHash`.
- O backend valida formato, obrigatoriedade, limites e regras de negócio com Zod. Campos extra no body devolvem `400`.
- Erros saem em `application/problem+json`, sem stack nem detalhes internos.
- Há rate limit em `/api`, CORS limitado à origem do frontend e upload de foto restrito a jpeg/png/webp até 2 MB.

## API REST

Contrato completo: [`docs/contrato-api.md`](docs/contrato-api.md). OpenAPI: [`backend/openapi.yaml`](backend/openapi.yaml) e http://localhost:3000/docs.

Operações públicas: `GET /api/health`, `GET /api/vehicles`, `GET /api/vehicles/:id`, `POST /api/auth/register`, `POST /api/auth/login`.

Exemplos:

```bash
curl http://localhost:3000/api/health

curl -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"adriane@rentacar.pt","password":"UserA123!"}'

curl http://localhost:3000/api/vehicles?status=AVAILABLE&page=1&limit=10

curl -X POST http://localhost:3000/api/vehicles/1/rentals \
  -H "Authorization: Bearer <token>" \
  -H 'Content-Type: application/json' \
  -d '{"startDate":"2026-12-30T10:00:00.000Z","endDate":"2027-01-02T10:00:00.000Z"}'
```

Códigos habituais: `400` validação, `401` sem token ou token inválido, `403` autenticado sem permissão, `404` recurso inexistente ou aluguer de outro `USER`, `409` conflito.

## GraphQL, WebSocket e worker

GraphQL público:

```bash
curl -X POST http://localhost:3000/graphql \
  -H 'Content-Type: application/json' \
  -d '{"query":"query { vehicles { id brand model status } }"}'
```

Mutations `createVehicle` e `updateVehicleStatus` exigem token `ADMIN`. Sem token: `UNAUTHENTICATED`. Com `USER`: `FORBIDDEN`.

O WebSocket em `/ws` envia `server:welcome`. O cliente pode mandar `{ "type": "fleet:subscribe" }` e recebe `{ "type": "fleet:updated", "vehicleId", "status", "at" }` quando a frota muda.

Com o worker a correr, um `ADMIN` consulta `GET /api/events` e vê os eventos passarem de `PENDING` a `PROCESSED`.

## Cliente independente

O CLI está em `client/` e não usa código do frontend. Instruções próprias: [`client/README.md`](client/README.md).

```bash
cd client
cp .env.example .env
npm install
npm run list
npm run login -- adriane@rentacar.pt UserA123!
npm run rent -- 1 2026-12-30 2027-01-02
```

A API tem de estar a correr. O `list` usa GraphQL. O `rent` usa REST autenticado. O CLI trata `401`, `409` e API indisponível.

## Testes

Os testes da API estão na collection Postman `postman/collections/LEI022 Aluguer`. Cobrem sucesso, erros, autenticação, autorização, GraphQL e o worker.

Com a API e o worker a correr, na raiz do repositório:

```bash
postman collection run "postman/collections/LEI022 Aluguer" \
  -e postman/environments/Local.environment.yaml
```

O environment `Local` aponta para `http://localhost:3000`. As contas usadas são as de demonstração.

Para o cliente independente:

```bash
cd client
npm run list
npm run login -- adriane@rentacar.pt UserA123!
npm run rent -- 2 2026-12-30 2027-01-02
```

Evidências da última execução:

- [`docs/evidencias-testes/postman-collection-run.txt`](docs/evidencias-testes/postman-collection-run.txt) — 37 pedidos, 54 asserts, 0 falhas
- [`docs/evidencias-testes/cli-independente.txt`](docs/evidencias-testes/cli-independente.txt) — listagem, login, aluguer, conflito, credenciais inválidas e API em baixo

## Guião curto de demonstração

1. Abrir a frota sem login e filtrar veículos disponíveis.
2. Entrar como `adriane@rentacar.pt` e alugar um veículo.
3. Confirmar que o estado passa a alugado, também noutra janela se o WebSocket estiver ligado.
4. Ver o aluguer em **Alugueres** e devolver o veículo.
5. Entrar como `admin@rentacar.pt`, criar ou editar um veículo e carregar uma foto.
6. Com o worker ligado, confirmar em `GET /api/events` que o evento ficou `PROCESSED`.
7. Correr o CLI: `list`, `login` e `rent`.

## Grupo e distribuição do trabalho

| Elemento | Trabalho principal no repositório |
| --- | --- |
| Adriane Almeida Gonçalves | Base do projeto, interface Web, integração com a API/WebSocket e cliente CLI |
| Bruno Hortelão | API REST, GraphQL, WebSocket, worker, seed e correções de backend |

O histórico Git está em `master`, com os contributos acima.

## Declaração de utilização de IA

Foram usadas ferramentas de IA no Cursor, com o modelo Grok 4.7, para:

- cruzar o enunciado com o código para avaliar se todos os requistos estavam feitos.
- escrever a collection Postman, o environment e as evidências dos testes;
- reescrever este README.

