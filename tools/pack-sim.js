/*
 * Junta o rascunho de build-sim.js em sim.js, e os times em calc/teams.json:
 *   node tools/pack-sim.js <pasta de rascunho> <pasta do gcsim>
 * Por personagem: a mediana entre os times, com a melhor opção valendo 100.
 * Um time que destoa muito dos outros (rotação que trava) fica de fora.
 */
const fs = require("fs");
const path = require("path");
const genshindb = require("genshin-db");
const DB = require("../data.js");
const ROLES = require("../roles.js");
const { roleOf, recOf } = require("../logic.js");
const [, , dir, GC] = process.argv;

const TIMES = path.join(__dirname, "gcsim/times");

const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};
/** Cada opção sobre a média das cinco melhores daquele time. */
const level = (o) => {
  const top = Object.values(o)
    .sort((a, b) => b - a)
    .slice(0, 5);
  const m = top.reduce((a, b) => a + b, 0) / top.length;
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / m]));
};
function merge(list) {
  const rows = list.map(level);
  const ids = [...new Set(rows.flatMap(Object.keys))];
  const out = [];
  for (const id of ids) {
    // quem não passou da primeira etapa num time fica abaixo do pior dele
    const v = rows.map((r) => r[id] || Math.min(...Object.values(r)));
    out.push([id, median(v)]);
  }
  out.sort((a, b) => b[1] - a[1]);
  return out.map(([id, v]) => [id, Math.round((v / out[0][1]) * 1000) / 10]);
}
/** Distância média de um time ao que os outros dizem, em pontos. */
function odd(list) {
  const m = new Map(merge(list));
  return list.map((o) => {
    const l = level(o);
    const k = Object.keys(l).filter((x) => m.has(x));
    const f = median(k.map((x) => m.get(x) / l[x]));
    return k.reduce((a, x) => a + Math.abs(l[x] * f - m.get(x)), 0) / k.length;
  });
}

