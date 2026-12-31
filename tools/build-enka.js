/*
 * Gera enka.js: o que falta para entender a resposta do Enka.Network (ordem
 * dos talentos de cada personagem e o valor de cada roll de artefato).
 *   git clone --depth 1 https://github.com/EnkaNetwork/API-docs ../enka
 *   npm run build:enka -- ../enka
 */
const fs = require("fs");
const path = require("path");
const DB = require("../data.js");
const dir = path.join(process.argv[2] || "../enka", "store/gi");
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f)));

const avatars = read("avatars.json");
const EL = {
  Fire: "PYRO",
  Water: "HYDRO",
  Wind: "ANEMO",
  Ice: "CRYO",
  Rock: "GEO",
  Electric: "ELECTRO",
  Grass: "DENDRO",
};
const skills = {};
for (const c of DB.chars) {
  if (c.vars) continue;
  const a = avatars[c.id];
  if (!a) throw new Error("sem talentos: " + c.en);
  skills[c.id] = a.SkillOrder;
}
// Viajante: o conjunto de talentos (skillDepotId) diz o elemento
const depots = {};
for (const k in avatars) {
  const m = k.match(/^1000000[57]-(\d+)$/);
  if (m && EL[avatars[k].Element])
    depots[m[1]] = [EL[avatars[k].Element], ...avatars[k].SkillOrder];
}
const PROP = {
  2: "hp",
  3: "hp_",
  5: "atk",
  6: "atk_",
  8: "def",
  9: "def_",
  20: "critRate_",
  22: "critDMG_",
  23: "enerRech_",
  28: "eleMas",
};
// rolls de 4 e 5 estrelas: [atributo, valor, qualidade]. A qualidade é a fração
// de um roll máximo de 5 estrelas; o máximo de 4 vale 80% dele.
const rolls = {};
const affixes = read("affixes.json");
for (const id in affixes)
  if (/^[45]01/.test(id) && PROP[affixes[id].PropType]) {
    const a = affixes[id];
    rolls[id] = [
      PROP[a.PropType],
      a.Value,
      Math.round(a.Efficiency * 10 * (id[0] === "4" ? 0.8 : 1) * 10) / 100,
    ];
  }
fs.writeFileSync(
  path.join(__dirname, "../enka.js"),
  "/* Gerado por tools/build-enka.js (Enka.Network). Não editar à mão. */\n" +
    "(function (d) {\n  if (typeof module !== 'undefined') module.exports = d;\n  else window.ENKA = d;\n})(" +
    JSON.stringify({ skills, depots, rolls }) +
    ");\n",
);
console.log(
  Object.keys(skills).length,
  Object.keys(depots).length,
  Object.keys(rolls).length,
);
