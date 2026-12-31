# Genshin Farm

Planejador de farm de Genshin Impact: metas de personagens, talentos e armas, estoque de materiais, resina, dias e o que farmar hoje.

Cada pessoa salva os dados **no próprio navegador**. Em **Ajustes** dá para baixar um backup e carregar em outro aparelho.

O estoque pode ser importado de um arquivo GOOD (`.json`), como o do [GI Helper](https://gi-helper.vercel.app/).

## Arquivos

| Arquivo                   | O que tem                                                                      |
| ------------------------- | ------------------------------------------------------------------------------ |
| `index.html`, `style.css` | Página e visual                                                                |
| `app.js`                  | Telas e interação                                                              |
| `logic.js`                | Cálculos: custos, conversão 3 para 1, resina, dia do servidor, leitura do GOOD |
| `data.js`                 | Personagens, armas, materiais, domínios e chefes (gerado)                      |
| `icons.js`, `img/`        | Ícones dos materiais, retratos e cartões de visita (gerado)                    |
| `tools/`                  | Geradores de `data.js` e dos ícones                                            |
| `tests/`                  | Testes dos cálculos                                                            |

## Como a resina é estimada

- Médias por vez no nível mais alto, das tabelas da comunidade (paimon.moe e wiki), em `DROPS` no `logic.js`.
- Linha Ley: 122.500 de EXP ou 60.000 de Mora por 20 de resina.
- Chefes semanais: 30 de resina, contando com a conversão entre os três drops do mesmo chefe.
- Pedras: desconta o que já deve cair nos chefes do plano.
- Não conta a Mora da fabricação nem o que se ganha fora da resina.

## Fases

Cada personagem está em uma aba: **Upando** (tem meta aberta), **Artefatos** (metas prontas, build não), **Completos**, **Algum dia** (`off`: não reserva estoque nem entra nas contas) ou **Não tenho**. A pessoa só escolhe entre Upando e Algum dia; o resto vem de `phase()`, no `logic.js`.

## Foco e plano do dia

- O foco e até dois da fila (`focus`) usam o estoque antes dos outros.
- O plano reparte 200 de resina (`DAY`, no `logic.js`): chefe semanal, domínios abertos, chefe normal, EXP e Mora. Só passa ao próximo personagem quando não há mais nada do anterior para fazer no dia.
- Quem está com os artefatos em "Farmando" e com o set escolhido fica com a resina que sobrar dos próprios materiais, se estiver no foco ou na fila. Os outros só recebem o que sobrar de quem está upando.

## Dados salvos

Chave `genshin-farm:data`: `{ "v": 1, "cur": 0, "accounts": [{ "name", "plans", "have", "focus", "stock", "day", "week", "opt" }] }`. O backup é igual, com `"app": "genshin-farm"`. Já aceita mais de uma conta; a tela usa só a atual.

## Atualizar para uma versão nova do jogo

```sh
npm install
npm i genshin-db@latest
npm run build:data
git clone --depth 1 https://github.com/MadeBaruna/paimon-moe ../paimon-moe
git clone --depth 1 https://github.com/frzyc/genshin-optimizer ../genshin-optimizer
npm run build:icons -- ../paimon-moe ../genshin-optimizer
npm test
```

## Créditos

Dados: [genshin-db](https://github.com/theBowja/genshin-db). Ícones, tabelas de EXP e parte das taxas: [paimon.moe](https://github.com/MadeBaruna/paimon-moe). Retratos e cartões: [Genshin Optimizer](https://github.com/frzyc/genshin-optimizer). As imagens e os nomes do jogo pertencem à HoYoverse; este site não é oficial.
