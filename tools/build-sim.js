/*
 * Simula armas e sets de cada personagem no gcsim e gera sim.js.
 *   node tools/build-sim.js <pasta do gcsim> <executável> <pasta de rascunho>
 *
 * Os times e as rotações são os que vêm com o gcsim (scripts/golden/configs).
 * O executável é tools/gcsim/main.go, compilado dentro do repositório dele.
 * Para cada arma, os atributos são reajustados (areia, tiara e subatributos),
 * para nenhuma perder só por crítico ou Recarga mal distribuídos. Todas as
 * variações usam as mesmas sementes.
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const DB = require("../data.js");
const TIPS = require("../tips.js");
const ROLES = require("../roles.js");
const { tipFor } = require("../logic.js");
const { PARAMS, good, line } = require("../calc/calc.js");
const [, , GC, BIN, TMP] = process.argv;

// presas a outro jogo, sem efeito fora dele
const SKIP = ["predator", "swordofdescension"];
// causa bastante dano, mas o melhor para o time é outro: nos demais, o set e a
// arma que mais rendem para o próprio dano também são os melhores para o time
const GIVES = ["escoffier"];

// ---------- personagens: apelidos do gcsim ----------
const alias = {};
for (const m of fs
  .readFileSync(path.join(GC, "pkg/shortcut/character.dm.go"), "utf8")
  .matchAll(/"([^"]+)":\s+keys\.(\w+),/g))
  alias[m[1]] = good(m[2]);
const SPECIAL = {
  ayaka: "kamisatoayaka",
  ayato: "kamisatoayato",
  kazuha: "kaedeharakazuha",
  itto: "aratakiitto",
  sara: "kujousara",
  kuki: "kukishinobu",
  kokomi: "sangonomiyakokomi",
  heizou: "shikanoinheizou",
  raiden: "raidenshogun",
  mizuki: "yumemizukimizuki",
};
const ours = (name) => {
  const k = alias[name] || name;
  const t = /^(?:aether|lumine|traveler)(\w+)$/.exec(k);
  if (t) return "traveler:" + t[1].toUpperCase();
  return DB.chars.some((c) => c.k === k) ? k : SPECIAL[k] || null;
};
const setAlias = {};
for (const m of fs
  .readFileSync(path.join(GC, "pkg/shortcut/artifact.dm.go"), "utf8")
  .matchAll(/"([^"]+)":\s+keys\.(\w+),/g))
  setAlias[m[1]] = good(m[2]);
const charOf = (k) => DB.chars.find((c) => c.k === k.split(":")[0]);

// ---------- times ----------
// os do gcsim e, para quem não tem time lá, os de tools/gcsim/times
const dirs = [
  path.join(GC, "scripts/golden/configs"),
  path.join(__dirname, "gcsim/times"),
];
const files = dirs.flatMap((d) =>
  fs.readdirSync(d).map((f) => [f, path.join(d, f)]),
);
const teams = files.map(([f, at]) => {
  const cfg = fs.readFileSync(at, "utf8");
  const names = [...cfg.matchAll(/^([a-z]+)\s+char\s/gm)].map((m) => m[1]);
  return { f, cfg, names, ks: names.map(ours) };
});

function run(jobs) {
  if (!jobs.length) return [];
  const r = spawnSync(BIN, {
    input: jobs.map((j) => JSON.stringify(j)).join("\n"),
    maxBuffer: 1 << 29,
  });
  const out = {};
  for (const l of r.stdout.toString().split("\n"))
    if (l[0] === "{") {
      const o = JSON.parse(l);
      out[o.id] = o;
    }
  return out;
}

const MAIN = {
  er: 0.518,
  "atk%": 0.466,
  "hp%": 0.466,
  "def%": 0.583,
  em: 186.5,
  cr: 0.311,
  cd: 0.622,
  heal: 0.359,
};
const ROLL = {
  cr: 0.0331,
  cd: 0.0662,
  er: 0.0551,
  em: 19.82,
  "atk%": 0.0496,
  "hp%": 0.0496,
  "def%": 0.062,
};
/** Soma os atributos dos artefatos de um personagem no time. */
function statsOf(cfg, name) {
  const s = {};
  for (const m of cfg.matchAll(
    new RegExp(`^${name}\\s+add\\s+stats([^;#\\n]*)`, "gm"),
  ))
    for (const [, k, v, , n] of m[1].matchAll(
      /([a-z]+%?)\s*=\s*([\d.]+)(\s*\*\s*([\d.]+))?/g,
    ))
      s[k] = (s[k] || 0) + +v * (n ? +n : 1);
  return s;
}
const near = (s, k) => (s[k] || 0) >= MAIN[k] * 0.98;
/** Tiara de taxa ou dano e, se `wide`, areia de Recarga ou do atributo dele. */
function mains(s, wide) {
  const swap = (o, a, b) =>
    near(o, a)
      ? { ...o, [a]: o[a] - MAIN[a], [b]: (o[b] || 0) + MAIN[b] }
      : null;
  const circ = [s, swap(s, "cr", "cd"), swap(s, "cd", "cr")].filter(Boolean);
  if (!wide) return circ;
  const scale = ["atk%", "hp%", "def%", "em"].sort(
    (a, b) => (s[b] || 0) / ROLL[b] - (s[a] || 0) / ROLL[a],
  )[0];
  return circ.flatMap((c) =>
    [c, near(c, "er") ? swap(c, "er", scale) : swap(c, scale, "er")].filter(
      Boolean,
    ),
  );
}
/** Passa subatributos de dano para taxa crítica e o contrário. */
const shifts = (s) =>
  [4, -4]
    .map((n) => ({
      ...s,
      cr: (s.cr || 0) + n * ROLL.cr,
      cd: (s.cd || 0) - n * ROLL.cd,
    }))
    .filter((o) => o.cr >= 0 && o.cd >= 0);
