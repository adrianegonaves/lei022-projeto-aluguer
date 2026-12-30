# Evidências dos testes

Execução de 30 de dezembro de 2026, com a API e o worker locais.

## Postman

Comando:

```bash
postman collection run "postman/collections/LEI022 Aluguer" \
  -e postman/environments/Local.environment.yaml
```

Resultado em [`postman-collection-run.txt`](postman-collection-run.txt):

- 37 pedidos executados
- 54 asserts
- 0 falhas

A collection cobre health, registo, login, autorização, frota, upload de foto, aluguer, devolução, GraphQL e eventos do worker.

## Cliente independente

Resultado em [`cli-independente.txt`](cli-independente.txt):

- `npm run list` — consulta GraphQL
- `npm run login` — autenticação
- `npm run rent -- 2 2026-12-30 2027-01-02` — alteração no sistema
- segundo `rent` no mesmo veículo — conflito
- login inválido — `401`
- API em baixo — mensagem de ligação
