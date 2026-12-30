# Cliente de linha de comandos

Cliente independente da API de aluguer. Não usa código do frontend e não acede à base de dados.

## Configuração

A API tem de estar a correr em `http://localhost:3000`.

```bash
cd client
cp .env.example .env
npm install
```

O `.env` define `API_URL`, `GRAPHQL_URL` e `WS_URL`. Não commits este ficheiro.

## Comandos

```bash
# Consulta da frota por GraphQL
npm run list

# Autenticação REST; o token fica em client/.session.json
npm run login -- adriane@rentacar.pt UserA123!

# Aluguer REST autenticado
npm run rent -- 1 2026-12-30 2027-01-02
```

Contas de demonstração: `adriane@rentacar.pt` / `UserA123!`, `bruno@rentacar.pt` / `UserB123!`, `admin@rentacar.pt` / `Admin123!`.

## Erros

- Credenciais erradas: `Credenciais inválidas.`
- Aluguer sem login: `Faz login antes de alugar.`
- Veículo indisponível: mensagem `409` da API
- API em baixo: `Não foi possível ligar à API.`
