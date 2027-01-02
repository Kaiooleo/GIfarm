# GIfarm

Planejador de farm de Genshin Impact: metas de personagens, talentos e armas, estoque de materiais, resina, dias e o que farmar hoje.

Cada pessoa salva os dados **no próprio navegador**. Em **Ajustes** dá para baixar um backup e carregar em outro aparelho.

O estoque e os personagens podem ser importados de um arquivo GOOD (`.json`), como o do [GI Helper](https://gi-helper.vercel.app/). Ele não lê talentos (manda 1/1/1 para todos); nesse caso, os do site ficam como estão.

## Arquivos

| Arquivo                                   | O que tem                                                                                    |
| ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| `index.html`, `style.css`                 | Página e visual                                                                              |
| `app.js`                                  | Telas e interação                                                                            |
| `logic.js`                                | Cálculos: custos, conversão 3 para 1 e a Mora dela, resina, dia do servidor, leitura do GOOD |
| `data.js`                                 | Personagens, armas, materiais, domínios e chefes (gerado)                                    |
| `stats.js`                                | Status base, curvas e valores de artefatos (gerado)                                          |
| `icons.js`, `img/`                        | Ícones dos materiais e armas, retratos e cartões de visita (gerado)                          |
| `icons/`, `manifest.webmanifest`, `sw.js` | App instalável, uso sem internet e prévia do link                                            |
| `tools/`                                  | Geradores de `data.js` e dos ícones                                                          |
| `tests/`                                  | Testes dos cálculos                                                                          |

## Como resina e tempo são estimados

**Sorteio.** Cada fonte é descrita como o jogo sorteia (`SOURCES`, no `logic.js`), e não só pela média. Um domínio de talento, por exemplo, dá 2,2 livros verdes e mais 2,2 sorteios, com 90% de azul e 10% de roxo. As taxas vêm da wiki ([Material Drop Distribution](https://genshin-impact.fandom.com/wiki/Loot_System/Material_Drop_Distribution)), são dados da comunidade e não são oficiais.

**Vezes.** Tudo é contado em unidades do nível mais baixo (3 viram 1 do seguinte). Para juntar `t`, com média `m` e variância `v` por vez, o número de vezes `n` resolve `n·m − z·√(n·v) = t`. O site mostra dois valores: o provável (`z = 0`) e o que basta com 90% de chance (`z = 1,28`). Os testes comparam a fórmula com milhares de sorteios simulados.

**Tempo.** `forecast()` simula os próximos dias: 200 de resina, dias de cada domínio, um chefe semanal por semana (três com desconto) e a ordem de prioridade.

Detalhes:

- Chefe semanal: 2,4 drops, um terço de cada tipo; o Solvente dos Sonhos (33%) troca um tipo por outro. Uma luta serve a mais de um personagem: os tipos que não são do primeiro da fila descontam dos próximos que precisam deles, e o Solvente fica com o primeiro.
- Pedras: desconta as que já devem cair nos chefes do plano.
- Mora: desconta a dos domínios de talento e arma e dos chefes normais.
- Nível de Mundo 9: chefes normais e o Lobo do Norte rendem 20% a mais, estimativa da [BWIKI](https://wiki.biligame.com/ys/%E6%8E%89%E8%90%BD%E7%B3%BB%E7%BB%9F%E5%AD%A6/%E5%B8%B8%E7%94%A8%E6%95%B0%E6%8D%AE). No chefe normal, são 3 drops certos e 1 chance em 15 do quarto.
- Não conta bônus de fabricação, eventos, missões nem lojas.

## Nível e ascensão

Como no jogo: `80/80` falta ascender, `80/90` já ascendeu (`up`; na meta, `toUp`). `80/?` (`ask`) é de quem veio do GI Helper, que não informa a ascensão: conta como não ascendido até a pessoa responder na ficha.

## Ficha do personagem

Quatro abas: Resumo (status totais, talentos, constelações, passiva da arma e efeitos do set), Farm (metas, arma com refinamento, materiais e onde farmar) e Artefatos (set de 4 peças ou 2 + 2 e as cinco peças; o set é identificado por elas, a não ser que tenha sido escolhido à mão, `pin`). Em cada meta, `goalsOf` reparte o que falta ao personagem: o que ele já tem vai para as metas na ordem da tela (nível, arma, talentos), e a resina de cada fonte é dividida pelo que cada meta ainda precisa dela. O − e o + do nível atual sobem e voltam um nível: subir desconta do estoque e guarda o recibo no plano (`paid`), e voltar devolve exatamente aquilo. O » sobe até a meta, com um recibo por nível, ou leva a meta ao máximo. Um nível sem recibo (veio de arquivo ou foi digitado) volta sem mexer no estoque. O + fica colorido quando o estoque dá para o próximo nível.

## Dicas

`tips.js` é escrito à mão, a partir dos guias citados em cada personagem (KQM, Icy Veins, Rackoon e os asiáticos GameWith, Kamigame, Game8, TapTap e Bahamut), com a versão do jogo em que o guia foi feito. Na tela, a primeira arma e o primeiro set valem 100% e os outros são comparados com eles; o guia pode usar outra base. As porcentagens valem para o time indicado. Quando o guia só dá a ordem, a lista mostra posições, sem porcentagem.

As metas de status (`goal`, em `tips.js`) vêm dos guias citados na aba. Recarga, Taxa Crítica e limites do kit (sexto campo `true`) são o mínimo e ficam em vermelho quando faltam; o resto é referência. O quinto campo `true` marca metas de outros times ou constelações, que nunca ficam em vermelho.

`talents.js` tem o nível de talento recomendado de cada personagem, da Kamigame (JP), sem contar o bônus das constelações.

### Porcentagens simuladas

`sim.js` traz o dano de cada arma e set, medido no [gcsim](https://github.com/genshinsim/gcsim). `tools/build-sim.js` roda as lutas e `tools/pack-sim.js` junta os resultados.

- **Times:** os que vêm com o gcsim, com a rotação pronta, em que o personagem usa um set recomendado em `tips.js`. Cada um é testado em até três, os de maior dano, e vale a mediana. Quem não tem time lá usa os de `tools/gcsim/times`. Um time que destoa dos outros fica de fora.
- **Medida:** o dano do próprio personagem quando ele faz ao menos 20% do dano do time; senão, o do time inteiro.
- **Condições:** nível 90, 5 estrelas em C0 e R1, 4 estrelas em C6 e R5, artefatos padrão. Para cada arma, areia, tiara e subatributos são reajustados. Todas as variações usam as mesmas sementes.
- **Conferência:** na Navia, com o mesmo time do KQM, 10 de 12 armas ficaram a menos de 2 pontos do guia.
- **Executável:** `tools/gcsim/main.go` é compilado dentro do repositório do gcsim (AGPL-3.0). A Kachina ainda não está no projeto: vem da proposta [#2697](https://github.com/genshinsim/gcsim/pull/2697). Só os números resultantes vão para o site.
- **Anastasya e Vesna (estimadas):** o gcsim ainda não tem as duas, então `tools/gcsim/personagens.patch` traz uma versão própria, com a Aurora Prateada e o Legado Histórico. Multiplicadores, recargas, passivas e constelações vêm da genshin-db; partículas e aplicação de elemento, do [KQM TCL](https://library.keqingmains.com/characters/cryo/anastasya); a duração dos ataques da lança e o selo, do [TapTap](https://www.taptap.cn/moment/882234918409603758) e do [Prydwen](https://www.prydwen.gg/genshin-impact/characters/anastasya); a Essência da Espada, do [HoYoLAB](https://www.hoyolab.com/article/46796872). As outras animações são estimativas. Com elas 25% mais curtas ou mais longas, as armas mudaram até 3 pontos entre si e o dano, até 9%. O site mostra "estimado". Quando o gcsim lançar as dele, trocar.

### Em campo ou fora de campo

`roles.js` diz como cada personagem é jogado: só em campo, só fora de campo, melhor em um dos dois ou bem nos dois. Sai das listas citadas nele, que dão nota por função (Icy Veins, Himapoke e as duas da Game8):

- **Um jeito existe** se metade das listas que têm o personagem o cita, se uma delas dá nota S ou maior, se um guia de `tips.js` o descreve, ou se uma lista e três times do gcsim o usam.
- **É melhor em um** quando a média das notas dele passa a do outro em 1 ponto, numa escala de 1 a 6. Abaixo disso, funciona bem dos dois jeitos.

Quem joga dos dois jeitos tem metas, talentos, atributos, armas e sets separados (`tipFor`, no `logic.js`) e duas contas, com times diferentes (`alt`, no `sim.js`; `chave@on` ou `chave@off`, no `calc/teams.json`). Em campo: pelo menos 40% do tempo e 20% do dano do time. Fora de campo: menos de 25% do tempo. O que nenhum guia diz de um dos jeitos é recomendação do site, marcada como "Estimado". A opção da pessoa fica em `plans[].role`.

A recomendação sai de `tools/build-rec.js`, que mede nos times simulados daquele jeito:

- **Talentos:** quanto o dano cai com cada um no nível 6 em vez do 9. Fora de campo, o dano é o do time, para contar o que ele dá aos outros. Talento de escudo ou cura (dados do jogo) fica em 1º fora de campo; em campo, entra depois dos de dano.
- **Subatributos:** quanto rendem cinco aumentos de cada um.
- **Recarga:** a menor que mantém 97% do dano, do time do meio ao mais exigente.
- **Atributos principais:** os mais usados nesses times.

Sem time simulado, ela vem do kit (`rec`, no `roles.js`).

Buffs e debuffs, de personagens, armas, sets e ressonâncias, já entram em toda simulação. Quem causa menos de 20% do dano é medido pelo dano do time; os outros, pelo próprio. Com os 88 medidos pelo próprio dano, comparar pelo do time só mudaria o melhor set da Escoffier, que por isso usa o do time.

### Calcular com os meus artefatos

O botão da aba Dicas roda o gcsim no próprio navegador, com os atributos das cinco peças, o set, a constelação e a meta de cada talento do personagem. Nada sai do aparelho.

- **Arquivos (`calc/`):** `gcsim.wasm.gz` (8 MB, baixado só no primeiro uso), `worker.js` (até quatro em paralelo), `teams.json` (os times de `sim.js`) e `calc.js` (monta as tarefas e junta os resultados).
- **O que é testado:** as 12 melhores armas do padrão, as dos guias e as que a pessoa tem, com o refinamento dela; depois os sets, com os mesmos status. São 15 lutas por time e as mesmas sementes.
- **O que não muda:** nível 90 e o resto do time.
- **Resultado:** fica em `genshin-farm:calc`, fora do backup, e só vale enquanto peças, arma, constelação e metas de talento forem as mesmas.
- **Código do executável:** gcsim no commit `f5fcd806d62a716db6ea22f5fe4c5b8bdfa7e451`, com `tools/gcsim/personagens.patch` aplicado e os `.go` de `tools/gcsim` em `cmd/kaio` (AGPL-3.0). O comando está em `web.go`.

- **Qual peça trocar primeiro:** só em quem é medido pelo próprio dano. O simulador mede quanto rende um aumento médio de cada subatributo; com isso, testa em cada posição uma peça com o mesmo atributo principal e subatributos bons, e os outros principais possíveis. O número é o melhor ganho da posição ("até").
- **Metas batidas:** soma aos artefatos o que falta para cada meta principal e refaz a conta das armas.
- **Metas editadas:** ficam em `plans[].goal` (`{ atributo: valor }`) e entram no lugar das do guia.

### Onde a resina rende mais

Na tela Farm. Para quem está em Upando, com arma, cinco peças e dano próprio, compara o dano no nível de agora com o de cada meta aberta, em até dois times, e divide pela resina que falta. As que não pedem resina vêm antes.

### Times

Ficam nas Dicas de cada personagem e em `teams` (listas de ids). O time marcado em "Usar nas metas" (`plans[].use`, a chave do quarteto) troca a Recarga e a Taxa Crítica da ficha pelas que servem nele (`goalsNow`). A Recarga mostrada é a meta do guia cuja condição combina com o time (`goalFor`, em `logic.js`, lê o texto da condição: elementos, personagens, constelação e arma). Em branco, sem verde nem vermelho, quando nenhuma condição combina.

A Taxa Crítica de cada um desconta o que o time dá (`teamBonus` e `critGoal`): a Ressonância Cryo, com os valores do gcsim, e as passivas e sets, com os textos da genshin-db. Os guias de quem é Cryo já contam com a ressonância, então ali ela não desconta de novo; o total nunca pede mais de 100%. O que dura menos de 10 s ou depende da reação aparece, mas não desconta. Nas metas "para o bônus máximo", a Vida, o ATQ e a Proficiência das ressonâncias somam. No dano simulado, ressonâncias e passivas são as do próprio gcsim.

`calc/ready.js` lista os times prontos do gcsim, um por quarteto, e `calc/all.json` tem a rotação de cada um, sempre contra um inimigo; os dois vêm de `tools/pack-sim.js`. Quem não tem arma e cinco peças entra com o build padrão do arquivo e não aparece na ordenação por dano.

### Detalhes de um item e ordem

Passar o mouse por um item (ou tocar nele) mostra o nome, onde conseguir, quanto tem e quanto falta. No Início, os cartões de quem está em Upando podem ser arrastados: com o mouse por qualquer parte, no toque pela alça. O lugar de um domínio é o nome do mapa (`place`), não o da fase (`dom`).

## Fases

Cada personagem está em uma aba: **Upando** (tem meta aberta), **Artefatos** (metas prontas, build não), **Completos**, **Algum dia** (`off`: não reserva estoque nem entra nas contas) ou **Não tenho**. A pessoa só escolhe entre Upando e Algum dia; o resto vem de `phase()`, no `logic.js`.

## Ordem e plano do dia

- Quem está em Upando tem uma ordem só, a de `plans`. O 1º é o foco: usa o estoque e a resina antes dos outros. "Tornar foco" leva ao 1º lugar.
- `weekPlan` faz o plano de hoje e dos dias seguintes, contando que o de cada dia seja feito; o Início mostra hoje e até cinco linhas.
- O dia vira às 4h do servidor (6h de Brasília na América), também com a página aberta: `newDay`, no `app.js`, confere a cada 20 segundos.
- O plano reparte 200 de resina (`DAY`, no `logic.js`): chefe semanal, domínios abertos, chefe normal, EXP e Mora. Só passa ao próximo personagem quando não há mais nada do anterior para fazer no dia.
- Quem termina as metas vai para Artefatos e o próximo vira o foco. Os artefatos (em "Farmando" e com o set escolhido) só recebem o que sobrar de todos os que estão upando, a não ser que a pessoa escolha "Focar artefatos": aí o personagem fica na frente (`artFocus`) e recebe toda a resina.
- Dados antigos tinham foco e fila à parte (`focus`); `oneOrder`, no `app.js`, converte.

## Trocar de arma

Usar uma arma guardada que está com outra personagem faz as duas trocarem (`swapArm`): cada arma vai com o nível, o refinamento e a meta. Se quem pediu não tinha arma guardada, a outra fica sem.

## Forja

Os minérios do ferreiro (`t: "ore"`) contam como EXP de arma: o que os minérios de refinamento não cobrem sai deles (`FORGE` e `forge`, no `logic.js`), do cristal ao ferro, com a Mora da receita. Aparece em "Converter". As receitas são da [wiki](https://genshin-impact.fandom.com/wiki/Forging), porque a genshin-db não as tem; o limite de 400 mil de EXP por dia é o da página do [Mystic Enhancement Ore](https://genshin-impact.fandom.com/wiki/Mystic_Enhancement_Ore) (páginas antigas dizem 300 mil). Acima dele, a meta ainda não fica "pronta para upar". O Pedaço de Cristal Mágico fica fora, porque gasta resina.

## Subir nível e minhas armas

- Subir um nível (`+` ou `»`) não mexe no estoque: fica em `plans[].owe` o nível de partida, e a ficha pergunta "Descontar do estoque?". Só o "Sim" desconta (`settle`, no `logic.js`), com um recibo por nível em `paid`, para o `−` devolver. Importar o estoque apaga a pergunta, porque o arquivo já vem sem o que foi gasto. "Upei tudo" continua descontando na hora.
- `arms` guarda as armas da conta, com nível e refinamento, e o plano aponta para a que usa em `wp.i` (`syncArms`). Arma que passou do nível 1 num plano ou veio do Enka entra sozinha; trocar de arma não a apaga. Duas de 5 estrelas iguais, no mesmo nível, contam como uma só; as de 4 estrelas, não. Quem escolhe uma arma que já é de outro fica sem meta de nível para ela, para não contar o custo duas vezes.

### Ler prints

O Leitor (Estoque) lê prints do inventário do jogo, de armas ou de materiais, sem enviar nada a ninguém: `scan/scan.js` roda em até três workers. Ele acha a grade pela faixa clara das cartas; carta com "Nv." é de arma, e sem, de material (os minérios de refinamento ficam no fim da aba de armas). Armas de 1 e 2 estrelas não estão no site e são ignoradas. As armas são comparadas com `scan/sheet.webp` (o desenho normal e o de depois da segunda ascensão) e os materiais, com `img/mats.webp`. O jogo mostra cada material num tamanho: os já medidos estão em `frames`, no `ref.json`, e os outros são procurados em todos. Os números são lidos com os algarismos de `ref.json`. O que ficou parecido com outra coisa vai para "Confira", e o que não parece com nada do site (comida, madeira) aparece no fim, sem entrar no estoque; tocar na carta deixa escolher o item. Na raridade cinza, a estrela separa os drops das especialidades e dos minérios. `joinShots` e `joinMats` tiram o que se repete de um print para o outro; `takeArms` e `takeMats` guardam. As armas do site que não apareceram em nenhum print vêm numa lista à parte, e as marcadas saem (`dropArms`); quem usava uma delas passa para a igual que estiver livre.

`sheet.webp` e `ref.json` vêm de `node tools/build-scan.js <pasta do genshin-optimizer>`; rodar de novo quando houver arma nova. Testado com 150 armas e 380 cartas de materiais em 1080p, e com os mesmos prints reduzidos até a metade (`small`, no `ref.json`, tem os algarismos dessas cartas), ampliados, mais escuros e em JPEG: nenhum erro ficou sem aviso. Sem usar `frames`, como se todo material fosse novo, também não.

## O que mudou no inventário

Cada importação de estoque guarda uma leitura em `log` (até 40): `{ at, stock, used }`, em que `used` é o que saiu pelo próprio site desde a anterior. `changes`, no `logic.js`, compara duas datas e separa o que a pessoa ganhou, o que gastou no site e o que caiu sem registro (leitura errada ou algo que ela upou sem marcar).

## Progresso

No começo de cada dia do servidor, `markDay` guarda um retrato em `hist` (31 dias): os níveis, o estoque, se mudou, e a resina do plano marcada como feita no dia. A aba Progresso compara o de hoje, 3, 7 ou 30 dias atrás com agora (`progressOf`), com as metas atuais nos dois lados, para mudar uma meta não parecer progresso. Os materiais ganhos vêm das leituras importadas (`log`).

## Dados salvos

Chave `genshin-farm:data`: `{ "v": 1, "cur": 0, "accounts": [{ "name", "plans", "teams", "have", "artFocus", "arms", "stock", "log", "hist", "day", "week", "opt" }] }`. O backup é igual, com `"app": "genshin-farm"`. Já aceita mais de uma conta; a tela usa só a atual.

A data do último backup fica em `genshin-farm:backup`; depois de 14 dias, o Início lembra de salvar outro.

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

## Status

`sheet`, no `logic.js`, refaz a tela de atributos do jogo: personagem, arma no nível atual (com o bônus fixo do refinamento), artefatos de 4 e 5 estrelas e efeitos de 2 peças (peça de 4 leva `r: 4`, tem tabelas próprias e vai até +16). O que depende de condição fica de fora, como no jogo; bônus fixos de passivas (Xingqiu, Mona, Raiden, Homa...) estão em `tools/build-stats.js`, que também confere os status base com a genshin-db. Os subatributos são guardados como aparecem na tela, e `realSub` acha o valor sem arredondamento. Um teste compara com uma ficha real. As regras da peça (atributos por posição, sem repetir, valores possíveis em cada nível) ficam em `SLOTS` e `pieceError`. `rollsOf` calcula quantos aumentos (rolls) cada subatributo levou, pela conta mais provável, e a qualidade de cada um: o RV da peça é a soma, em que 100% é um aumento máximo. `stats.js` sai de `npm run build:stats -- ../genshin-optimizer`.

## Busca pelo UID

`readEnka` lê a vitrine de personagens do jogo pelo [Enka.Network](https://github.com/EnkaNetwork/API-docs): nível, elevação, talentos, constelações, arma e artefatos, com os rolls exatos. O UID fica nos Ajustes, e o botão abre os dados em outra aba para copiar e colar, porque o Enka não deixa outros sites lerem a resposta direto. Importar soma aos personagens que já existem e não mexe nas metas. A resposta traz os status do jogo, e `panelDiff` compara com os calculados aqui. Os bônus permanentes que o Viajante ganha em missões contam como feitos. O UID fica só no navegador. `enka.js` sai de `npm run build:enka -- ../enka`.

A busca automática é opcional: `tools/enka-relay/worker.js` é um Cloudflare Worker que só aceita UID e só responde a este site. O endereço dele vai em **Ajustes** (`opt.relay`).

## Versões do jogo

A versão de cada set e arma vem da genshin-db; a data de cada versão fica em `tools/versions.json` ([GGSeason](https://ggseason.com/blog/genshin-impact-all-versions-dates/) e [Senseos](https://senseos.gg/guides/genshin-impact/genshin-version-history/), iguais entre si). A cada versão nova, acrescentar a data antes de `npm run build:data`.

## Créditos

Dados: [genshin-db](https://github.com/theBowja/genshin-db). Ícones, tabelas de EXP e parte das taxas: [paimon.moe](https://github.com/MadeBaruna/paimon-moe). Retratos e cartões: [Genshin Optimizer](https://github.com/frzyc/genshin-optimizer). As imagens e os nomes do jogo pertencem à HoYoverse; este site não é oficial. As simulações usam o [gcsim](https://gcsim.app). O ícone é um recorte da arte de desejo da Navia (paimon.moe, `characters/full/navia.png`).
