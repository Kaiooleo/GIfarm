/*
 * Gera stats.js: status base e curvas de personagens e armas, bônus fixo das
 * armas por refinamento, valores dos artefatos de 5 estrelas e o que o efeito
 * de 2 peças soma na ficha. Vem do Genshin Optimizer (e os 2 peças, da
 * genshin-db). Rodar depois de build:data:
 *   npm run build:stats -- ../genshin-optimizer
 */
const fs = require("fs");
const path = require("path");
const g = require("genshin-db");
const DB = require("../data.js");
const L = require("../logic.js");

const src = JSON.parse(
  fs.readFileSync(
    path.join(
      process.argv[2] || "../genshin-optimizer",
      "libs/gi/stats/src/allStat_gen.json",
    ),
  ),
);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const index = (o) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [norm(k), v]));
const chars = index(src.char.data);
const weapons = index(src.weapon.data);
const from = (o, x) => {
  if (!o[x.k]) throw new Error("sem status: " + x.en + " " + x.n);
  return o[x.k];
};

const curves = {};
const useCurve = (all, name) => {
  curves[name] = all[name].slice(0, 91);
  return name;
};
const lines = (all, list) =>
  list.map((l) => [l.key, l.base, useCurve(all, l.curve)]);

const out = { chars: {}, weapons: {}, sets: {}, curves };
for (const c of DB.chars) {
  const s = from(chars, c);
  out.chars[c.id] = {
    l: lines(src.char.expCurve, s.lvlCurves),
    a: s.ascensionBonus,
    b: s.baseStats,
  };
}
for (const w of DB.weapons) {
  const s = from(weapons, w);
  out.weapons[w.id] = {
    l: lines(src.weapon.expCurve, s.lvlCurves),
    a: s.ascensionBonus,
    r: s.refinementBonus,
  };
}
// Efeitos de 2 peças que aparecem na tela de atributos; os outros (dano da
// Habilidade, resistências, escudo...) não mudam a ficha.
const TWO = [
  [/^ATK \+(\d+)%/, "atk_"],
  [/^CRIT Rate \+(\d+)%/, "critRate_"],
  [/^HP \+(\d+)%/, "hp_"],
  [/^DEF \+(\d+)%/, "def_"],
  [/^Energy Recharge \+(\d+)%/, "enerRech_"],
  [/^(?:Healing Bonus|Character Healing Effectiveness) \+(\d+)%/, "heal_"],
  [/^Physical DMG (?:is increased by |\+)(\d+)%/, "physical_dmg_"],
  [/^Increases Elemental Mastery by (\d+)/, "eleMas"],
];
for (const s of DB.sets) {
  const text = g.artifacts(s.en).effect2Pc;
  if (!text) continue; // set de uma peça só
  const el =
    text.match(/^(\w+) DMG Bonus \+(\d+)%/) ||
    text.match(/^Gain a (?<n>\d+)% (?<e>\w+) DMG Bonus/);
  let two;
  if (el)
    two = el.groups
      ? [el.groups.e.toLowerCase() + "_dmg_", +el.groups.n / 100]
      : [el[1].toLowerCase() + "_dmg_", +el[2] / 100];
  for (const [re, key] of TWO) {
    const m = text.match(re);
    if (m) two = [key, key === "eleMas" ? +m[1] : +m[1] / 100];
  }
  if (two) out.sets[s.id] = two;
  else console.log("2 peças fora da ficha:", s.en, "|", text);
}
// Bônus sempre ativos que o Genshin Optimizer não lista como fixos. Foram
// achados lendo as passivas de todas as armas e personagens; entram só os que
// não dependem de ação, de equipe nem da Vida do momento.
//   fix: { atributo: valor } · conv: [de, para, taxa, a partir de, máximo]
// "all_dmg_" vale para todos os elementos.
const num = (s) => (s.endsWith("%") ? parseFloat(s) / 100 : parseFloat(s));
const refs = (k, i) => {
  const w = g.weapons(k);
  return [-1, ...[1, 2, 3, 4, 5].map((r) => num(w["r" + r].values[i]))];
};
const idOf = (list, k) => {
  const x = list.find((y) => y.k === k);
  if (!x) throw new Error("não achei: " + k);
  return x.id;
};
for (const k of [
  "skywardatlas",
  "mistsplitterreforged",
  "hunterspath",
  "harangeppakufutsu",
  "calamityqueller",
])
  out.weapons[idOf(DB.weapons, k)].r.all_dmg_ = refs(k, 0);
out.weapons[idOf(DB.weapons, "ateaspoonoftranscendence")].r.atk_ = refs(
  "ateaspoonoftranscendence",
  0,
);
for (const [k, from, to, rate, off, max] of [
  ["staffofthescarletsands", "eleMas", "atk", 0],
  ["staffofhoma", "hp", "atk", 1],
  ["primordialjadecutter", "hp", "atk", 1],
  ["engulfinglightning", "enerRech_", "atk_", 0, 1, 1],
  // a cada 10s por 12s, sem precisar de nada: nunca apaga
  ["xiphosmoonlight", "eleMas", "enerRech_", 0],
  ["makhairaaquamarine", "eleMas", "atk", 0],
  ["wanderingevenstar", "eleMas", "atk", 0],
])
  out.weapons[idOf(DB.weapons, k)].v = [
    from,
    to,
    refs(k, rate),
    off || 0,
    max ? refs(k, max) : null,
  ];
