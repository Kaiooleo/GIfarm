/*
 * O que os guias não dizem de um dos jeitos de jogar (roles.js), medido nos
 * times de calc/teams.json: quanto rende cada talento e cada subatributo, e
 * quanta Recarga basta. Rodar depois de pack-sim.js, e pack-sim.js de novo:
 *   node tools/build-rec.js <pasta do gcsim> <executável> <pasta de rascunho>
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const DB = require("../data.js");
const ST = require("../stats.js");
const ROLES = require("../roles.js");
const L = require("../logic.js");
const { by, teams } = require("../calc/teams.json");
const SIM = require("../sim.js");
const { good, line } = require("../calc/calc.js");
const [, , GC, BIN, TMP] = process.argv;

const alias = {};
for (const m of fs
  .readFileSync(path.join(GC, "pkg/shortcut/weapon.dm.go"), "utf8")
  .matchAll(/"([^"]+)":\s+keys\.(\w+),/g))
  alias[m[1]] = good(m[2]);

const ROLL = {
  cr: 0.0331,
  cd: 0.0662,
  em: 19.82,
  "atk%": 0.0496,
  "hp%": 0.0496,
  "def%": 0.062,
};
const ER = [...Array(16).keys()].map((n) => n / 10);
const plus = (cfg, n, s) =>
  cfg.replace(
    new RegExp(`^${n}\\s+add\\s+stats`, "m"),
    `${n} add stats ${s};\n$&`,
  );
const noEr = (cfg, n) =>
  cfg.replace(new RegExp(`^${n}\\s+add\\s+stats[^;]*;`, "gm"), (l) =>
    l
      .replace(/\s er\s*=\s*[\d.]+(\s*\*\s*[\d.]+)?/g, "")
      .replace(/ er\s*=\s*[\d.]+(\s*\*\s*[\d.]+)?/g, ""),
  );
const level = (cfg, n, t) =>
  cfg.replace(new RegExp(`^${n}\\s+char[^;\\n]*;`, "m"), (l) =>
    l.replace(/talent=[\d,]+/, `talent=${t.join()}`),
  );

const only = process.env.SO && process.env.SO.split(",");
const jobs = [];
const list = [];
for (const k of Object.keys(ROLES.of).filter((k) => /[>=]/.test(ROLES.of[k])))
  for (const s of [SIM[k], SIM[k] && SIM[k].alt].filter(Boolean)) {
    if (only && !only.includes(k + "@" + s.role)) continue;
    const key = by[k + "@" + s.role] ? k + "@" + s.role : k;
    by[key].teams.forEach(([f, n, i], t) => {
      const id = `${k}@${s.role}|${t}|`;
      const cfg = teams[f];
      const add = (x, c) => jobs.push({ id: id + x, cfg: c, char: i, n: 60 });
      add("base", cfg);
      for (const q of [0, 1, 2])
        add(
          "t" + q,
          level(
            cfg,
            n,
            [9, 9, 9].map((v, j) => (j === q ? 6 : 9)),
          ),
        );
      add("t", level(cfg, n, [9, 9, 9]));
      for (const r in ROLL) add(r, plus(cfg, n, `${r}=${ROLL[r] * 5}`));
      // o Selo da Insulação faz a Recarga virar dano: sai desta conta
      const seal = new RegExp(`^${n}\\s+add\\s+set="(emblem\\w*|eosf)"`, "m");
      const free = noEr(
        seal.test(cfg)
          ? line(cfg, n, "set", `${n} add set="no" count=4;`)
          : cfg,
        n,
      );
      for (const e of ER) add("er" + e, plus(free, n, `er=${e}`));
      // fora de campo vale o dano do time: conta o que ele dá aos outros
      const by = s.role === "off" ? "team" : s.by;
      list.push({ k, role: s.role, by, id, cfg, n });
    });
  }
const out = {};
const r = spawnSync(BIN, {
  input: jobs.map((j) => JSON.stringify(j)).join("\n"),
  maxBuffer: 1 << 30,
});
for (const l of r.stdout.toString().split("\n"))
  if (l[0] === "{") {
    const o = JSON.parse(l);
    out[o.id] = o;
  }
const file = path.join(TMP, "rec.json");
const rows = only ? JSON.parse(fs.readFileSync(file)) : {};
for (const k of only || []) delete rows[k];
for (const { k, role, by: m, id, cfg, n } of list) {
  const v = (x) => (out[id + x] && !out[id + x].err ? out[id + x][m] : 0);
  const base = v("t");
  if (!base) continue;
  const c = DB.chars.find((x) => x.k === k.split(":")[0]);
  const [, w, ref] = new RegExp(
    `^${n}\\s+add\\s+weapon="?(\\w+)"?\\s+refine=(\\d)`,
    "m",
  ).exec(cfg);
  const wp = DB.weapons.find((x) => x.k === (alias[w] || w));
  const own = L.sheet(ST, {
    id: c.id,
    el: k.split(":")[1],
    lv: 90,
    up: true,
    wp: wp && { id: wp.id, ref: +ref, from: 90, up: true },
    pieces: {},
    cons: 0,
  }).total.enerRech_;
  const top = Math.max(...ER.map((e) => v("er" + e)));
  const need = ER.find((e) => v("er" + e) >= top * 0.97);
  (rows[k + "@" + role] = rows[k + "@" + role] || []).push({
    tal: [0, 1, 2].map((q) => 1 - v("t" + q) / base),
    sub: Object.fromEntries(
      Object.keys(ROLL).map((x) => [x, v(x) / v("base") - 1]),
    ),
    er: own + need,
    // a arma sozinha já passa do que basta: o mínimo não aparece
    spare: !need && own > 1.1,
  });
}
fs.writeFileSync(file, JSON.stringify(rows));
console.log(Object.keys(rows).length, "contas");
