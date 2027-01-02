/*
 * Gera data.js a partir da genshin-db (nomes em português, famílias de
 * materiais, domínios e chefes). Rodar depois de cada versão do jogo:
 *   npm i genshin-db@latest && npm run build:data && npm run build:icons
 *
 * Os custos seguem uma tabela fixa (logic.js). Aqui cada personagem e arma é
 * conferido contra essa tabela; se algum fugir dela, o script para.
 */
const fs = require("fs");
const path = require("path");
const g = require("genshin-db");
const L = require("../logic.js");
const exp = require("./exp.json");
// Data de cada versão do jogo; acrescentar a nova antes de gerar
const versions = require("./versions.json");
const versionOf = (x) => {
  if (!versions[x.version]) throw new Error("versão sem data: " + x.version);
  return x.version;
};

const PT = { resultLanguage: "Portuguese", queryLanguages: ["English"] };
const all = (fn) => fn("names", { matchCategories: true });
const goodKey = (s) =>
  s
    .replace(/['’"“”]/g, "")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("")
    .toLowerCase();
const DAYS = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sunday: 0,
};

const byId = {};
for (const name of all(g.materials)) {
  const en = g.materials(name);
  if (en && !byId[en.id]) byId[en.id] = { en, pt: g.materials(name, PT) || en };
}

const mats = {};
const fams = [];
const famByKey = {};
function mat(id, extra) {
  const m = byId[id];
  if (!m) throw new Error("material sem dados: " + id);
  if (!mats[id])
    mats[id] = { n: m.pt.name, k: goodKey(m.en.name), r: m.en.rarity || 1 };
  Object.assign(mats[id], extra);
  return id;
}
function family(type, ids) {
  const key = ids.join();
  if (key in famByKey) return famByKey[key];
  const f = { t: type, ids };
  const top = byId[ids[0]];
  if (type === "book" || type === "wmat") {
    f.days = top.en.daysOfWeek.map((d) => DAYS[d]);
    const dom = domainOf(ids[0]);
    f.dom = dom.name;
    f.place = dom.place;
    f.reg = dom.reg;
  }
  const i = fams.push(f) - 1;
  ids.forEach((id) => {
    if (mats[id] && mats[id].f !== undefined && mats[id].f !== i)
      throw new Error("material em duas famílias: " + mats[id].n);
    mat(id, { f: i });
  });
  return (famByKey[key] = i);
}

const domains = all(g.domains)
  .map((n) => g.domains(n, PT))
  .filter(Boolean);
function domainOf(id) {
  const d = domains
    .filter((x) => x.rewardPreview.some((r) => r.id === id))
    .pop();
  if (!d) throw new Error("sem domínio: " + byId[id].en.name);
  return {
    name: d.name.replace(/\s+[IVX]+$/, "").replace(/^[^:]+:\s*/, ""),
    place: d.entranceName,
    reg: d.regionName,
  };
}

const GEMS = {
  104111: "PYRO",
  104121: "HYDRO",
  104131: "DENDRO",
  104141: "ELECTRO",
  104151: "ANEMO",
  104161: "CRYO",
  104171: "GEO",
};
const enemies = all(g.enemies)
  .map((n) => g.enemies(n, PT))
  .filter((e) => e && e.rewardPreview);
function bossOf(id) {
  const e =
    enemies.find(
      (x) => x.enemyType === "BOSS" && x.rewardPreview.some((r) => r.id === id),
    ) || enemies.find((x) => x.rewardPreview.some((r) => r.id === id));
  return e
    ? {
        boss: e.name,
        bid: e.id,
        el: e.rewardPreview.map((r) => GEMS[r.id]).filter(Boolean),
      }
    : { boss: (byId[id].pt.sources || ["?"])[0], bid: id, el: [] };
}

const pick = (list, i) => list[i].id;
const same = (a, b, what) => {
  if (JSON.stringify(a) !== JSON.stringify(b))
    throw new Error(what + " foge da tabela de custos");
};
const pairs = (list) =>
  list.map((x) => [x.id, x.count]).sort((a, b) => a[0] - b[0]);
const asPairs = (need) =>
  Object.entries(need)
    .map(([id, n]) => [+id, n])
    .sort((a, b) => a[0] - b[0]);

/** Talentos (0 a 2) que ganham +3 na C3 e na C5; null se não ganham. */
function boosts(name) {
  const c = g.constellations(name);
  const t = g.talents(name);
  return ["c3", "c5"].map((k) => {
    const text = c[k].description.replace(/\*\*/g, "");
    if (!/by 3/.test(text)) return null;
    const i = [t.combat1, t.combat2, t.combat3].findIndex((x) =>
      text.includes(x.name.replace(/^Normal Attack: /, "")),
    );
    if (i < 0) throw new Error("constelação sem talento: " + name + " " + k);
    return i;
  });
}
const chars = [];
for (const name of all(g.characters)) {
  const en = g.characters(name);
  const t = g.talents(name);
  if (!t) continue; // Viajante (abaixo) e Manequins
  const pt = g.characters(name, PT) || en;
  const a = en.costs;
  const c = t.costs;
  const ch = {
    id: en.id,
    n: pt.name,
    k: goodKey(en.name),
    en: en.name,
    el: en.elementType.replace("ELEMENT_", ""),
    w: en.weaponType.replace("WEAPON_", ""),
    r: en.rarity,
    gemEl: en.elementType.replace("ELEMENT_", ""),
    gem: family(
      "gem",
      [a.ascend1, a.ascend2, a.ascend4, a.ascend6].map((x) => pick(x, 1)),
    ),
    common: family("common", [
      pick(a.ascend1, 3),
      pick(a.ascend3, 4),
      pick(a.ascend5, 4),
    ]),
    book: family(
      "book",
      [c.lvl2, c.lvl3, c.lvl7].map((x) => pick(x, 1)),
    ),
    local: mat(pick(a.ascend1, 2), {
      t: "local",
      reg: byId[pick(a.ascend1, 2)].pt.typeText,
    }),
    boss: mat(pick(a.ascend2, 2)),
    week: mat(pick(c.lvl7, 3)),
    plus: boosts(name),
  };
  Object.assign(mats[ch.boss], { t: "boss" }, bossOf(ch.boss));
  Object.assign(mats[ch.week], { t: "week" }, bossOf(ch.week));
  mat(pick(c.lvl10, 4), { t: "crown" });
  for (let i = 1; i <= 6; i++)
    same(
      pairs(a["ascend" + i]),
      asPairs(L.ascendCost({ fams }, ch, i)),
      name + " ascensão " + i,
    );
  for (let l = 2; l <= 10; l++)
    same(
      pairs(c["lvl" + l]),
      asPairs(L.talentCost({ fams }, ch, l)),
      name + " talento " + l,
    );
  chars.push(ch);
}

// Viajante: elevação própria (sem chefe) e talentos conforme o elemento
{
  const a = g.characters("Aether").costs;
  const ids = (list, i) => list.map((x) => pick(x, i));
  const ch = {
    id: 10000005,
    twin: 10000007,
    n: "Viajante",
    k: "traveler",
    en: "Traveler",
    el: "ANEMO",
    w: "SWORD_ONE_HAND",
    r: 5,
    gem: family("gem", ids([a.ascend1, a.ascend2, a.ascend4, a.ascend6], 1)),
    local: pick(a.ascend1, 2),
    common: family("common", ids([a.ascend1, a.ascend3, a.ascend5], 3)),
    vars: {},
  };
  for (let i = 1; i <= 6; i++)
    same(
      pairs(a["ascend" + i]),
      asPairs(L.ascendCost({ fams }, ch, i)),
      "Viajante ascensão " + i,
    );
  for (const el of Object.values(GEMS)) {
    const name = `Traveler (${el[0] + el.slice(1).toLowerCase()})`;
    const t = g.talents(name);
    if (!t) continue;
    const c = t.costs;
    const v = {
      // níveis 2, 3 e 4 mostram o rodízio; cada livro é achado pela família
      books: [2, 3, 4].map((l) => {
        const id = pick(c["lvl" + l], 1);
        const f = fams.findIndex((x) => x.t === "book" && x.ids.includes(id));
        if (f < 0) throw new Error("livro sem família: " + id);
        return f;
      }),
      drop: family("common", ids([c.lvl2, c.lvl3, c.lvl7], 2)),
      week: mat(pick(c.lvl7, 3)),
      plus: boosts(name),
    };
    if (c.lvl9[3].count === 1) v.weekOne = true;
    const m = mats[v.week];
    if (!m.t) {
      const b = bossOf(v.week);
      // sem chefe conhecido: item de missão, não gasta resina
      Object.assign(m, b.el.length ? { t: "week", ...b } : { t: "crown" });
    }
    ch.vars[el] = v;
    for (let l = 2; l <= 10; l++)
      same(
        pairs(c["lvl" + l]),
        asPairs(L.talentCost({ fams }, { ...ch, ...v }, l)),
        name + " talento " + l,
      );
  }
  chars.push(ch);
}

/** ATQ e atributo secundário no nível 90, e a passiva com os valores de R1 a R5. */
function weaponInfo(pt) {
  const s = pt.stats(90);
  const o = { atk: Math.round(s.attack) };
  if (pt.mainStatText) {
    o.st = pt.mainStatText;
    // a Proficiência é um número; os outros são porcentagem
    o.sv =
      pt.mainStatType === "FIGHT_PROP_ELEMENT_MASTERY"
        ? String(Math.round(s.specialized))
        : (s.specialized * 100).toFixed(1).replace(".", ",") + "%";
  }
  if (!pt.effectName) return o;
  const refs = [1, 2, 3, 4, 5].map((i) => pt["r" + i]).filter(Boolean);
  o.pn = pt.effectName;
  // Texto com {0}, {1}... e os valores de cada refinamento. Em algumas armas o
  // próprio jogo muda a redação entre eles: aí vão os cinco textos inteiros.
  const flat = (t) => t.replace(/[ \t]+/g, " ").trim();
  const text = flat(pt.effectTemplateRaw.replace(/<[^>]+>/g, ""));
  const same = refs.every(
    (r) =>
      text.replace(/\{(\d+)\}/g, (_, k) => r.values[k]) === flat(r.description),
  );
  if (same) {
    o.pt = text;
    o.pv = (refs[0].values || []).map((_, k) => refs.map((r) => r.values[k]));
  } else o.pt = refs.map((r) => flat(r.description));
  return o;
}
// os chefes semanais dão três itens: os que ninguém usa ainda entram para contar
// no estoque, porque o Solvente troca um pelo outro
for (const id of Object.keys(mats).filter((id) => mats[id].t === "week")) {
  const e = enemies.find((x) => x.id === mats[id].bid);
  for (const r of (e && e.rewardPreview) || []) {
    const m = byId[r.id];
    if (!m || mats[r.id] || m.en.rarity !== 5) continue;
    if (m.en.typeText !== byId[id].en.typeText || GEMS[r.id - (r.id % 10) + 1])
      continue;
    Object.assign(mats[mat(r.id, { t: "week" })], bossOf(r.id));
  }
}
// minérios que o ferreiro transforma em EXP de arma
for (const [id] of L.FORGE) mat(id, { t: "ore" });

const weapons = [];
for (const name of all(g.weapons)) {
  const en = g.weapons(name);
  const pt = g.weapons(name, PT) || en;
  // sobe nas estátuas de Snezhnaya, sem gastar nada (`free`)
  if (en.id === 11521) {
    weapons.push({
      id: en.id,
      n: pt.name,
      k: goodKey(en.name),
      w: en.weaponType.replace("WEAPON_", ""),
      r: en.rarity,
      free: 1,
      ...weaponInfo(pt),
      v: versionOf(en),
    });
    continue;
  }
  if (en.rarity < 3 || !en.costs.ascend1 || en.costs.ascend1.length < 4)
    continue;
  const a = en.costs;
  const w = {
    id: en.id,
    n: pt.name,
    k: goodKey(en.name),
    w: en.weaponType.replace("WEAPON_", ""),
    r: en.rarity,
    wmat: family(
      "wmat",
      [a.ascend1, a.ascend2, a.ascend4, a.ascend6].map((x) => pick(x, 1)),
    ),
    elite: family(
      "elite",
      [a.ascend1, a.ascend3, a.ascend5].map((x) => pick(x, 2)),
    ),
    common: family(
      "common",
      [a.ascend1, a.ascend3, a.ascend5].map((x) => pick(x, 3)),
    ),
  };
  for (let i = 1; i <= 6; i++)
    same(
      pairs(a["ascend" + i]),
      asPairs(L.weaponAscendCost({ fams }, w, i)),
      name + " ascensão " + i,
    );
  weapons.push(Object.assign(w, weaponInfo(pt), { v: versionOf(en) }));
}

// Sets de artefatos de 4 e 5 estrelas (`r: 4` nos que param em 4) e o domínio em que caem (os de chefe não têm).
const relics = domains.filter((d) => d.domainType === "UI_ABYSSUS_RELIC");
const sets = [];
for (const name of all(g.artifacts)) {
  const a = g.artifacts(name, PT);
  const top = a ? Math.max(...a.rarityList) : 0;
  if (top < 4 || !(a.effect4Pc || a.effect1Pc)) continue;
  // as tiaras "Orações" e "Xamã": set de uma peça só
  const one = !a.effect4Pc;
  const d = relics
    .filter((x) => x.rewardPreview.some((r) => r.name === a.name))
    .pop();
  sets.push({
    id: a.id,
    n: a.name,
    en: name,
    v: versionOf(a),
    ...(top < 5 && { r: top }),
    ...(one ? { p1: a.effect1Pc } : { p2: a.effect2Pc, p4: a.effect4Pc }),
    dom: d && d.name.replace(/\s+[IVX]+$/, "").replace(/^[^:]+:\s*/, ""),
    place: d && d.entranceName + ", " + d.regionName,
  });
}

mat(202, { t: "mora" });
mat(113021, { t: "solvent" }); // Solvente dos Sonhos: troca drops do mesmo chefe semanal
[104001, 104002, 104003].forEach((id) => mat(id, { t: "cexp" }));
[104011, 104012, 104013].forEach((id) => mat(id, { t: "wexp" }));

const cmp = (a, b) => a.n.localeCompare(b.n, "pt");
// ---------- Mora de cada conversão 3 para 1 ----------
const recipes = {};
for (const c of g.crafts("names", {
  matchCategories: true,
  verboseCategories: true,
}))
  for (const r of c.recipe)
    if (r.count === 3 && c.recipe.length === 1)
      recipes[r.id + ">" + c.name] = c.moraCost;
for (const f of fams) {
  const cost = f.ids
    .slice(1)
    .map((id, k) => recipes[f.ids[k] + ">" + byId[id].en.name]);
  if (cost.every((n) => n > 0)) f.mora = cost;
}
// a base não traz a receita das gemas do Viajante: vale a das outras gemas, desde
// que todas custem o mesmo
for (const f of fams.filter((x) => !x.mora)) {
  const same = new Set(
    fams.filter((x) => x.t === f.t && x.mora).map((x) => x.mora.join()),
  );
  if (f.t !== "gem" || same.size !== 1)
    throw new Error("conversão sem preço: " + f.ids);
  f.mora = [...same][0].split(",").map(Number);
}

const data = {
  chars: chars.sort(cmp),
  weapons: weapons.sort(cmp),
  fams,
  mats,
  sets: sets.sort(cmp),
  exp,
  versions,
};
fs.writeFileSync(
  path.join(__dirname, "../data.js"),
  "/* Gerado por tools/build-data.js (genshin-db " +
    require("genshin-db/package.json").version +
    "). Não editar à mão. */\n" +
    "(function (d) {\n  if (typeof module !== 'undefined') module.exports = d;\n  else window.GENSHIN = d;\n})(" +
    JSON.stringify(data) +
    ");\n",
);
console.log(
  chars.length,
  "personagens,",
  weapons.length,
  "armas,",
  Object.keys(mats).length,
  "materiais,",
  fams.length,
  "famílias",
);
