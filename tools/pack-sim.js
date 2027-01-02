/*
 * Junta o rascunho de build-sim.js em sim.js, e os times em calc/teams.json:
 *   node tools/pack-sim.js <pasta de rascunho> <pasta do gcsim>
 * Por personagem: a mediana entre os times, com a melhor opção valendo 100.
 * Um time que destoa muito dos outros (rotação que trava) fica de fora.
 */
const fs = require("fs");
const path = require("path");
const DB = require("../data.js");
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
  if (f === "times.json" || !f.endsWith(".json")) continue;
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
/**
 * Em campo ou fora de campo: fica a escolha quando os dois jeitos pedem builds
 * diferentes, isto é, quando a melhor arma ou o melhor set de um perde 5% ou
 * mais no outro. O principal é o dos times que já eram usados.
 */
const campo = JSON.parse(fs.readFileSync(path.join(dir, "times.json")));
const loses = (a, b) =>
  [a, b].some((x) => {
    const y = x === a ? b : a;
    return ["wp", "set"].some((t) => {
      const top = String(x[t][0][0]);
      const there = y[t].find((z) => String(z[0]) === top);
      return !there || there[1] <= 95;
    });
  });
for (const k of Object.keys(res).filter((k) => !k.includes("@"))) {
  const two = { on: res[k + "@on"], off: res[k + "@off"] };
  if (two.on && two.off && loses(two.on, two.off)) {
    const field = median(
      calc.by[k].teams.map(([f]) => campo[f + "|" + k].field),
    );
    const main = field >= 0.33 ? "on" : "off";
    const other = main === "on" ? "off" : "on";
    res[k] = { ...two[main], role: main, alt: { ...two[other], role: other } };
    calc.by[k] = calc.by[k + "@" + main];
    delete calc.by[k + "@" + main];
    console.log("dois jeitos:", k, "principal", main);
  } else {
    delete calc.by[k + "@on"];
    delete calc.by[k + "@off"];
  }
  delete res[k + "@on"];
  delete res[k + "@off"];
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