const write = (s) =>
  Object.entries(s)
    .map(([k, v]) => `${k}=${+v.toFixed(4)}`)
    .join(" ");

/** Troca arma, set e atributos de um personagem num time. */
function build(t, name, c, { weapon, sets, stats }) {
  let cfg = t.cfg;
  if (weapon) {
    const w = DB.weapons.find((x) => x.k === weapon);
    cfg = line(
      cfg,
      name,
      "weapon",
      `${name} add weapon="${weapon}" refine=${w.r === 5 ? 1 : 5} lvl=90/90${PARAMS[weapon] ? ` +params=[${PARAMS[weapon]}]` : ""};`,
    );
  }
  if (sets)
    cfg = line(
      cfg,
      name,
      "set",
      sets.map(([s, n]) => `${name} add set="${s}" count=${n};`).join("\n"),
    );
  if (stats)
    cfg = line(cfg, name, "stats", `${name} add stats ${write(stats)};`);
  // personagem de 5 estrelas sem constelação; de 4, com todas
  return cfg.replace(new RegExp(`^${name}\\s+char[^;\\n]*;`, "m"), (l) =>
    l.replace(/cons=\d/, `cons=${c.r === 5 ? 0 : 6}`),
  );
}

/**
 * O melhor dano de cada opção num time. Em etapas, para não gastar lutas com o
 * que já se sabe pior: atributos principais, crítico e, no fim, a medida.
 */
function contest(t, k, options, wide, keep = Infinity) {
  const i = t.ks.indexOf(k);
  const name = t.names[i];
  const c = charOf(k);
  const key = t.metric;
  const round = (list, n) => {
    const r = run(
      list.map((x, v) => ({
        id: "" + v,
        cfg: build(t, name, c, { ...x.o, stats: x.s }),
        char: i,
        n,
      })),
    );
    return list
      .map((x, v) => ({ ...x, v: r[v] && !r[v].err ? r[v][key] : 0 }))
      .filter((x) => x.v > 0);
  };
  const best = (list) => {
    const m = new Map();
    for (const x of list)
      if (!m.has(x.o.id) || m.get(x.o.id).v < x.v) m.set(x.o.id, x);
    return [...m.values()].sort((a, b) => b.v - a.v);
  };
  const s = statsOf(t.cfg, name);
  let a = best(
    round(
      options.flatMap((o) => mains(s, wide).map((s) => ({ o, s }))),
      4,
    ),
  ).slice(0, keep);
  a = best([
    ...a,
    ...round(
      a.flatMap((x) => shifts(x.s).map((s) => ({ o: x.o, s }))),
      4,
    ),
  ]);
  return Object.fromEntries(round(a, 30).map((x) => [x.o.id, x.v]));
}

/** O set com que o time vem, no formato das dicas: "15020" ou "15001+15020". */
const setOf = (cfg, name) =>
  [...cfg.matchAll(new RegExp(`^${name}\\s+add\\s+set="?(\\w+)"?`, "gm"))]
    .map((m) => DB.sets.find((s) => good(s.en) === (setAlias[m[1]] || m[1])))
    .map((s) => (s ? s.id : 0))
    .sort()
    .join("+");
/**
 * Só times em que ele joga como os guias mandam: com o set recomendado e, se
 * não houver nenhum assim, com um dos três primeiros. Sem guia, todos.
 */
function usual(list, k, role) {
  const mine = (role ? tipFor(ROLES, TIPS[k], null, k, role) : TIPS[k]) || {};
  const sets = (mine.set || []).map(([ids]) => [...ids].sort().join("+"));
  for (const n of [1, 3]) {
    const some = list.filter((t) =>
      sets.slice(0, n).includes(setOf(t.cfg, t.names[t.ks.indexOf(k)])),
    );
    if (some.length) return Object.assign(some, { known: true });
  }
  return list;
}

const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

