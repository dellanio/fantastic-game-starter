# Modelos do jogo

Use uma tabela contínua com o caminho de cada `.glb` relativo a `public/models`, com barras normais, origem verificável, autor, licença e custo (`0` ou o preço). Preencha OK com `sim` somente após aprovação do gasto. Marque Primeira cena com `sim` ou `depois`.

- M0 — `npm run assets -- --plan` confere o planejamento de todos os modelos, incluindo ao menos um na primeira cena. Um plano válido permite continuar o planejamento. Qualquer gasto depende de aprovação.
- M1 — `npm run assets -- --first-scene` exige os modelos marcados com `sim`.
- M3 — `npm run assets` exige todos os modelos.

Nos dois últimos modos, registre cada modelo em uso e todo áudio presente em `public/audio` na tabela de `CREDITS.md`. Mantenha os originais e os candidatos a sons fora de `public/`.

| Arquivo | Uso | Origem | Autor | Licença | Custo | OK | Primeira cena |
| --- | --- | --- | --- | --- | --- | --- | --- |

Status: draft
