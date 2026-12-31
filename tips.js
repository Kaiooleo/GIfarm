/*
 * Dicas por personagem, escritas à mão a partir dos guias citados em `src`.
 * Só entram números que estão no guia; onde ele só dá a ordem, a lista não tem
 * porcentagem.
 *   src:  [guia, endereço, versão do jogo ou data do guia]
 *   goal: [status, mínimo, máximo ou 0, quando vale, extra]
 *         extra = só vale naquele caso, então não conta como falta
 *   main: atributo principal de areia, cálice e tiara · subs: ordem dos subatributos
 *   wp:   [chave da arma, refinamento, % do guia, ou [de, até], nota, empate]
 *         empate = na mesma posição da anterior, em lista sem porcentagem
 *         a mesma arma pode vir em dois refinamentos
 *   wp2:  segunda lista de armas, com o seu próprio `team`
 *   set:  [ids dos sets (dois = 2 + 2), %, nota]
 *   team: o time ou a situação em que o guia comparou
 */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.TIPS = make();
})(typeof self !== "undefined" ? self : this, () => ({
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
  faruzan: {
    src: [["KQM", "https://keqingmains.com/q/faruzan-quickguide/", "4.6"]],
    goal: [
      ["enerRech_", 175, 200, "C6, com outro Anemo"],
      ["enerRech_", 160, 185, "C6, com 3 Anemo", true],
    ],
    main: ["Recarga ou ATQ", "Dano Anemo", "Crítico"],
    subs: "Recarga até a meta, Taxa Crítica, Dano Crítico e ATQ",
    team: "C6",
    wp: [
      ["favoniuswarbow", 0],
      ["elegyfortheend", 0],
      ["endoftheline", 0],
      ["fadingtwilight", 0, 0, "", true],
      ["sacrificialbow", 0],
    ],
    set: [
      [[15017], 0],
      [[15032], 0, "para o dano dela"],
      [[15007], 0],
      [[15002], 0],
    ],
  },
  layla: {
    src: [["KQM", "https://keqingmains.com/q/layla-quickguide", "4.6"]],
    goal: [
      ["enerRech_", 120, 140, "antes da C2, com outro Cryo"],
      ["enerRech_", 220, 0, "antes da C2, única Cryo", true],
    ],
    main: ["Vida ou Recarga", "Vida ou Dano Cryo", "Vida ou Crítico"],
    subs: "Recarga até a meta, Vida, Crítico",
    team: "Escudo",
    wp: [
      ["keyofkhajnisut", 0],
      ["thedockhandsassistant", 0],
      ["favoniussword", 0],
      ["freedomsworn", 0],
      ["sacrificialsword", 0],
      ["fleuvecendreferryman", 0, 0, "", true],
    ],
    set: [
      [[15017], 0],
      [[14001], 0, "para o dano dela"],
      [[15020], 0, "para o dano dela"],
      [[15007], 0],
      [[15017, 15030], 0],
    ],
  },
  sucrose: {
    src: [
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/sucrose"],
      [
        "Icy Veins",
        "https://www.icy-veins.com/genshin-impact/sucrose-guide-best-builds",
        "dez/2025",
      ],
    ],
    goal: [
      ["eleMas", 800],
      ["enerRech_", 120, 0, "em campo"],
      ["enerRech_", 160, 180, "se o time depende do Supremo", true],
    ],
    main: ["Proficiência", "Proficiência", "Proficiência"],
    subs: "Recarga até a meta, Proficiência",
    wp: [
      ["thrillingtalesofdragonslayers", 0, 0, "com atacante que usa ATQ"],
      ["athousandfloatingdreams", 0],
      ["favoniuscodex", 0, 0, "se falta Recarga"],
      ["wanderingevenstar", 0],
      ["sacrificialfragments", 0],
    ],
    set: [
      [[15002], 0],
      [[10007], 0, "se o dano não é de Redemoinho"],
      [[15025], 0, "em time Dendro"],
    ],
  },
  diona: {
    src: [
      [
        "Icy Veins",
        "https://www.icy-veins.com/genshin-impact/diona-guide-best-builds",
        "ago/2026",
      ],
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/diona"],
    ],
    goal: [
      ["enerRech_", 160, 180],
      ["hp", 25000, 30000],
    ],
    main: ["Vida", "Vida", "Vida ou Cura"],
    subs: "Recarga até a meta, Vida",
    wp: [
      ["sacrificialbow", 0],
      ["elegyfortheend", 0],
      ["favoniuswarbow", 0, 0, "pede Taxa Crítica"],
      ["silvershowerheartstrings", 0, 0, "", true],
      ["sequenceofsolitude", 0, 0, "", true],
    ],
    set: [
      [[15007], 0],
      [[15017, 15020], 0, "se outro usa Antigo Ritual Real"],
    ],
  },
  venti: {
    src: [
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/venti"],
      [
        "Icy Veins",
        "https://www.icy-veins.com/genshin-impact/venti-guide-best-builds",
        "ago/2026",
      ],
    ],
    goal: [
      ["eleMas", 700, 800],
      ["enerRech_", 160, 200, "único Anemo"],
      ["enerRech_", 120, 140, "com outro Anemo", true],
    ],
    main: ["Proficiência", "Proficiência", "Proficiência"],
    subs: "Recarga até a meta, Proficiência",
    team: "Suporte",
    wp: [
      ["thedaybreakchronicles", 0],
      ["elegyfortheend", 0],
      ["thestringless", 0],
      ["favoniuswarbow", 0, 0, "se falta Recarga"],
    ],
    set: [
      [[15002], 0],
      [[15044], 0, "como dano principal"],
      [[15027], 0, "como dano principal"],
    ],
  },
  xingqiu: {
    src: [
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/xingqiu"],
      [
        "Icy Veins",
        "https://www.icy-veins.com/genshin-impact/xingqiu-guide-best-builds",
        "jul/2026",
      ],
    ],
    goal: [
      ["enerRech_", 130, 150, "C6, com Espada do Sacrifício"],
      ["enerRech_", 180, 220, "C6, com arma sem Recarga", true],
      ["critRate_", 60, 70],
      ["critDMG_", 120, 150],
      ["atk", 1800],
    ],
    main: ["Recarga ou ATQ", "Dano Hydro", "Crítico"],
    subs: "Recarga até a meta, Crítico, ATQ",
    wp: [
      ["sacrificialsword", 0],
      ["primordialjadecutter", 0],
      ["mistsplitterreforged", 0],
      ["amenomakageuchi", 0],
      ["favoniussword", 0, 0, "se falta Recarga"],
    ],
    set: [
      [[15020], 0],
      [[15007, 15016], 0],
      [[15007], 0, "se ninguém mais usa"],
    ],
  },
  kukishinobu: {
    src: [
      [
        "Icy Veins",
        "https://www.icy-veins.com/genshin-impact/kuki-shinobu-guide-best-builds",
        "set/2025",
      ],
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/kuki-shinobu"],
    ],
    goal: [["eleMas", 850, 950, "Superflorescimento"]],
    main: ["Proficiência", "Proficiência", "Proficiência"],
    subs: "Proficiência, Vida",
    team: "Superflorescimento",
    wp: [
      ["freedomsworn", 0],
      ["xiphosmoonlight", 0],
      ["ironsting", 0],
      ["keyofkhajnisut", 0],
      ["toukaboushigure", 0],
    ],
    set: [
      [[15028], 0],
      [[15026], 0],
      [[15017], 0, "para curar"],
    ],
  },
  tighnari: {
    src: [
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/tighnari"],
      [
        "Icy Veins",
        "https://www.icy-veins.com/genshin-impact/tighnari-guide-best-builds",
        "set/2025",
      ],
    ],
    goal: [["enerRech_", 150, 0, "1 Habilidade por Supremo"]],
    main: ["Proficiência ou ATQ", "Dano Dendro", "Crítico"],
    subs: "Recarga até a meta, Crítico, Proficiência, ATQ",
    wp: [
      ["hunterspath", 0],
      ["aquasimulacra", 0],
      ["thefirstgreatmagic", 0],
      ["skywardharp", 0],
      ["scionoftheblazingsun", 0],
    ],
    set: [
      [[15003], 0, "se outro usa Memórias da Floresta"],
      [[15025], 0, "se ele é o único Dendro"],
      [[15026], 0],
    ],
  },
  furina: {
    src: [
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/furina"],
      [
        "Icy Veins",
        "https://www.icy-veins.com/genshin-impact/furina-guide-best-builds",
        "nov/2026",
      ],
    ],
    goal: [
      ["enerRech_", 160, 180],
      ["enerRech_", 140, 160, "com outro Hydro", true],
      ["hp", 35000, 40000],
      ["critRate_", 60, 80],
      ["critDMG_", 160, 200],
    ],
    main: ["Vida ou Recarga", "Vida", "Crítico"],
    subs: "Recarga até a meta, Crítico, Vida",
    wp: [
      ["splendoroftranquilwaters", 0],
      ["favoniussword", 0, 0, "se falta Recarga"],
      ["keyofkhajnisut", 0],
      ["freedomsworn", 0],
      ["serenityscall", 0],
    ],
    set: [
      [[15032], 0],
      [[15017], 0],
      [[15037], 0],
    ],
  },
  nahida: {
    src: [
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/nahida"],
      [
        "Icy Veins",
        "https://www.icy-veins.com/genshin-impact/nahida-guide-best-builds",
        "set/2025",
      ],
    ],
    goal: [
      ["eleMas", 800, 1000],
      ["enerRech_", 130, 160],
    ],
    main: [
      "Proficiência",
      "Proficiência ou Dano Dendro",
      "Proficiência ou Crítico",
    ],
    subs: "Recarga até a meta, Proficiência até 1.000, Crítico",
    wp: [
      ["athousandfloatingdreams", 0],
      ["sacrificialfragments", 0],
      ["favoniuscodex", 0, 0, "se falta Recarga"],
      ["magicguide", 0],
      ["wanderingevenstar", 0],
    ],
    set: [
      [[15025], 0],
      [[15026], 0, "se outro usa Memórias da Floresta"],
      [[15032], 0],
    ],
  },
  zhongli: {
    src: [
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/zhongli"],
      [
        "Icy Veins",
        "https://www.icy-veins.com/genshin-impact/zhongli-guide-best-builds",
        "abr/2026",
      ],
    ],
    goal: [["enerRech_", 120, 150]],
    main: ["Vida", "Vida", "Vida"],
    subs: "Vida, Recarga até a meta",
    team: "Escudo",
    wp: [
      ["blacktassel", 0],
      ["favoniuslance", 0, 0, "pede Taxa Crítica"],
      ["rightfulreward", 0],
      ["dialoguesofthedesertsages", 0],
      ["staffofhoma", 0],
    ],
    set: [
      [[15017], 0],
      [[10007], 0],
      [[15017, 15030], 0],
    ],
  },
  anastasya: {
    src: [
      ["TapTap (CN)", "https://www.taptap.cn/moment/882234918409603758", "7.3"],
      [
        "Bahamut (TW)",
        "https://forum.gamer.com.tw/C.php?bsn=36730&snA=47125",
        "7.3",
      ],
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/anastasya"],
      [
        "Icy Veins",
        "https://www.icy-veins.com/genshin-impact/anastasya-guide-best-builds",
        "nov/2026",
      ],
    ],
    goal: [
      ["enerRech_", 110, 150, "varia com a arma e os Cryo do time"],
      ["critRate_", 50, 60],
      ["critDMG_", 220],
      ["atk", 2000],
    ],
    main: ["ATQ ou Proficiência", "ATQ ou Proficiência", "Crítico"],
    subs: "Crítico, ATQ, Recarga e Proficiência",
    team: "Em campo, Supercondutor Estelar",
    wp: [
      ["silverdawn", 1, 100],
      ["jadevista", 5, 96.07, "com 2 Cryo"],
      ["thefirstgreatmagic", 1, 86.72, "com 2 Cryo"],
      ["polarstar", 1, 85.37],
      ["thunderingpulse", 1, 83.62],
      ["kingssquire", 5, 79.63],
      ["windblumeode", 5, 78.29],
      ["breezebornerefrain", 5, 73.89],
    ],
    wp2: {
      team: "Fora de campo, antes do lançamento",
      wp: [
        ["breezebornerefrain", 5, 112],
        ["elegyfortheend", 1, 106],
        ["silverdawn", 1, 103],
        ["jadevista", 5, 103],
        ["thefirstgreatmagic", 1, 102],
        ["polarstar", 1, 101],
        ["skywardharp", 1, 101],
        ["thunderingpulse", 1, 101],
        ["windblumeode", 5, 99],
        ["favoniuswarbow", 5, 95],
      ],
    },
    set: [
      [[15049], 0],
      [[15046], 0, "em Supercondutor Estelar"],
      [[15048], 0, "fora de campo, se ninguém mais usa"],
    ],
  },
  ganyu: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/239580",
        "dez/2026",
      ],
      ["KQM", "https://keqingmains.com/ganyu/", "4.0"],
    ],
    goal: [
      ["eleMas", 200, 0, "Fusão"],
      ["enerRech_", 107, 111, "Congelamento", true],
      ["critRate_", 35, 45, "Congelamento, 4 Herói Invernal", true],
      ["critDMG_", 200, 0, "Congelamento, 4 Herói Invernal", true],
      ["atk", 1800, 2000, "Congelamento", true],
    ],
    main: ["ATQ; em Fusão, Proficiência", "Dano Cryo", "Crítico"],
    subs: "Crítico, ATQ, Recarga e Proficiência",
    wp: [
      ["astralvulturescrimsonplumage", 0],
      ["thefirstgreatmagic", 0],
      ["hunterspath", 0, 0, "em Fusão"],
      ["aquasimulacra", 0],
      ["amosbow", 0],
      ["flowerwreathedfeathers", 0],
    ],
    wp2: {
      team: "Fusão, guia 4.0",
      wp: [
        ["hunterspath", 1, 120.2],
        ["aquasimulacra", 1, 118.3],
        ["polarstar", 1, 116.4],
        ["amosbow", 1, [113.6, 117.8]],
        ["hamayumi", 5, 113.1],
        ["scionoftheblazingsun", 5, 112.4],
        ["thunderingpulse", 1, 111.7],
        ["skywardharp", 1, 109.9],
        ["prototypecrescent", 5, 109.5],
      ],
    },
    set: [
      [[15003], 0, "em Fusão"],
      [[14001], 0, "em Congelamento"],
      [[15031], 0, "em Congelamento com Furina"],
      [[15020], 0],
    ],
  },
  hutao: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/246939",
        "dez/2026",
      ],
      ["KQM", "https://keqingmains.com/hu-tao/", "4.0"],
    ],
    goal: [["eleMas", 100, 150]],
    main: ["Vida ou Proficiência", "Dano Pyro", "Crítico"],
    subs: "Proficiência até a meta, Crítico, Proficiência, Vida",
    team: "Vaporização, sem bônus do time",
    wp: [
      ["staffofhoma", 1, 136],
      ["balladofthefjords", 5, 127],
      ["lithicspear", 5, 122],
      ["staffofthescarletsands", 1, 121],
      ["dragonsbane", 5, 120],
      ["deathmatch", 5, 116],
      ["whitetassel", 5, 101],
    ],
    set: [
      [[15006], 0],
      [[15031], 0, "só com Furina"],
      [[15019], 0],
      [[15026], 0],
    ],
  },
  xiangling: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/230373",
        "dez/2026",
      ],
      ["KQM", "https://keqingmains.com/xiangling/", "3.4"],
    ],
    goal: [
      ["enerRech_", 200, 0, "em qualquer time"],
      ["enerRech_", 160, 0, "com Raiden", true],
    ],
    main: [
      "Recarga; com arma de Recarga, ATQ ou Proficiência",
      "Dano Pyro",
      "Crítico",
    ],
    subs: "Recarga até a meta, Crítico, Proficiência",
    team: "Vaporização com Sombra Verde",
    wp: [
      ["staffofthescarletsands", 1, 106.9],
      ["wavebreakersfin", 5, 103.9],
      ["staffofhoma", 1, 103.1],
      ["engulfinglightning", 1, 100.7],
      ["thecatch", 5, 100],
      ["deathmatch", 5, 100],
    ],
    set: [
      [[15020], 100],
      [[15006], 93.6],
      [[15026], 91.4],
    ],
  },
  beidou: {
    src: [
      [
        "Kamigame (JP)",
        "https://kamigame.jp/genshin/page/116693699781459975.html",
        "dez/2026",
      ],
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/387483",
        "dez/2026",
      ],
      ["KQM", "https://keqingmains.com/beidou/", "3.1"],
    ],
    goal: [
      ["enerRech_", 180],
      ["enerRech_", 120, 140, "com Fischl C6", true],
    ],
    main: ["ATQ ou Recarga", "Dano Electro", "Crítico"],
    subs: "Recarga até a meta, Crítico, ATQ, Proficiência",
    wp: [
      ["beaconofthereedsea", 0],
      ["wolfsgravestone", 0],
      ["serpentspine", 0],
      ["lithicblade", 0],
      ["skywardpride", 0],
    ],
    wp2: {
      team: "Sem bônus do time, guia 3.1",
      wp: [
        ["akuoumaru", 5, 126.17],
        ["serpentspine", 5, 126.15],
        ["wolfsgravestone", 1, 123.85],
        ["theunforged", 1, 116.44],
        ["redhornstonethresher", 1, 116.01],
        ["prototypearchaic", 5, 100],
      ],
    },
    set: [
      [[15020], 0],
      [[15005], 0],
      [[15005, 15001], 0],
      [[15007], 0, "em Supercondutor Estelar"],
    ],
  },
  rosaria: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/246443",
        "dez/2026",
      ],
      ["KQM", "https://keqingmains.com/rosaria/", "3.4"],
    ],
    goal: [
      ["enerRech_", 120],
      ["critRate_", 85, 0, "ela divide a Taxa Crítica com o time"],
    ],
    main: ["ATQ ou Proficiência", "Dano Cryo", "Crítico"],
    subs: "Crítico, ATQ, Proficiência e Recarga",
    wp: [
      ["staffofhoma", 0],
      ["primordialjadewingedspear", 0],
      ["staffofthescarletsands", 0, 0, "em Fusão"],
      ["engulfinglightning", 0],
      ["skywardspine", 0],
      ["favoniuslance", 0],
      ["deathmatch", 0],
      ["balladofthefjords", 0, 0, "em Fusão"],
      ["wavebreakersfin", 0],
      ["thecatch", 0],
    ],
    wp2: {
      team: "Fusão, guia 3.4",
      wp: [
        ["staffofthescarletsands", 1, 121.73],
        ["staffofhoma", 1, 109.24],
        ["wavebreakersfin", 5, 108.94],
        ["deathmatch", 1, [104.66, 109.3]],
        ["dragonsbane", 5, 103.64],
        ["primordialjadewingedspear", 1, 102.43],
        ["wavebreakersfin", 1, 97.67],
        ["favoniuslance", 5, 83.72],
      ],
    },
    set: [
      [[15020], 0],
      [[15007], 0, "se ninguém mais usa"],
      [[15036], 0, "em Queimadura com Fusão"],
      [[15026], 0, "em Fusão"],
      [[14001], 0, "em Congelamento"],
    ],
  },
  fischl: {
    src: [
      ["Game8 (JP)", "https://game8.jp/genshin/352612", "dez/2026"],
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
    wp: [
      ["thedaybreakchronicles", 0],
      ["elegyfortheend", 0, 0, "como suporte"],
      ["songofstillness", 0],
    ],
    wp2: {
      team: "C6, com Intensificação, guia 4.7",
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
    },
    set: [
      [[15032], 0],
      [[15017], 0, "como suporte"],
      [[15026], 0, "em time de reação"],
    ],
  },
  thoma: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/287123",
        "nov/2026",
      ],
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/thoma"],
    ],
    goal: [["enerRech_", 200]],
    main: [
      "Recarga ou Vida; em Germinação, Recarga ou Proficiência",
      "Vida; em Germinação, Proficiência",
      "Vida; em Germinação, Proficiência",
    ],
    subs: "Recarga, Vida; em Germinação, Proficiência",
    wp: [
      ["engulfinglightning", 0],
      ["favoniuslance", 0],
      ["dragonsbane", 0, 0, "em Germinação"],
      ["skywardspine", 0],
      ["kitaincrossspear", 0, 0, "em Germinação"],
      ["staffofhoma", 0],
      ["thecatch", 0],
    ],
    set: [
      [[15017, 15020], 0, "para o escudo"],
      [[15028], 0, "em Germinação"],
      [[15007], 0, "se ninguém mais usa"],
      [[15025], 0, "em Queimadura"],
    ],
  },
  jean: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/230390",
        "dez/2026",
      ],
      ["Rackoon", "https://rackoon.com.br/genshin/personagem/jean"],
    ],
    goal: [
      ["enerRech_", 249, 0, "única Anemo", true],
      ["enerRech_", 153, 197, "com outros Anemo"],
    ],
    main: [
      "ATQ, Recarga ou Proficiência",
      "Dano Anemo ou Proficiência",
      "Crítico ou Proficiência",
    ],
    subs: "Crítico, ATQ, Recarga",
    wp: [
      ["freedomsworn", 0, 0, "como suporte"],
      ["primordialjadecutter", 0, 0, "para o dano dela"],
      ["mistsplitterreforged", 0],
      ["xiphosmoonlight", 0],
      ["favoniussword", 0, 0, "se falta Recarga"],
      ["amenomakageuchi", 0],
    ],
    set: [
      [[15002], 0],
      [[15002, 15001], 0, "para dano e cura"],
      [[15007], 0, "se outro usa Sombra Verde"],
    ],
  },
  nilou: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/353789",
        "dez/2026",
      ],
    ],
    goal: [["hp", 74500]],
    main: ["Vida", "Vida", "Vida"],
    subs: "Vida, Proficiência",
    team: "Florescimento",
    wp: [
      ["keyofkhajnisut", 0],
      ["thedockhandsassistant", 0, 0, "pede curador"],
      ["serenityscall", 0],
      ["primordialjadecutter", 0, 0, "para o dano dela"],
      ["sacrificialsword", 0],
    ],
    set: [
      [[15017, 15030], 0],
      [[15017, 15003], 0, "se já chega à meta de Vida"],
      [[15017, 15016], 0, "para o dano dela"],
    ],
  },
  yelan: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/326055",
        "dez/2026",
      ],
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/345732",
        "mai/2026",
      ],
    ],
    goal: [["enerRech_", 200]],
    main: ["Recarga; acima de 200%, Vida", "Dano Hydro", "Crítico"],
    subs: "Crítico, Recarga, Vida",
    wp: [
      ["aquasimulacra", 0, 0, "para o dano dela"],
      ["elegyfortheend", 0, 0, "para o dano do time"],
      ["favoniuswarbow", 0, 0, "se falta Recarga"],
      ["sacrificialbow", 0],
      ["thestringless", 0],
    ],
    set: [
      [[15020], 0],
      [[15029, 15030], 0, "se a Recarga já dá"],
    ],
  },
  columbina: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/510862",
        "dez/2026",
      ],
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/539991",
        "dez/2026",
      ],
    ],
    goal: [
      ["hp", 35000],
      ["enerRech_", 160, 0, "com Cortinas Noturnas ou Protótipo Âmbar"],
      ["enerRech_", 200, 0, "com outra arma", true],
    ],
    main: ["Vida ou Recarga", "Vida", "Crítico"],
    subs: "Crítico, Recarga, Vida, Proficiência",
    wp: [
      ["nocturnescurtaincall", 0],
      ["sacrificialjade", 0],
      ["starsealededict", 0],
      ["prototypeamber", 0],
      ["surfsup", 0],
      ["tomeoftheeternalflow", 0],
      ["waveridingwhirl", 0],
      ["favoniuscodex", 0],
    ],
    set: [
      [[15043], 0],
      [[15042], 0, "com Ineffa"],
      [[15041], 0, "em campo, com Ataque Carregado"],
    ],
  },
  mavuika: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/456743",
        "nov/2026",
      ],
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/480804",
        "dez/2026",
      ],
    ],
    goal: [
      ["critRate_", 60, 0, "com os +40% do Códice de Obsidiana, chega a 100%"],
    ],
    main: ["ATQ ou Proficiência", "Dano Pyro", "Crítico"],
    subs: "Crítico, ATQ; Recarga não serve para ela",
    wp: [
      ["athousandblazingsuns", 0],
      ["gestofthemightywolf", 0],
      ["beaconofthereedsea", 0],
      ["redhornstonethresher", 0],
      ["verdict", 0],
      ["serpentspine", 0, 0, "pede escudo"],
      ["wolfsgravestone", 0],
      ["fangofthemountainking", 0, 0, "em Queimadura ou Germinação"],
      ["mailedflower", 0],
      ["tidalshadow", 0],
      ["earthshaker", 0],
    ],
    set: [
      [[15038], 0, "como dano principal"],
      [[15037], 0, "como suporte"],
      [[15006], 0, "até fechar o Códice"],
    ],
  },
  lauma: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/508396",
        "nov/2026",
      ],
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/517868",
        "nov/2026",
      ],
    ],
    goal: [["enerRech_", 160]],
    main: ["Proficiência ou Recarga", "Proficiência", "Proficiência"],
    subs: "Recarga até a meta, Proficiência",
    wp: [
      ["nightweaverslookingglass", 0],
      ["athousandfloatingdreams", 0],
      ["starcallerswatch", 0],
      ["sunnymorningsleepin", 0],
      ["etherlightspindlelute", 0],
      ["sacrificialfragments", 0],
    ],
    set: [
      [[15042], 0],
      [[15025], 0, "se ninguém mais usa"],
      [[15026], 0],
      [[15041], 0, "C6, para o dano dela"],
    ],
  },
  skirk: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/424273",
        "dez/2026",
      ],
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/502642",
        "dez/2026",
      ],
    ],
    goal: [],
    main: ["ATQ", "Dano Cryo ou ATQ", "Crítico"],
    subs: "Crítico, ATQ",
    wp: [
      ["azurelight", 0],
      ["harangeppakufutsu", 0],
      ["primordialjadecutter", 0],
      ["beyondthechrysalis", 0],
      ["mistsplitterreforged", 0],
      ["urakumisugiri", 0],
      ["absolution", 0],
      ["hereticsmoltenblade", 0],
      ["theblacksword", 0],
      ["calamityofeshu", 0],
      ["finaleofthedeep", 0, 0, "pede curador"],
    ],
    set: [
      [[15040], 0],
      [[15031], 0, "só com Furina"],
      [[14001], 0, "em Congelamento"],
      [[15001], 0],
    ],
  },
  vodyanitsa: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/578003",
        "dez/2026",
      ],
    ],
    goal: [["hp", 60000, 65000]],
    main: ["Vida", "Vida", "Vida"],
    subs: "Vida",
    wp: [
      ["hymnofthemaelstrom", 0],
      ["thrillingtalesofdragonslayers", 0, 0, "com atacante que usa ATQ"],
      ["sacrificialjade", 0],
      ["everlastingmoonglow", 0],
      ["jadefallssplendor", 0],
      ["prototypeamber", 0],
    ],
    set: [
      [[15017], 0],
      [[15037], 0, "se outro usa Millelith Firmes"],
      [[15017, 15030], 0],
    ],
  },
  xilonen: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/456750",
        "nov/2026",
      ],
    ],
    goal: [
      ["def", 3200, 0, "para o bônus máximo da Canção da Patrulha do Pico"],
    ],
    main: ["DEF ou Recarga", "DEF", "Cura ou Taxa Crítica"],
    subs: "Recarga, DEF, Crítico",
    team: "Suporte",
    wp: [
      ["peakpatrolsong", 0],
      ["favoniussword", 0, 0, "se não tem a Canção"],
      ["fluteofezpitzal", 0],
      ["freedomsworn", 0],
      ["urakumisugiri", 0, 0, "como dano principal"],
      ["fleuvecendreferryman", 0],
    ],
    set: [
      [[15037], 0],
      [[15014], 0, "se outro usa o Pergaminho"],
      [[15038], 0, "como dano principal"],
    ],
  },
  wanderer: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/370493",
        "dez/2026",
      ],
    ],
    goal: [],
    main: ["ATQ", "Dano Anemo", "Crítico"],
    subs: "Crítico, ATQ, Recarga",
    wp: [
      ["tulaytullahsremembrance", 0],
      ["vividnotions", 0],
      ["lostprayertothesacredwinds", 0],
      ["clashofkings", 0],
      ["thewidsith", 0],
      ["cashflowsupervision", 0, 0, "com Furina"],
      ["skywardatlas", 0],
    ],
    set: [
      [[15027], 0],
      [[15019], 0],
      [[15024], 0],
      [[15002], 0, "em Eletricamente Carregado"],
    ],
  },
  escoffier: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/491968",
        "dez/2026",
      ],
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/496442",
        "nov/2026",
      ],
    ],
    goal: [],
    main: ["ATQ", "Dano Cryo", "Crítico"],
    subs: "Crítico, ATQ, Recarga",
    wp: [
      ["symphonistofscents", 0],
      ["favoniuslance", 0, 0, "se falta Recarga"],
      ["deathmatch", 0, 0, "para o dano dela"],
    ],
    set: [
      [[15032], 0],
      [[15007], 0, "se ninguém mais usa"],
      [[15017], 0, "como suporte"],
    ],
  },
  kamisatoayaka: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/239751",
        "dez/2026",
      ],
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/316329",
        "nov/2026",
      ],
    ],
    goal: [],
    main: ["ATQ", "Dano Cryo", "Dano Crítico ou Taxa Crítica"],
    subs: "Crítico, ATQ, Recarga",
    wp: [
      ["mistsplitterreforged", 0],
      ["beyondthechrysalis", 0],
      ["absolution", 0],
      ["azurelight", 0],
      ["urakumisugiri", 0],
      ["lightoffoliarincision", 0],
      ["harangeppakufutsu", 0],
      ["primordialjadecutter", 0],
      ["hereticsmoltenblade", 0],
      ["finaleofthedeep", 0, 0, "pede curador"],
      ["wolffang", 0],
      ["amenomakageuchi", 0],
      ["skywardblade", 0],
    ],
    set: [
      [[14001], 0, "em Congelamento"],
      [[15031], 0, "só com Furina"],
      [[14001, 15001], 0],
      [[15020], 0, "fora de campo"],
    ],
  },
  clorinde: {
    src: [
      [
        "GameWith (JP)",
        "https://gamewith.jp/genshin/article/show/407249",
        "dez/2026",
      ],
    ],
    goal: [["atk", 3000, 0, "em combate, para o bônus máximo", true]],
    main: ["ATQ", "Dano Electro", "Crítico"],
    subs: "Crítico, ATQ, Recarga",
    wp: [
      ["absolution", 0],
      ["beyondthechrysalis", 0],
      ["harangeppakufutsu", 0],
      ["urakumisugiri", 0, 0, "com um Geo no time"],
      ["lightoffoliarincision", 0, 0, "com Nahida"],
      ["mistsplitterreforged", 0],
      ["calamityofeshu", 0],
      ["theblacksword", 0],
    ],
    set: [
      [[15035], 0],
      [[15024], 0],
      [[15005], 0, "em Intensificação"],
      [[15001], 0],
    ],
  },
}));