// ---------- 1) o que cada time rende como está ----------
const baseFile = path.join(TMP, "times.json");
const base = fs.existsSync(baseFile)
  ? JSON.parse(fs.readFileSync(baseFile))
  : {};
const jobs = [];
for (const t of teams)
  t.names.forEach((n, i) => {
    const b = base[t.f + "|" + t.ks[i]];
    if (t.ks[i] && !(b && (b.err || b.field !== undefined)))
      jobs.push({
        id: t.f + "|" + t.ks[i],
        cfg: build(t, n, charOf(t.ks[i]), {}),
        char: i,
        n: 6,
      });
  });
Object.assign(base, run(jobs));
fs.writeFileSync(baseFile, JSON.stringify(base));

// ---------- 2) armas e sets ----------
const sets4 = DB.sets.filter((s) => (s.r || 5) === 5 && !s.p1);
const TWO = [
  15001, 15002, 15005, 15007, 15008, 15020, 15017, 15016, 15014, 15025, 15026,
  15006, 14001, 15032,
];
const all = [...new Set(teams.flatMap((t) => t.ks).filter(Boolean))].sort();
const only = process.env.SO ? process.env.SO.split(",") : all;
/**
 * Quem é jogado dos dois jeitos (roles.js) tem duas contas: em campo (40% do
 * tempo e 20% do dano do time, no mínimo) e fora de campo (menos de 25%).
 */
const ROLE = {
  on: (t) => t.r.field >= 0.4 && t.r.char / t.r.team >= 0.2,
  off: (t) => t.r.field < 0.25,
};
for (const [k, role] of only.flatMap((k) =>
  (/[>=]/.test(ROLES.of[k]) ? ["on", "off"] : [undefined]).map((r) => [k, r]),
)) {
  const file = path.join(
    TMP,
    k.replace(":", "_") + (role ? "@" + role : "") + ".json",
  );
  const c = charOf(k);
  const all = teams
    .filter((t) => t.ks.includes(k) && t.names.length === 4)
    .map((t) => ({ ...t, r: base[t.f + "|" + k] }))
    .filter((t) => t.r && !t.r.err && t.r.team > 0)
    .sort((x, y) => y.r.team - x.r.team);
  if (!all.length) continue;
  // quem só joga de um jeito não entra nos times em que foi usado do outro
  const fit = all.filter(
    role ? ROLE[role] : (t) => !ROLE[ROLES.of[k] === "on" ? "off" : "on"](t),
  );
  if (role && !fit.length) continue;
  const mine = usual(fit.length ? fit : all, k, role);
  // dano próprio quando ele responde por boa parte do time; senão, o do time
  const share = median(mine.map((t) => t.r.char / t.r.team));
  const metric = share >= 0.2 && !GIVES.includes(k) ? "char" : "team";
  const pick = (
    metric === "char"
      ? mine.filter((t) => t.r.char / t.r.team >= share * 0.75)
      : mine
  ).slice(0, 3);
  // já simulado com os mesmos times
  if (
    fs.existsSync(file) &&
    JSON.parse(fs.readFileSync(file))
      .teams.map((t) => t.f)
      .join() === pick.map((t) => t.f).join()
  )
    continue;
  if (process.env.VER) {
    console.log(
      k,
      mine.length + "/" + all.length,
      metric,
      share.toFixed(2),
      pick
        .map(
          (t) =>
            t.ks.filter((x) => x !== k).join(",") +
            " [" +
            setOf(t.cfg, t.names[t.ks.indexOf(k)]) +
            "]",
        )
        .join(" | "),
    );
    continue;
  }
  const ws = DB.weapons.filter(
    (w) => w.w === c.w && w.r >= 3 && !SKIP.includes(w.k),
  );
  const res = { k, role, metric, share, teams: [] };
  for (const t of pick) {
    t.metric = metric;
    const wp = contest(
      t,
      k,
      ws.map((w) => ({ id: w.k, weapon: w.k })),
      true,
    );
    // os sets são comparados com a melhor arma
    const top = Object.entries(wp).sort((a, b) => b[1] - a[1])[0];
    if (!top) continue;
    const opts = [];
    for (const s of sets4)
      opts.push({ id: "" + s.id, weapon: top[0], sets: [[good(s.en), 4]] });
    for (let i = 0; i < TWO.length; i++)
      for (let j = i + 1; j < TWO.length; j++)
        opts.push({
          id: TWO[i] + "+" + TWO[j],
          weapon: top[0],
          sets: [TWO[i], TWO[j]].map((x) => [
            good(DB.sets.find((s) => s.id === x).en),
            2,
          ]),
        });
    const st = contest(t, k, opts, false, 14);
    res.teams.push({ f: t.f, ks: t.ks, wp, st });
  }
  fs.writeFileSync(file, JSON.stringify(res));
  console.log(
    new Date().toISOString().slice(11, 19),
    k,
    role || "",
    metric,
    share.toFixed(2),
    res.teams.length,
  );
}
console.log("fim");
