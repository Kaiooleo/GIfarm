/*
 * Em campo ou fora de campo, escrito à mão.
 *   of: on / off = só joga assim · on> / off> = joga dos dois jeitos, melhor em
 *       um · "=" = bem nos dois. Sai da média das listas de `src`, que dão nota
 *       por função; um jeito existe se metade delas o cita, ou se um guia de
 *       tips.js ou os times do gcsim o usam.
 *   by: só para quem joga dos dois jeitos
 *       home: a qual jeito o texto de tips.js se refere (sem ele, aos dois)
 *       on / off: o que muda naquele jeito, com os campos de tips.js
 *       rec: recomendação do site pelo kit, sem guia nem time simulado
 *       order: ordem dos talentos no guia (0 = não precisa), quando não há nível
 */
(function (root, d) {
  if (typeof module === "object" && module.exports) module.exports = d;
  else root.ROLES = d;
})(typeof self !== "undefined" ? self : this, {
  src: [
    ["Icy Veins", "https://www.icy-veins.com/genshin-impact/tier-list", "7.3"],
    [
      "Himapoke (JP)",
      "https://himapoke.com/genshin/character-tier-list",
      "jan/2027",
    ],
    ["Game8 (JP)", "https://game8.jp/genshin/352210", "jan/2027"],
    ["Game8", "https://game8.co/games/Genshin-Impact/archives/297465", "6.4"],
  ],
  of: {
    alhaitham: "on",
    wanderer: "on",
    aratakiitto: "on",
    arlecchino: "on",
    chasca: "on",
    clorinde: "on",
    cyno: "on",
    diluc: "on",
    eula: "on",
    flins: "on",
    freminet: "on",
    gaming: "on",
    hutao: "on",
    kaveh: "on",
    keqing: "on",
    kinich: "on",
    klee: "on",
    lohen: "on",
    lyney: "on",
    mualani: "on",
    navia: "on",
    nefer: "on",
    neuvillette: "on",
    razor: "on",
    sandrone: "on",
    sethos: "on",
    shikanoinheizou: "on",
    skirk: "on",
    tighnari: "on",
    varesa: "on",
    varka: "on",
    vesna: "on",
    wriothesley: "on",
    xiao: "on",
    yanfei: "on",
    yoimiya: "on",
    zibai: "on",
    aino: "off",
    albedo: "off",
    alyosha: "off",
    baizhu: "off",
    beidou: "off",
    candace: "off",
    charlotte: "off",
    chevreuse: "off",
    citlali: "off",
    collei: "off",
    dahlia: "off",
    diona: "off",
    emilie: "off",
    escoffier: "off",
    faruzan: "off",
    fischl: "off",
    furina: "off",
    gorou: "off",
    iansan: "off",
    illuga: "off",
    jahoda: "off",
    jean: "off",
    kaedeharakazuha: "off",
    kaeya: "off",
    kirara: "off",
    kujousara: "off",
    kukishinobu: "off",
    lanyan: "off",
    lauma: "off",
    linnea: "off",
    mika: "off",
    nicole: "off",
    nilou: "off",
    odette: "off",
    ororon: "off",
    prune: "off",
    qiqi: "off",
    rosaria: "off",
    sayu: "off",
    shenhe: "off",
    sigewinne: "off",
    thoma: "off",
    valeriy: "off",
    "traveler:DENDRO": "off",
    "traveler:ELECTRO": "off",
    "traveler:ANEMO": "off",
    "traveler:GEO": "off",
    vodyanitsa: "off",
    xiangling: "off",
    xianyun: "off",
    xingqiu: "off",
    yaoyao: "off",
    yelan: "off",
    yunjin: "off",
    zhongli: "off",
    aloy: "on>",
    ganyu: "on>",
    kamisatoayaka: "on>",
    kamisatoayato: "on>",
    ningguang: "on>",
    tartaglia: "on>",
    "traveler:CRYO": "on>",
    yumemizukimizuki: "on>",
    barbara: "off>",
    bennett: "off>",
    chiori: "off>",
    chongyun: "off>",
    columbina: "off>",
    danica: "off>",
    dehya: "off>",
    dori: "off>",
    durin: "off>",
    ineffa: "off>",
    kachina: "off>",
    layla: "off>",
    lisa: "off>",
    lynette: "off>",
    mona: "off>",
    nahida: "off>",
    sangonomiyakokomi: "off>",
    sucrose: "off>",
    "traveler:PYRO": "off>",
    xilonen: "off>",
    yaemiko: "off>",
    amber: "=",
    anastasya: "=",
    ifa: "=",
    mavuika: "=",
    mitya: "=",
    noelle: "=",
    raidenshogun: "=",
    venti: "=",
    "traveler:HYDRO": "=",
    xinyan: "=",
  },
  by: {
    columbina: {
      home: "off",
      on: {
        src: [
          ["KQM", "https://keqingmains.com/q/columbina-quickguide/", "7.0"],
        ],
        order: [1, 1, 2],
        goal: [
          ["hp", 35000, 0, "para o bônus máximo", false, true],
          [
            "enerRech_",
            135,
            160,
            "única Hydro, com Cortinas Noturnas ou Protótipo Âmbar",
          ],
          [
            "enerRech_",
            105,
            150,
            "dois Hydro, com Cortinas Noturnas ou Protótipo Âmbar",
            true,
          ],
          ["enerRech_", 195, 210, "única Hydro, com outra arma", true],
          ["enerRech_", 150, 175, "dois Hydro, com outra arma", true],
        ],
        main: ["Vida ou Recarga", "Vida", "Crítico"],
        subs: "Recarga até a meta, Crítico e Vida, Proficiência",
        wp: [
          ["nocturnescurtaincall", 0],
          ["reliquaryoftruth", 0],
          ["surfsup", 0],
          ["tomeoftheeternalflow", 0, 0, "", true],
          ["nightweaverslookingglass", 0],
          ["dawningfrost", 0],
          ["thewidsith", 0],
          ["blackmarrowlantern", 0],
          ["ashgravendrinkinghorn", 0],
          ["prototypeamber", 0],
          ["sacrificialjade", 0],
          ["favoniuscodex", 0],
        ],
        set: [[[15041], 0]],
      },
    },
    raidenshogun: {
      home: "on",
      on: {
        goal: [["enerRech_", 260, 300, "com Selo da Insulação"]],
        main: ["Recarga", "ATQ; com Bennett, Dano Electro", "Crítico"],
        wp: [
          ["engulfinglightning", 0],
          ["thecatch", 0],
        ],
        set: [
          [[15020], 0],
          [[15041], 0, "em Carga Lunar"],
          [[15031], 0, "só com Furina"],
        ],
      },
      off: {
        src: [
          ["KQM", "https://keqingmains.com/q/raiden-quickguide/", "abr/2026"],
          [
            "GameWith (JP)",
            "https://gamewith.jp/genshin/article/show/287125",
            "dez/2026",
          ],
        ],
        order: [0, 1, 0],
        goal: [["eleMas", 800, 0, "em Superflorescimento"]],
        main: ["Proficiência", "Proficiência", "Proficiência"],
        subs: "Proficiência",
        wp: [
          ["dragonsbane", 0],
          ["moonpiercer", 0],
          ["kitaincrossspear", 0],
          ["balladofthefjords", 0],
          ["favoniuslance", 0],
        ],
        set: [
          [[15028], 0],
          [[15026], 0],
          [[15025], 0, "se ninguém mais usa"],
        ],
      },
    },
    nahida: {
      home: "off",
      on: {
        src: [["KQM", "https://keqingmains.com/q/nahida-quickguide/", "5.6"]],
        order: [3, 1, 2],
        goal: [
          ["enerRech_", 110, 130, "dois Dendro"],
          [
            "enerRech_",
            100,
            120,
            "dois Electro, ou em Superflorescimento",
            true,
          ],
          ["enerRech_", 120, 140, "em Florescimento com Nilou", true],
          ["enerRech_", 130, 140, "em Queimadura com Germinação", true],
        ],
        main: [
          "Proficiência",
          "Proficiência ou Dano Dendro",
          "Proficiência ou Crítico",
        ],
        subs: "Recarga até a meta, Crítico, Proficiência, ATQ",
        set: [
          [[15025], 0],
          [[15026], 0],
        ],
      },
    },
    yaemiko: {
      home: "off",
      off: {
        src: [["KQM", "https://keqingmains.com/q/yae-quickguide/", "7.0"]],
        goal: [
          [
            "enerRech_",
            130,
            0,
            "C0, com Fischl; em Supercondutor Estelar, não precisa",
            true,
          ],
        ],
        main: [
          "ATQ ou Proficiência",
          "ATQ ou Proficiência; sem Supercondutor Estelar, Dano Electro",
          "Crítico",
        ],
      },
      on: {
        src: [["KQM", "https://keqingmains.com/q/yae-quickguide/", "7.0"]],
        lv: [1, 8, 6],
        goal: [
          ["enerRech_", 140, 150, "C0, com Raiden"],
          ["enerRech_", 100, 110, "C0, com Fischl", true],
          ["enerRech_", 160, 0, "C0, com Ineffa", true],
          ["enerRech_", 120, 0, "C1, com Ineffa", true],
        ],
        main: [
          "ATQ ou Proficiência",
          "Dano Electro ou Proficiência",
          "Crítico",
        ],
        subs: "Recarga até a meta, Crítico, ATQ, Proficiência",
        wp: [
          ["kagurasverity", 0],
          ["reliquaryoftruth", 0],
          ["vividnotions", 0],
          ["thewidsith", 0],
          ["flowingpurity", 0],
          ["mappamare", 0],
        ],
        set: [
          [[15032], 0],
          [[15026], 0, "em Sobrecarga ou Intensificação"],
          [[15041], 0, "em Carga Lunar"],
        ],
      },
    },
    mavuika: {
      on: {
        lv: [1, 8, 8],
        set: [
          [[15038], 0],
          [[15031], 0, "com Furina"],
          [[15026], 0],
          [[15006], 0, "até fechar o Códice"],
        ],
      },
      off: {
        src: [
          [
            "GameWith (JP)",
            "https://gamewith.jp/genshin/article/show/456743",
            "nov/2026",
          ],
          ["KQM", "https://keqingmains.com/q/mavuika-quickguide/", "5.7"],
        ],
        set: [
          [[15037], 0],
          [[15038], 0, "se o Supremo dela faz Vaporização ou Fusão"],
          [[15017], 0],
        ],
      },
    },
    venti: {
      home: "off",
      on: {
        src: [
          [
            "Icy Veins",
            "https://www.icy-veins.com/genshin-impact/venti-guide-best-builds",
            "7.0",
          ],
        ],
        order: [1, 3, 2],
        goal: [
          ["enerRech_", 160, 200, "único Anemo"],
          ["enerRech_", 120, 140, "com outro Anemo", true],
          ["critRate_", 50, 60],
          ["critDMG_", 170, 190],
          ["atk", 1400, 1600],
        ],
        main: ["ATQ", "Dano Anemo", "Crítico"],
        subs: "Recarga até a meta, Crítico, ATQ, Proficiência",
        wp: [
          ["thedaybreakchronicles", 0],
          ["polarstar", 0],
          ["rust", 0],
        ],
      },
    },
    anastasya: {
      on: {
        lv: [1, 8, 8],
        set: [
          [[15046], 0],
          [[15049], 0],
        ],
      },
      off: {
        src: [
          [
            "Icy Veins",
            "https://www.icy-veins.com/genshin-impact/anastasya-guide-best-builds",
            "nov/2026",
          ],
        ],
        goal: [
          ["enerRech_", 145, 165],
          ["critRate_", 60, 75],
          ["critDMG_", 190, 215],
          ["atk", 2200, 2400],
        ],
        subs: "Recarga até a meta, Crítico, ATQ ou Proficiência",
        team: "Dano do time",
        wp: [
          ["breezebornerefrain", 5, 112],
          ["elegyfortheend", 1, 106],
          ["silverdawn", 1, 103],
          ["jadevista", 5, 103],
          ["thefirstgreatmagic", 1, 102],
          ["polarstar", 1, 101],
        ],
        set: [
          [[15048], 100],
          [[15017], 100],
          [[15007], 97, "se ninguém mais usa"],
          [[15026], 93],
        ],
      },
    },
    ifa: {
      home: "off",
      off: {
        main: ["Proficiência", "Proficiência", "Proficiência ou Cura"],
        subs: "Proficiência",
      },
      on: {
        main: ["ATQ", "Dano Anemo", "Dano Crítico"],
        subs: "Crítico e ATQ",
      },
    },
    dori: {
      home: "off",
      off: { main: ["Vida ou Recarga", "Vida", "Vida ou Cura"] },
      on: { main: ["ATQ ou Proficiência", "Dano Electro", "Crítico"] },
    },
    yumemizukimizuki: {
      home: "on",
      off: {
        rec: {
          order: [0, 2, 1],
          care: [[2, "cura"]],
          main: ["Proficiência ou Recarga", "Proficiência", "Proficiência"],
          subs: "Recarga até o Supremo voltar, Proficiência",
          set: [
            [[15002], 0],
            [[15007], 0, "se ninguém mais usa"],
          ],
        },
      },
    },
    ganyu: { home: "on" },
    kamisatoayato: { home: "on" },
    kamisatoayaka: { home: "on" },
    ningguang: { home: "on" },
    tartaglia: { home: "on" },
    aloy: { home: "on" },
    mitya: {
      home: "on",
      off: {
        rec: {
          order: [0, 1, 2],
          main: ["Proficiência", "Proficiência", "Crítico ou Proficiência"],
          subs: "Crítico, Proficiência, Recarga",
        },
      },
    },
    noelle: { home: "on" },
    "traveler:CRYO": {
      home: "on",
      on: {
        rec: {
          main: ["ATQ", "ATQ ou Dano Cryo", "Crítico"],
          subs: "Crítico, ATQ, Recarga",
          set: [[[15046], 0, "em Supercondutor Estelar"]],
        },
      },
    },
    "traveler:PYRO": { home: "off" },
    sangonomiyakokomi: { home: "off" },
    bennett: {
      home: "off",
      off: {
        set: [
          [[15007], 0, "se ninguém mais usa"],
          [[10007], 0, "em Vaporização ou Fusão"],
        ],
      },
      on: {
        set: [
          [[15006], 0],
          [[15031], 0, "com Furina"],
        ],
      },
    },
    layla: {
      home: "off",
      off: {
        set: [
          [[15017], 0],
          [[15007], 0, "se ninguém mais usa"],
          [[15017, 15030], 0],
        ],
      },
      on: {
        set: [
          [[14001], 0],
          [[15020], 0],
        ],
      },
    },
    dehya: {
      off: {
        lv: [6, 8, 8],
        set: [
          [[15017], 0],
          [[15025], 0, "em Queimadura"],
        ],
      },
      on: {
        set: [
          [[15020], 0, "melhor na C1"],
          [[15025], 0, "em Queimadura"],
        ],
      },
    },
    xilonen: { home: "off" },
    danica: {
      home: "off",
      on: {
        rec: {
          order: [0, 1, 2],
          care: [[1, "escudo"]],
          main: ["ATQ", "ATQ", "Crítico"],
          subs: "Crítico, ATQ, Recarga",
        },
      },
    },
    durin: { home: "off" },
    mona: { home: "off" },
    sucrose: { home: "off" },
    barbara: { home: "off" },
    lynette: { home: "off" },
    chiori: { home: "off" },
    ineffa: {
      home: "off",
      on: {
        rec: {
          order: [3, 1, 2],
          care: [[1, "escudo"]],
          main: ["ATQ", "ATQ", "Crítico"],
          subs: "Recarga, Crítico, ATQ, Proficiência",
        },
      },
    },
    kachina: {
      home: "off",
      on: {
        rec: {
          order: [0, 1, 2],
          main: ["DEF", "Dano Geo", "Crítico"],
          subs: "Crítico, DEF, Recarga",
        },
      },
    },
    xinyan: { off: { goal: [] } },
  },
});
