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
  [/^HP \+(\d+)%/, "hp_"],
  [/^DEF \+(\d+)%/, "def_"],
  [/^Energy Recharge \+(\d+)%/, "enerRech_"],
  [/^(?:Healing Bonus|Character Healing Effectiveness) \+(\d+)%/, "heal_"],
  [/^Physical DMG (?:is increased by |\+)(\d+)%/, "physical_dmg_"],
  [/^Increases Elemental Mastery by (\d+)/, "eleMas"],
];
for (const s of DB.sets) {
  const text = g.artifacts(s.en).effect2Pc;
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
out.main = src.art.main["5"];
out.sub = src.art.sub["5"];

fs.writeFileSync(
  path.join(__dirname, "../stats.js"),
  "/* Gerado por tools/build-stats.js (Genshin Optimizer). Não editar à mão. */\n" +
    "(function (d) {\n  if (typeof module !== 'undefined') module.exports = d;\n  else window.STATS = d;\n})(" +
    JSON.stringify(out) +
    ");\n",
);
console.log(Object.keys(curves).length, "curvas");