// personagens: `at` = elevação que libera a passiva (0 = desde o início)
const own = (k, x) => (out.chars[idOf(DB.chars, k)].p = x);
own("xingqiu", { at: 4, fix: { hydro_dmg_: 0.2 } });
own("sangonomiyakokomi", { at: 0, fix: { heal_: 0.25, critRate_: -1 } });
own("mona", { at: 4, conv: ["enerRech_", "hydro_dmg_", 0.2, 0, null] });
own("raidenshogun", {
  at: 4,
  conv: ["enerRech_", "electro_dmg_", 0.4, 1, null],
});
own("flins", { at: 4, conv: ["atk", "eleMas", 0.08, 0, 160] });
own("sandrone", { at: 4, conv: ["atk", "eleMas", 0.08, 0, 160] });
own("traveler", { at: 4, el: "CRYO", conv: ["atk", "eleMas", 0.08, 0, 160] });

// Viajante: bônus permanentes de missões, somados aos status base (wiki): +3 de
// ATQ em "Ever So Close" (missão de Arconte, Cap. III) e +7 de ATQ, +50 de Vida e +15 de
// Proficiência na missão da Skirk. Contam como feitas.
out.chars[idOf(DB.chars, "traveler")].g = { hp: 50, atk: 10, eleMas: 15 };

// constelações que mudam a ficha o tempo todo; `conv` troca o da passiva
const cons = (k, x) => (out.chars[idOf(DB.chars, k)].q = x);
cons("flins", {
  4: { fix: { atk_: 0.2 }, conv: ["atk", "eleMas", 0.1, 0, 220] },
});
cons("citlali", { 2: { fix: { eleMas: 125 } } });
cons("traveler", { 2: { el: "ANEMO", fix: { enerRech_: 0.16 } } });

// Confere tudo com a genshin-db, em cada limite, antes e depois de elevar.
const PROP = {
  CRITICAL: "critRate_",
  CRITICAL_HURT: "critDMG_",
  HEAL_ADD: "heal_",
  ATTACK_PERCENT: "atk_",
  HP_PERCENT: "hp_",
  DEFENSE_PERCENT: "def_",
  ELEMENT_MASTERY: "eleMas",
  CHARGE_EFFICIENCY: "enerRech_",
  PHYSICAL_ADD_HURT: "physical_dmg_",
  FIRE_ADD_HURT: "pyro_dmg_",
  WATER_ADD_HURT: "hydro_dmg_",
  GRASS_ADD_HURT: "dendro_dmg_",
  ELEC_ADD_HURT: "electro_dmg_",
  WIND_ADD_HURT: "anemo_dmg_",
  ICE_ADD_HURT: "cryo_dmg_",
  ROCK_ADD_HURT: "geo_dmg_",
};
// a genshin-db soma o valor inicial só na Taxa e no Dano Crítico
const START = { critRate_: 0.05, critDMG_: 0.5 };
let checks = 0;
function check(what, x, ref, prop, isChar) {
  const near = (a, b) => Math.abs(a - b) <= Math.max(1e-3, Math.abs(b) * 2e-4);
  for (const lv of [1, ...L.CAPS, 90])
    for (const up of L.CAPS.includes(lv) ? [false, true] : [false]) {
      const a = L.grow(out, x, lv, up);
      const b = ref.stats(lv, up ? "+" : undefined);
      const key = PROP[prop.replace("FIGHT_PROP_", "")];
      const sub = (a[key] || 0) + (isChar ? START[key] || 0 : 0);
      checks++;
      if (
        !near(a.atk, b.attack) ||
        !near(sub, b.specialized) ||
        (isChar && (!near(a.hp, b.hp) || !near(a.def, b.defense)))
      )
        throw new Error(`status não confere: ${what} nível ${lv}`);
    }
}
for (const c of DB.chars) {
  const x = g.characters(c.vars ? "Aether" : c.en);
  check(c.en, out.chars[c.id], x, x.substatType, true);
}
for (const w of DB.weapons) {
  const x = g.weapons(w.k);
  check(w.k, out.weapons[w.id], x, x.mainStatType, false);
}
console.log(checks, "status conferidos com a genshin-db");
out.main = src.art.main["5"];
out.sub = src.art.sub["5"];
out.main4 = src.art.main["4"];
out.sub4 = src.art.sub["4"];

fs.writeFileSync(
  path.join(__dirname, "../stats.js"),
  "/* Gerado por tools/build-stats.js (Genshin Optimizer). Não editar à mão. */\n" +
    "(function (d) {\n  if (typeof module !== 'undefined') module.exports = d;\n  else window.STATS = d;\n})(" +
    JSON.stringify(out) +
    ");\n",
);
console.log(Object.keys(curves).length, "curvas");