const res = {};
const calc = { teams: {}, by: {} };
for (const f of fs.readdirSync(dir).sort()) {
  if (["times.json", "rec.json"].includes(f) || !f.endsWith(".json")) continue;
  const r = JSON.parse(fs.readFileSync(path.join(dir, f)));
  let ts = r.teams.filter((t) => Object.keys(t.wp).length > 3);
  if (!ts.length) continue;
  if (ts.length > 2) {
    const d = odd(ts.map((t) => t.wp));
    const kept = ts.filter((_, i) => d[i] < 8);
    if (kept.length) ts = kept;
  }
  const idOf = (k) => DB.chars.find((c) => c.k === k.split(":")[0]).id;
  const key = r.role ? r.k + "@" + r.role : r.k;
  calc.by[key] = {
    metric: r.metric,
    teams: ts.map((t) => {
      const at = [path.join(GC, "scripts/golden/configs"), TIMES]
        .map((d) => path.join(d, t.f))
        .find(fs.existsSync);
      const cfg = fs.readFileSync(at, "utf8");
      calc.teams[t.f] = cfg
        .replace(/[ \t]*(#|\/\/).*$/gm, "")
        .replace(/\n\s*\n+/g, "\n");
      const names = [...cfg.matchAll(/^([a-z]+)\s+char\s/gm)];
      return [t.f, names[t.ks.indexOf(r.k)][1], t.ks.indexOf(r.k)];
    }),
  };
  res[key] = {
    by: r.metric,
    teams: ts.map((t) => t.ks.filter((k) => k && k !== r.k).map(idOf)),
    wp: merge(ts.map((t) => t.wp)),
    set: merge(ts.map((t) => t.st))
      .slice(0, 14)
      .map(([id, v]) => [id.split("+").map(Number), v]),
  };
}
/** Atributos principais de um personagem na configuração de um time. */
const MAINS = [
  ["er", 0.518, "Recarga", 0],
  ["em", 186.5, "Proficiência", 2],
  ["atk%", 0.466, "ATQ", 2],
  ["hp%", 0.466, "Vida", 2],
  ["def%", 0.583, "DEF", 2],
  ["cr", 0.311, "Crítico", 3],
  ["cd", 0.622, "Crítico", 3],
  ["heal", 0.359, "Cura", 3],
  ["phys%", 0.583, "Dano Físico", 1],
  ...["pyro", "hydro", "electro", "cryo", "anemo", "geo", "dendro"].map((e) => [
    e + "%",
    0.466,
    "Dano " + e[0].toUpperCase() + e.slice(1),
    1,
  ]),
];
function mainsOf(cfg, name) {
  const l = new RegExp(
    `^${name}\\s+add\\s+stats([^;\\n]*hp=4780[^;\\n]*)`,
    "m",
  );
  const hit = l.exec(cfg);
  if (!hit) return null;
  const out = [];
  const free = [];
  for (const [, k, v, , n] of hit[1].matchAll(
    /([a-z]+%?)\s*=\s*([\d.]+)(\s*\*\s*([\d.]+))?/g,
  )) {
    const m = MAINS.find((x) => x[0] === k);
    if (!m) continue;
    for (let q = Math.round((+v * (n ? +n : 1)) / m[1]); q > 0; q--)
      if (m[3] === 2) free.push(m[2]);
      else out[m[3] === 3 ? 2 : m[3]] = m[2];
  }
  for (const s of [0, 1, 2]) if (!out[s]) out[s] = free.shift();
  return out.filter(Boolean).length === 3 && !free.length ? out : null;
}
/** O mais usado em cada peça, entre os times daquele jeito de jogar. */
function usualMains(key) {
  const rows = calc.by[key].teams
    .map(([f, name]) => mainsOf(calc.teams[f], name))
    .filter(Boolean);
  if (!rows.length) return undefined;
  return [0, 1, 2].map((s) => {
    const n = {};
    for (const r of rows) n[r[s]] = (n[r[s]] || 0) + 1;
    const top = Math.max(...Object.values(n));
    return Object.keys(n)
      .filter((x) => n[x] === top)
      .join(" ou ");
  });
}
/**
 * Quem é jogado dos dois jeitos fica com o melhor deles (roles.js) e o outro em
 * `alt`. Sem time num dos jeitos, a conta vale só para o outro.
 */
/** Os talentos que dão escudo ou cura e o atributo com que crescem. */
const GROWS = [
  [/Elemental Mastery/, "em"],
  [/Max HP/, "hp%"],
  [/DEF/, "def%"],
  [/ATK/, "atk%"],
];
function careOf(k) {
  const [name, el] = k.split(":");
  const q = el
    ? `Traveler (${el[0]}${el.slice(1).toLowerCase()})`
    : DB.chars.find((c) => c.k === name).n;
  const opt = {
    queryLanguages: ["Portuguese", "English"],
    resultLanguage: "English",
  };
  const t = genshindb.talents(q, opt);
  if (!t) throw new Error("sem talentos: " + k);
  const out = [];
  [t.combat1, t.combat2, t.combat3].forEach((x, i) => {
    for (const l of (x.attributes || { labels: [] }).labels) {
      const [what, how] = l.split("|");
      const kind = /Absorption/.test(what)
        ? "escudo"
        : /Heal|HP Regen|^(Continuous )?Regeneration/.test(what) && "cura";
      const by = GROWS.find(([re]) => re.test(how.replace("DEF DMG", "")));
      if (kind && by && !out.some((o) => o[0] === i && o[1] === kind))
        out.push([i, kind, by[1]]);
    }
  });
  return out;
}
// de build-rec.js, se já foi rodado
const recAt = path.join(dir, "rec.json");
const rec = fs.existsSync(recAt) ? JSON.parse(fs.readFileSync(recAt)) : {};
for (const k of Object.keys(ROLES.of).filter((k) => /[>=]/.test(ROLES.of[k]))) {
  const first = roleOf(ROLES, k);
  const two = [first, first === "on" ? "off" : "on"].filter(
    (r) => res[k + "@" + r],
  );
  delete res[k];
  delete calc.by[k];
  two.forEach((role, i) => {
    const key = k + "@" + role;
    const one = {
      ...res[key],
      role,
      main: usualMains(key),
      rec: rec[key] && recOf(rec[key], role, careOf(k)),
    };
    if (i) res[k].alt = one;
    else {
      res[k] = one;
      calc.by[k] = calc.by[key];
      delete calc.by[key];
    }
    delete res[key];
  });
}
const used = new Set(
  Object.values(calc.by).flatMap((b) => b.teams.map((t) => t[0])),
);
for (const f in calc.teams) if (!used.has(f)) delete calc.teams[f];
fs.writeFileSync(
  path.join(__dirname, "../sim.js"),
  `/* gerado por tools/build-sim.js e tools/pack-sim.js, com o gcsim */
(function (root, d) {
  if (typeof module === "object" && module.exports) module.exports = d;
  else root.SIM = d;
})(typeof self !== "undefined" ? self : this, ${JSON.stringify(res)});
`,
);
fs.writeFileSync(
  path.join(__dirname, "../calc/teams.json"),
  JSON.stringify(calc),
);
// todos os times prontos do gcsim, um por quarteto: o de maior dano
const clean = (s) =>
  s
    .replace(/[ \t]*(#|\/\/).*$/gm, "")
    .replace(/\n\s*\n+/g, "\n")
    // um inimigo só, para os times poderem ser comparados
    .replace(/^\s*target\s[^;]*;[ \t]*\n?/gm, (l, at, all) =>
      at === all.search(/^\s*target\s/m) ? l : "",
    );
const runs = {};
const first = JSON.parse(fs.readFileSync(path.join(dir, "times.json")));
for (const id in first) {
  const [f, k] = id.split("|");
  if (first[id].err || !(first[id].team > 0)) continue;
  (runs[f] = runs[f] || { dps: first[id].team, ks: [] }).ks.push(k);
}
const best = {};
for (const [f, { dps, ks }] of Object.entries(runs)) {
  const key = [...ks].sort().join();
  if (ks.length === 4 && !(best[key] && best[key].dps >= dps))
    best[key] = { f, dps };
}
const all = {};
const ready = Object.entries(best)
  .sort((a, b) => b[1].dps - a[1].dps)
  .map(([key, { f, dps }]) => {
    const at = [path.join(GC, "scripts/golden/configs"), TIMES]
      .map((d) => path.join(d, f))
      .find(fs.existsSync);
    const cfg = clean(fs.readFileSync(at, "utf8"));
    const names = [...cfg.matchAll(/^([a-z]+)\s+char\s/gm)].map((m) => m[1]);
    // os nomes do arquivo na ordem de `key`
    all[key] = { cfg, names, ks: runs[f].ks };
    return [key, Math.round(dps)];
  });
fs.writeFileSync(path.join(__dirname, "../calc/all.json"), JSON.stringify(all));
fs.writeFileSync(
  path.join(__dirname, "../calc/ready.js"),
  `/* Gerado por tools/pack-sim.js: times prontos do gcsim e o dano com o build deles. */\n(function (root, d) {\n  if (typeof module === "object" && module.exports) module.exports = d;\n  else root.READY = d;\n})(typeof self !== "undefined" ? self : this, ${JSON.stringify(ready)});\n`,
);
console.log(Object.keys(res).length, "personagens");
