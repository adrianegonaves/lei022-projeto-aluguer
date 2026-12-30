# Contrato da API — aluguer de carros

Contrato congelado no kickoff. O frontend, o CLI e o backend devem cumprir estes formatos.

## Portas

- API REST: `http://localhost:3000/api`
- GraphQL: `http://localhost:3000/graphql`
- WebSocket: `ws://localhost:3000/ws`
- Swagger: `http://localhost:3000/docs`
- Frontend: `http://localhost:5173`
- PostgreSQL: `localhost:5432`

## Convenções

- Auth: `Authorization: Bearer <token>`
- JWT HS256 com `sub` (id) e `role`. O cliente nunca envia `userId` nem `role` para decidir acesso.
- Datas em ISO-8601 (`2026-12-27T10:00:00.000Z`)
- Paginação: `{ data: T[], meta: { total, page, limit, totalPages } }`
- `page` default 1; `limit` default 10, máximo 50
- Erros: `Content-Type: application/problem+json`

```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "Este veículo já tem um aluguer ativo."
}
```

Códigos: `400` validação, `401` sem token/token inválido, `403` autenticado sem permissão, `404` recurso inexistente, `409` conflito, `429` rate limit.

Campos extra no body → `400`. As respostas nunca incluem `passwordHash`. O token só aparece no login/registo.

No frontend, `VITE_API_URL=http://localhost:3000` e os pedidos usam caminhos `/api/...`.

## Modelos JSON

### User

```json
{ "id": 1, "email": "adriane@rentacar.pt", "role": "USER", "createdAt": "2026-12-26T10:00:00.000Z" }
```

### Vehicle

```json
{
  "id": 1,
  "brand": "Toyota",
  "model": "Yaris",
  "plate": "AA-00-BB",
  "year": 2022,
  "category": "ECONOMY",
  "dailyRate": 35.5,
  "status": "AVAILABLE",
  "photoUrl": null,
  "createdAt": "2026-12-26T10:00:00.000Z"
}
```

- `category`: `ECONOMY` | `COMPACT` | `SUV` | `VAN`
- `status`: `AVAILABLE` | `RENTED` | `MAINTENANCE`
- `plate` única e não vazia
- `dailyRate` > 0
- `year` entre 1990 e o ano atual + 1

### Rental

```json
{
  "id": 10,
  "vehicleId": 1,
  "userId": 2,
  "startDate": "2026-12-27T10:00:00.000Z",
  "endDate": "2026-12-30T10:00:00.000Z",
  "returnedAt": null,
  "totalPrice": 106.5,
  "status": "ACTIVE",
  "createdAt": "2026-12-26T18:00:00.000Z"
}
```

- `status`: `ACTIVE` | `COMPLETED`
- `totalPrice` = número de dias × `dailyRate` (mínimo 1 dia)
- `userId` vem sempre do token

### OutboxEvent

```json
{
  "id": 3,
  "type": "RENTAL_CREATED",
  "rentalId": 10,
  "status": "PENDING",
  "createdAt": "2026-12-26T18:00:00.000Z",
  "processedAt": null
}
```

- `type`: `RENTAL_CREATED` | `RENTAL_RETURNED`
- `status`: `PENDING` | `PROCESSED`

## REST

### Auth

- `POST /api/auth/register` `{ "email", "password" }` → `201 { token, user }`
- `POST /api/auth/login` `{ "email", "password" }` → `200 { token, user }`
- `GET /api/auth/me` autenticado → `200 user`
- `POST /api/auth/logout` autenticado → `200 { "message": "Sessão terminada." }`
- Password: 8–72 caracteres
- Email duplicado → `409`
- Login falhado → `401` `Credenciais inválidas.`
- O registo grava sempre `role: USER`

### Vehicles

- `GET /api/vehicles?brand&model&category&status&page&limit` público → `200` paginado
- `GET /api/vehicles/:id` público → `200 Vehicle`. Se autenticado, pode incluir `rentals`: USER só os seus, ADMIN todos
- `POST /api/vehicles` ADMIN → `201 Vehicle`
- `PUT /api/vehicles/:id` ADMIN → `200 Vehicle`
- `DELETE /api/vehicles/:id` ADMIN → `204`. Com histórico → `409`
- `POST /api/vehicles/:id/photo` ADMIN, multipart campo `photo` (jpeg/png/webp, máx. 2MB) → `200 Vehicle`
- USER a gerir frota → `403`

Body de criação/edição: `brand`, `model`, `plate`, `year`, `category`, `dailyRate`, `status?` (default `AVAILABLE`)

### Rentals

- `POST /api/vehicles/:id/rentals` autenticado `{ "startDate", "endDate" }` → `201 Rental`
  - veículo inexistente → `404`
  - veículo não `AVAILABLE` ou aluguer ativo → `409`
  - `endDate` <= `startDate` → `400`
  - efeito: veículo `RENTED`; `OutboxEvent` `RENTAL_CREATED` `PENDING`; WS `fleet:updated`
- `GET /api/rentals?status&page&limit` autenticado → USER só os seus; ADMIN todos
- `GET /api/rentals/:id` autenticado → aluguer de outro USER → `404`
- `POST /api/rentals/:id/return` dono ou ADMIN → `200 Rental` `COMPLETED`
  - já devolvido → `409`
  - efeito: veículo `AVAILABLE` se não estiver `MAINTENANCE`; evento `RENTAL_RETURNED`; WS `fleet:updated`

### Events e health

- `GET /api/health` público → `{ "status": "ok" }`
- `GET /api/events?status&page&limit` ADMIN → paginado de `OutboxEvent`
- USER em `/api/events` → `403`

## GraphQL

Queries públicas:

```graphql
query {
  vehicles(status: AVAILABLE, category: SUV) {
    id brand model plate dailyRate status
  }
  vehicle(id: 1) { id brand model status dailyRate }
}
```

Mutations ADMIN (Bearer obrigatório):

```graphql
mutation {
  createVehicle(brand: "Toyota", model: "Yaris", plate: "AA-00-BB", year: 2022, category: ECONOMY, dailyRate: 35.5) {
    id plate status
  }
  updateVehicleStatus(id: 1, status: MAINTENANCE) { id status }
}
```

Sem token numa mutation → `UNAUTHENTICATED`. USER → `FORBIDDEN`.

## WebSocket

Cliente:

```json
{ "type": "fleet:subscribe" }
```

Servidor ao ligar:

```json
{ "type": "server:welcome", "msg": "Ligado ao canal da frota." }
```

Atualização:

```json
{ "type": "fleet:updated", "vehicleId": 1, "status": "RENTED", "at": "2026-12-26T18:00:00.000Z" }
```

Subscribe é público e só de leitura.

## Comunicação assíncrona

1. A API grava o aluguer e um `OutboxEvent` `PENDING` e responde logo.
2. `npm run worker` marca o evento `PROCESSED`.
3. ADMIN consulta `GET /api/events`.

## Contas de demonstração

- `admin@rentacar.pt` / `Admin123!` / `ADMIN`
- `adriane@rentacar.pt` / `UserA123!` / `USER`
- `bruno@rentacar.pt` / `UserB123!` / `USER`

## Cliente independente

1. Consulta: GraphQL `vehicles` ou `GET /api/vehicles`
2. Ação: login + `POST /api/vehicles/:id/rentals`
3. Tratar `401`, `409` e API em baixo
