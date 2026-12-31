/*
 * Dicas por personagem, escritas à mão a partir dos guias citados em `src`.
 * Só entram números que estão no guia; onde ele só dá a ordem, a lista não tem
 * porcentagem.
 *   src:  [guia, endereço, versão do jogo]
 *   goal: [status, mínimo, máximo ou 0, quando vale, extra]
 *         extra = só vale naquele caso, então não conta como falta
 *   main: atributo principal de areia, cálice e tiara · subs: ordem dos subatributos
 *   wp:   [chave da arma, refinamento, % do guia, ou [de, até], nota, empate]
 *         empate = na mesma posição da anterior, em lista sem porcentagem
 *   set:  [ids dos sets (dois = 2 + 2), %, nota]
 *   team: o time ou a situação em que o guia comparou
 */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.TIPS = make();
})(typeof self !== "undefined" ? self : this, () => ({
  fischl: {
    src: [
      ["KQM", "https://keqingmains.com/fischl/", "4.7"],
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/fischl"],
    ],
    goal: [
      ["enerRech_", 110, 125, "C6, única Electro do time"],
      ["enerRech_", 100, 0, "C6, com outro Electro", true],
      ["critRate_", 60],
      ["critDMG_", 120],
      ["atk", 2000],
    ],
    main: ["ATQ ou Proficiência", "Dano Electro", "Crítico"],
    subs: "Recarga até a meta, Crítico, ATQ e Proficiência",
    team: "C6, time com Intensificação",
    wp: [
      ["hunterspath", 1, 115],
      ["aquasimulacra", 1, 115],
      ["polarstar", 1, 114],
      ["thefirstgreatmagic", 1, 113],
      ["thunderingpulse", 1, 111],
      ["skywardharp", 1, 110],
      ["thestringless", 5, 109],
      ["alleyhunter", 1, 103],
      ["fadingtwilight", 5, 100],
    ],
    set: [
      [[15032], 100],
      [[15032, 15005], 90],
      [[15026], 90],
      [[15005], 90],
    ],
  },
  kaedeharakazuha: {
    src: [
      ["KQM", "https://keqingmains.com/q/kazuha-quickguide/", "7.1"],
      ["GameWith", "https://gamewith.net/genshin-impact/article/show/24514"],
    ],
    goal: [
      ["enerRech_", 160, 200, "2 Habilidades por rotação"],
      ["enerRech_", 125, 150, "com Espada de Favonius", true],
      ["eleMas", 1000],
    ],
    main: ["Proficiência ou Recarga", "Proficiência", "Proficiência"],
    subs: "Recarga até a meta, Proficiência",
    wp: [
      ["freedomsworn", 1, 0, "se o time aproveita o bônus dela"],
      ["xiphosmoonlight", 0],
      ["favoniussword", 0, 0, "se falta Recarga"],
      ["ironsting", 0],
      ["toukaboushigure", 0, 0, "", true],
      ["emberwell", 0, 0, "", true],
      ["fleuvecendreferryman", 0],
    ],
    set: [[[15002], 0]],
  },
  keqing: {
    src: [["KQM", "https://keqingmains.com/keqing/", "Luna VII"]],
    goal: [
      ["enerRech_", 140, 150, "só se for a única Electro, ou com a Sara", true],
    ],
    main: ["ATQ ou Proficiência", "Dano Electro", "Crítico"],
    subs: "Crítico, ATQ e Proficiência",
    team: "Time com Intensificação",
    wp: [
      ["mistsplitterreforged", 1, 120],
      ["primordialjadecutter", 1, 118],
      ["urakumisugiri", 1, [115, 121]],
      ["harangeppakufutsu", 1, 115],
      ["athameartis", 1, [112, 117]],
      ["lightoffoliarincision", 1, 111],
      ["wolffang", 5, 110],
      ["lionsroar", 5, 109],
      ["theblacksword", 5, 104],
    ],
    set: [
      [[15005], 104],
      [[14002], 103],
      [[15026], 101],
      [
        [15005, 15001],
        [97, 100],
      ],
    ],
  },
  navia: {
    src: [
      ["KQM", "https://keqingmains.com/navia/", "7.2"],
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/navia"],
    ],
    goal: [
      ["enerRech_", 110, 125, "C0, com Zhongli"],
      ["enerRech_", 130, 150, "C0, com Albedo", true],
      ["critRate_", 70, 80],
      ["critDMG_", 160],
      ["atk", 2000],
    ],
    main: ["ATQ", "Dano Geo", "Crítico"],
    subs: "Recarga até a meta, Crítico, ATQ",
    team: "Com Xilonen, Furina e Bennett",
    wp: [
      ["gestofthemightywolf", 1, 136, "com o efeito Ritual Secreto"],
      ["verdict", 1, 125],
      ["athousandblazingsuns", 1, 124],
      ["serpentspine", 5, 120],
      ["beaconofthereedsea", 1, 119],
      ["redhornstonethresher", 1, 116],
      ["fangofthemountainking", 1, 111],
      ["talkingstick", 5, 110],
      ["wolfsgravestone", 1, 108],
    ],
    set: [
      [[15034], 100],
      [[15031], [98, 104], "com Furina"],
      [[15041], [97, 98]],
      [[15032], [89, 92]],
    ],
  },
}));
