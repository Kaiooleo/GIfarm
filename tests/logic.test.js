const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../logic.js");
const DB = require("../data.js");

const char = (k) => DB.chars.find((c) => c.k === k);
const id = (k) => +Object.keys(DB.mats).find((i) => DB.mats[i].k === k);
const plan = (k, extra) => ({ id: char(k).id, ...extra });

test("Keqing 1 a 90 custa os totais conhecidos", () => {
  const c = L.planCost(DB, plan("keqing", { lv: { from: 1, to: 90 } }));
  assert.equal(c.cexp, 8362650);
  assert.equal(c.need[id("corlapis")], 168);
  assert.equal(c.need[id("lightningprism")], 46);
  assert.equal(c.need[L.MORA], 420000 + 1672530);
});

test("um talento de 1 a 10", () => {
  const c = L.planCost(DB, plan("keqing", { tal: [[1, 10]] }));
  assert.equal(c.need[L.MORA], 1652500);
  assert.equal(c.need[id("philosophiesofprosperity")], 38);
  assert.equal(c.need[id("ringofboreas")], 6);
  assert.equal(c.need[L.CROWN], 1);
});

test("nível 80 já elevado não cobra a elevação de novo", () => {
  const a = L.planCost(DB, plan("keqing", { lv: { from: 80, to: 90 } }));
  const b = L.planCost(
    DB,
    plan("keqing", { lv: { from: 80, up: true, to: 90 } }),
  );
  assert.equal(a.need[id("corlapis")], 60);
  assert.equal(b.need[id("corlapis")], undefined);
  assert.equal(a.cexp, b.cexp);
});

test("meta 80 só elevada quando marcada", () => {
  const a = L.planCost(DB, plan("keqing", { lv: { from: 79, to: 80 } }));
  const b = L.planCost(
    DB,
    plan("keqing", { lv: { from: 79, to: 80, toUp: true } }),
  );
  assert.equal(a.need[id("corlapis")], undefined);
  assert.equal(b.need[id("corlapis")], 60);
});

const books = DB.fams[char("keqing").book].ids;
test("sobras viram o nível seguinte, 3 para 1", () => {
  const s = { [books[0]]: 9, [books[1]]: 0 };
  const log = {};
  // 9 verdes → 3 azuis → 1 roxo: 3 × 175 + 550 de Mora, que aqui falta
  assert.deepEqual(L.take(DB, s, { [books[2]]: 2 }, log), {
    [books[2]]: 1,
    [L.MORA]: 1075,
  });
  assert.deepEqual(log.made, { [books[1]]: 3, [books[2]]: 1 });
  assert.equal(s[books[0]], 0);
});

test("a conversão não usa o que o próprio plano precisa", () => {
  const s = { [books[0]]: 5 };
  assert.deepEqual(L.take(DB, s, { [books[0]]: 3, [books[1]]: 1 }), {
    [books[1]]: 1,
  });
  assert.equal(s[books[0]], 2);
});

// Sorteio de verdade, item por item, para conferir a fórmula. Semente fixa.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const roll = (m, rnd) => Math.floor(m) + (rnd() < m % 1 ? 1 : 0);
/** Chance de `n` vezes bastarem, com a conversão 3 para 1 arredondada. */
function chance(lack, src, n, tries = 4000) {
  const rnd = rng(7);
  let ok = 0;
  for (let t = 0; t < tries; t++) {
    const got = lack.map(() => 0);
    for (let i = 0; i < n; i++) {
      src.base.forEach((m, k) => (got[k] += roll(m, rnd)));
      for (let q = roll(src.packs, rnd); q > 0; q--) {
        let x = rnd();
        let k = 0;
        while (k < src.odds.length - 1 && x >= src.odds[k]) x -= src.odds[k++];
        got[k]++;
      }
    }
    let carry = 0;
    ok += lack.every((l, k) => {
      const left = got[k] + carry - l;
      carry = Math.floor(left / 3);
      return left >= 0;
    });
  }
  return ok / tries;
}

test("a fórmula acerta o sorteio simulado", () => {
  const cases = [
    ["book", [0, 0, 38]],
    ["book", [0, 21, 34]],
    ["book", [3, 0, 6]],
    ["wmat", [0, 0, 9, 4]],
    ["wmat", [0, 9, 9, 4]],
    ["bossGem", [0, 9, 9, 6]],
  ];
  for (const [t, lack] of cases) {
    const src = L.SOURCES[t];
    const { runs, safe } = L.runsFor(lack, src);
    const likely = chance(lack, src, runs);
    const sure = chance(lack, src, safe);
    const msg = `${t} ${lack}: ${runs} (${likely}) a ${safe} (${sure})`;
    if (process.env.SHOW) console.log(msg);
    assert.ok(likely > 0.35 && likely < 0.8, msg);
    assert.ok(sure > 0.84, msg);
    // e não exagera: com duas vezes a menos já não seriam 90%
    assert.ok(safe < 3 || chance(lack, src, safe - 2) < 0.9, msg);
  }
});

test("chefe semanal: só um terço serve, e o Solvente troca o resto", () => {
  for (const need of [2, 6, 12]) {
    const { runs, safe } = L.weekRuns(need, 1);
    const sim = (n) => {
      const rnd = rng(11);
      let ok = 0;
      for (let t = 0; t < 4000; t++) {
        let hit = 0;
        let other = 0;
        let solvent = 0;
        for (let i = 0; i < n; i++) {
          for (let q = roll(2.4, rnd); q > 0; q--)
            rnd() < 1 / 3 ? hit++ : other++;
          if (rnd() < 0.33) solvent++;
        }
        ok += hit + Math.min(other, solvent) >= need;
      }
      return ok / 4000;
    };
    const msg = `${need}: ${runs} (${sim(runs)}) a ${safe} (${sim(safe)})`;
    if (process.env.SHOW) console.log("semanal", msg);
    assert.ok(sim(runs) > 0.35 && sim(safe) > 0.84, msg);
  }
});

test("Solvente dos Sonhos em estoque troca drops do mesmo chefe", () => {
  const [ring, tail] = [id("ringofboreas"), id("tailofboreas")];
  const s = { [ring]: 5, [id("dreamsolvent")]: 2 };
  assert.deepEqual(L.take(DB, s, { [tail]: 3 }), { [tail]: 1 });
  assert.equal(s[ring], 3);
});

test("a previsão respeita os dias do domínio e um chefe por semana", () => {
  const acc = {
    plans: [plan("keqing", { tal: [[1, 9]] })],
    stock: {},
    opt: {},
  };
  const each = L.byChar(DB, acc);
  const [f] = L.forecast(DB, acc, each, Date.UTC(2026, 11, 31, 15));
  const week = each[0].jobs.find((j) => j.t === "week");
  assert.ok(f.days[0] > (week.runs - 1) * 7 - 7);
  assert.ok(f.days[1] >= f.days[0]);
  // com resina de sobra, o tempo vem do calendário e não da resina
  assert.ok(f.days[0] > each[0].resin / L.DAY);
});

test("nada a fazer: sem previsão, e o foco em artefatos segura a fila", () => {
  const set = DB.sets.find((s) => s.dom);
  const art = plan("hutao", { art: { s: "farm", set: set.id } });
  const acc = {
    plans: [art, plan("keqing", { tal: [[1, 9]] })],
    stock: {},
    artFocus: art.id,
    opt: {},
  };
  assert.deepEqual(L.forecast(DB, acc, L.byChar(DB, acc)), [null, null]);
});

test("quem vem antes na lista usa o estoque primeiro", () => {
  const p = plan("keqing", { tal: [[1, 2]] });
  const acc = {
    plans: [p, { ...p }],
    stock: {
      [L.MORA]: 12500,
      [books[0]]: 3,
      [DB.fams[char("keqing").common].ids[0]]: 6,
    },
  };
  const [a, b] = L.byChar(DB, acc);
  assert.ok(L.isReady(a));
  assert.equal(b.miss[books[0]], 3);
});

test("resumo soma resina e desconta o estoque", () => {
  const acc = {
    plans: [plan("keqing", { lv: { from: 80, up: true, to: 90 } })],
    stock: {},
  };
  const s = L.summary(DB, acc);
  const by = Object.fromEntries(s.jobs.map((j) => [j.t, j.runs]));
  assert.deepEqual(by, {
    mora: Math.ceil(s.miss[L.MORA] / 60000),
    cexp: Math.ceil(3423125 / 122500),
  });
  acc.stock = { 104003: 1000, [L.MORA]: 1e9 };
  assert.equal(L.summary(DB, acc).resin, 0);
});

test("o dia vira às 4h no servidor", () => {
  // quinta 31/12/2026, 08:59 e 09:00 UTC = 3:59 e 4:00 no servidor America
  assert.equal(L.gameDay("america", Date.UTC(2026, 11, 31, 8, 59)), 3);
  assert.equal(L.gameDay("america", Date.UTC(2026, 11, 31, 9, 0)), 4);
});

test("lê o formato GOOD e ignora o que não é usado", () => {
  const r = L.readGood(DB, {
    format: "GOOD",
    materials: { HerosWit: 10, RingOfBoreas: 13, Carrot: 5, Mora: 7 },
    characters: [
      {
        key: "Keqing",
        level: 80,
        ascension: 6,
        talent: { auto: 1, skill: 6, burst: 8 },
      },
    ],
  });
  assert.equal(r.stock[id("ringofboreas")], 13);
  assert.equal(r.stock[L.MORA], 7);
  assert.equal(r.ignored, 1);
  assert.deepEqual(r.chars[0], {
    id: char("keqing").id,
    lv: 80,
    up: true,
    tal: [1, 6, 8],
  });
  assert.equal(L.readGood(DB, { a: 1 }), null);
});

test("todo material de família aponta para a família certa", () => {
  DB.fams.forEach((f, i) =>
    f.ids.forEach((m) => assert.equal(DB.mats[m].f, i)),
  );
  DB.fams.filter((f) => f.days).forEach((f) => assert.equal(f.days.length, 3));
});

// ---------- Foco e plano do dia ----------
const NOW = Date.UTC(2026, 11, 31, 15); // quinta no servidor America
const kq = () => plan("keqing", { tal: [[1, 9]] });
const db = () => plan("diona", { tal: [[1, 9]] });

test("quem foi posto na frente usa o estoque antes de quem está acima na lista", () => {
  const acc = {
    plans: [db(), kq()],
    stock: { [L.MORA]: 1e5 },
    artFocus: char("keqing").id,
  };
  assert.deepEqual(L.order(acc), [1, 0]);
  const [d, k] = L.byChar(DB, acc);
  assert.ok(k.need[L.MORA] - k.miss[L.MORA] === 1e5);
  assert.equal(d.miss[L.MORA], d.need[L.MORA]);
});

test("progresso vai de 0 a 1 e só fecha com tudo na mão", () => {
  const acc = { plans: [kq()], stock: {} };
  assert.equal(L.byChar(DB, acc)[0].progress, 0);
  acc.stock = Object.assign({}, L.planCost(DB, kq()).need);
  const full = L.byChar(DB, acc)[0];
  assert.equal(full.progress, 1);
  assert.ok(full.ready);
  acc.stock[DB.fams[char("keqing").common].ids[2]]--;
  const almost = L.byChar(DB, acc)[0];
  assert.equal(almost.progress, 0.99);
  assert.ok(!almost.ready);
});

test("o plano do dia cabe na resina do dia, põe o foco primeiro e respeita o dia", () => {
  const acc = {
    plans: [db(), kq()],
    stock: {},
    artFocus: char("keqing").id,
    opt: {},
  };
  const d = L.dayPlan(DB, acc, L.byChar(DB, acc), NOW);
  assert.equal(d.weekday, 4);
  assert.ok(d.tasks.reduce((s, t) => s + t.resin, 0) <= L.DAY);
  // Prosperidade abre segunda e quinta: chefe semanal e livros da Keqing
  assert.deepEqual(
    d.tasks.map((t) => t.t),
    ["week", "book"],
  );
  assert.deepEqual(d.tasks[1].who, [char("keqing").id]);
  const fri = L.dayPlan(DB, acc, L.byChar(DB, acc), NOW + 864e5);
  assert.ok(
    !fri.tasks.some((t) => t.t === "book" && t.who.includes(char("keqing").id)),
  );
});

test("chefe semanal feito não volta na mesma semana, mas volta na seguinte", () => {
  const acc = { plans: [kq()], stock: {}, opt: {} };
  const each = L.byChar(DB, acc);
  const boss = L.dayPlan(DB, acc, each, NOW).tasks[0].bid;
  acc.week = { key: "2026-12-28", done: { [boss]: "2026-12-31" } };
  const has = (t) =>
    L.dayPlan(DB, acc, each, t).tasks.some((x) => x.t === "week");
  assert.ok(has(NOW)); // hoje continua na lista, marcado
  assert.ok(!has(NOW + 864e5));
  assert.ok(has(NOW + 5 * 864e5));
});

test("artefatos na frente da ordem ficam com toda a resina que sobra", () => {
  const set = DB.sets.find((s) => s.dom);
  const p = plan("keqing", { art: { s: "farm", set: set.id } });
  const acc = { plans: [p, db()], stock: {}, artFocus: p.id, opt: {} };
  const d = L.dayPlan(DB, acc, L.byChar(DB, acc), NOW);
  assert.deepEqual(
    d.tasks.map((t) => [t.t, t.resin]),
    [["art", L.DAY]],
  );
  p.art.s = "ok";
  assert.ok(
    !L.dayPlan(DB, acc, L.byChar(DB, acc), NOW).tasks.some(
      (t) => t.t === "art",
    ),
  );
});

test("Viajante muda de livro conforme o nível e o elemento", () => {
  const el = (e, tal) =>
    L.planCost(DB, plan("traveler", { el: e, tal: [tal] })).need;
  const a = el("ANEMO", [1, 4]);
  assert.equal(a[id("teachingsoffreedom")], 3);
  assert.equal(a[id("guidetoresistance")], 2);
  assert.equal(a[id("guidetoballad")], 4);
  const pyro = el("PYRO", [6, 10]);
  assert.equal(pyro[id("thecornerstoneofstarsandflames")], 4);
  assert.equal(el("GEO", [6, 10])[id("tailofboreas")], 6);
  const up = L.planCost(
    DB,
    plan("traveler", { lv: { from: 80, to: 90 } }),
  ).need;
  assert.equal(up[id("brilliantdiamondgemstone")], 6);
  assert.equal(up[id("windwheelaster")], 60);
  assert.ok(!("undefined" in up));
});

test("lê o Viajante do GOOD com o elemento", () => {
  const talent = { auto: 1, skill: 6, burst: 8 };
  const r = L.readGood(DB, {
    format: "GOOD",
    characters: [{ key: "TravelerDendro", level: 80, ascension: 6, talent }],
  });
  assert.equal(r.chars[0].id, char("traveler").id);
  assert.equal(r.chars[0].el, "DENDRO");
});

test("fases: algum dia, upando, artefatos e completo", () => {
  const p = kq();
  const phase = () => L.phase(p, L.byChar(DB, { plans: [p], stock: {} })[0]);
  assert.equal(phase(), "up");
  p.off = true;
  assert.equal(phase(), "later");
  delete p.off;
  p.tal = [[9, 9]];
  assert.equal(phase(), "art");
  p.art = { s: "ok" };
  assert.equal(phase(), "done");
});

test("algum dia não reserva estoque, não soma e não entra no plano do dia", () => {
  const off = Object.assign(db(), { off: true });
  const acc = { plans: [off, kq()], stock: { [L.MORA]: 1e5 }, opt: {} };
  const only = L.summary(DB, { ...acc, plans: [acc.plans[1]] });
  assert.equal(L.summary(DB, acc).resin, only.resin);
  const each = L.byChar(DB, acc);
  assert.equal(each[1].need[L.MORA] - each[1].miss[L.MORA], 1e5);
  assert.ok(each[0].resin > 0); // mesmo assim mostra quanto custaria
  const d = L.dayPlan(DB, acc, each, NOW);
  assert.ok(d.tasks.every((t) => !t.who.includes(off.id)));
});

test("fora do foco, artefatos só recebem o que sobrar de quem está upando", () => {
  const set = DB.sets.find((s) => s.dom);
  const art = plan("hutao", { art: { s: "farm", set: set.id } });
  const acc = { plans: [art, kq()], stock: {}, opt: {} };
  const d = () => L.dayPlan(DB, acc, L.byChar(DB, acc), NOW);
  assert.notEqual(d().tasks[0].t, "art");
  acc.artFocus = art.id;
  assert.deepEqual(
    d().tasks.map((t) => [t.t, t.resin]),
    [["art", L.DAY]],
  );
});

test("Nível de Mundo 9: chefe normal e Lobo do Norte rendem mais", () => {
  const p = plan("keqing", {
    lv: { from: 1, to: 90 },
    tal: [
      [1, 10],
      [1, 10],
    ],
  });
  const jobs = (wl) =>
    Object.fromEntries(
      L.byChar(DB, { plans: [p], stock: {}, opt: { wl } })[0].jobs.map((j) => [
        j.t,
        j,
      ]),
    );
  const [a, b] = [jobs(8), jobs(9)];
  assert.equal(a.boss.runs, Math.ceil(46 / 2.5556));
  assert.equal(b.boss.runs, 15); // 46 / 3,07
  assert.equal(b.boss.safe, 16); // só com os 3 garantidos
  assert.ok(b.week.runs < a.week.runs);
  assert.equal(a.book.runs, b.book.runs);
});

test("GOOD sem talentos (todos 1/1/1) não traz talentos", () => {
  const talent = { auto: 1, skill: 1, burst: 1 };
  const c = (key, level) => ({ key, level, ascension: 6, talent });
  const r = L.readGood(DB, {
    format: "GOOD",
    characters: [c("Skirk", 90), c("Jean", 90)],
  });
  assert.equal(r.talents, false);
  assert.ok(
    r.chars.length === 2 && r.chars.every((x) => !x.tal && x.lv === 90),
  );
});

test("a arma soma seus materiais só quando falta nível", () => {
  const w = DB.weapons.find((x) => x.k === "mistsplitterreforged");
  const need = (from) =>
    L.planCost(
      DB,
      plan("keqing", { wp: { id: w.id, from, up: from > 1, to: 90 } }),
    );
  const all = need(1);
  assert.equal(all.wexp, 9064450);
  assert.equal(all.need[DB.fams[w.wmat].ids[3]], 6);
  assert.equal(all.need[DB.fams[w.elite].ids[2]], 41);
  assert.deepEqual(need(90), { need: {}, cexp: 0, wexp: 0 });
});

const full = (k) =>
  plan(k, {
    lv: { from: 70, to: 90 },
    tal: [[2, 10], [4, 9], null],
    wp: {
      id: DB.weapons.find((w) => w.w === char(k).w && w.r === 4).id,
      from: 60,
      to: 90,
    },
  });
test("as metas somadas dão o que falta ao personagem", () => {
  const p = full("noelle");
  const b = DB.fams[char("noelle").book].ids;
  const acc = { plans: [p], stock: { [b[0]]: 50, [b[1]]: 20, [L.MORA]: 5e5 } };
  const [r] = L.byChar(DB, acc);
  const goals = L.goalsOf(DB, p, r, 8);
  assert.deepEqual(
    goals.map((g) => g.k),
    ["lv", "wp", "t0", "t1"],
  );
  for (const m in r.need) {
    const add = (f) => goals.reduce((s, g) => s + (g[f][m] || 0), 0);
    assert.equal(add("need"), r.need[m]);
    assert.equal(add("miss"), r.miss[m] || 0);
  }
  const resin = goals.reduce((s, g) => s + g.resin, 0);
  assert.ok(Math.abs(resin - r.resin) < 1e-6);
});

test("próximo nível para nos limites do jogo e na meta", () => {
  const o = (from, up, to, toUp) => L.nextLevel({ from, up, to, toUp });
  assert.deepEqual(o(73, false, 90), { n: 80, up: false });
  assert.deepEqual(o(80, false, 90), { n: 80, up: true });
  assert.deepEqual(o(80, true, 90), { n: 90, up: false });
  assert.deepEqual(o(80, true, 85), { n: 85, up: false });
  assert.equal(o(80, false, 80), null);
});

test("a meta anda pelos limites e não fica atrás do atual", () => {
  const o = { from: 73, to: 80 };
  assert.deepEqual(L.moveGoal(o, 1), { n: 80, up: true });
  assert.deepEqual(L.moveGoal(o, -1), { n: 73, up: false });
  assert.deepEqual(L.moveGoal({ from: 80, to: 90 }, 1), { n: 90, up: false });
});

test("subir de um em um gasta o mesmo que subir de uma vez", () => {
  const p = full("noelle");
  const all = L.planCost(DB, p).need;
  const sum = {};
  for (const k of ["lv", "t0", "t1", "wp"])
    for (let s; (s = L.nextStep(p, k)); ) {
      const c = L.planCost(DB, s).need;
      for (const m in c) sum[m] = (sum[m] || 0) + c[m];
      if (k[0] === "t") p.tal[+k[1]][0]++;
      else Object.assign(p[k], { from: s[k].to, up: s[k].toUp });
    }
  // a Mora da EXP é arredondada a cada passo
  assert.ok(Math.abs(sum[L.MORA] - all[L.MORA]) < 10);
  sum[L.MORA] = all[L.MORA];
  assert.deepEqual(sum, all);
});

test("nível anterior passa pelos limites e para no 1", () => {
  const o = (from, up) => L.prevLevel({ from, up });
  assert.deepEqual(o(90, false), { n: 80, up: true });
  assert.deepEqual(o(80, true), { n: 80, up: false });
  assert.deepEqual(o(73, false), { n: 70, up: true });
  assert.deepEqual(o(20, false), { n: 1, up: false });
  assert.equal(o(1, false), null);
});

const ST = require("../stats.js");
const set = (en) => DB.sets.find((s) => s.en === en).id;
test("a ficha da Navia dá os mesmos números do jogo", () => {
  const n = set("Nighttime Whispers in the Echoing Woods");
  const piece = (main, subs) => ({ set: n, lv: 20, main, subs });
  const { total: t } = L.sheet(ST, {
    id: char("navia").id,
    lv: 90,
    wp: { id: DB.weapons.find((w) => w.k === "verdict").id, from: 90 },
    pieces: {
      flower: piece("hp", [
        ["critRate_", 11.3],
        ["critDMG_", 21],
        ["eleMas", 19],
        ["def", 19],
      ]),
      plume: piece("atk", [
        ["hp_", 4.7],
        ["enerRech_", 10.4],
        ["critRate_", 8.9],
        ["critDMG_", 13.2],
      ]),
      sands: piece("atk_", [
        ["critRate_", 10.5],
        ["critDMG_", 28],
        ["def", 16],
        ["hp_", 4.7],
      ]),
      goblet: piece("geo_dmg_", [
        ["def", 44],
        ["critDMG_", 19.4],
        ["enerRech_", 6.5],
        ["critRate_", 8.9],
      ]),
      circlet: piece("critRate_", [
        ["def_", 7.3],
        ["enerRech_", 18.1],
        ["eleMas", 42],
        ["critDMG_", 21],
      ]),
    },
  });
  const near = (k, v, d) =>
    assert.ok(Math.abs(t[k] - v) <= d, `${k}: ${t[k]} em vez de ${v}`);
  near("hp", 18609, 1);
  near("atk", 2205, 1);
  near("def", 930, 1);
  near("eleMas", 61, 1);
  near("critRate_", 0.978, 0.0011);
  near("critDMG_", 1.91, 0.0011);
  near("enerRech_", 1.35, 0.0011);
  near("geo_dmg_", 0.466, 0.0001);
});

test("valor de subatributo: real quando existe, null quando não", () => {
  assert.ok(Math.abs(L.realSub(ST, "hp_", 4.7) - 0.0466) < 1e-4);
  assert.equal(L.realSub(ST, "critRate_", 1.2), null);
});

test("2 + 2 peças soma os dois efeitos; 1 peça não conta", () => {
  const p = (s) => ({ set: s, lv: 20, main: "hp", subs: [] });
  const [a, b, c] = [
    "Golden Troupe",
    "Gladiator's Finale",
    "Archaic Petra",
  ].map(set);
  const on = L.setsOn({
    flower: p(a),
    plume: p(a),
    sands: p(b),
    goblet: p(b),
    circlet: p(c),
  });
  assert.deepEqual(on, [
    [a, 2],
    [b, 2],
  ]);
});

test("no 2 + 2, farma o set que tem menos peças", () => {
  const f = (p, mix = true) => L.farmSet({ art: { set: 1, set2: 2, mix, p } });
  const x = (set) => ({ set });
  assert.equal(f({}), 1);
  assert.equal(f({ flower: x(1), plume: x(1) }), 2);
  assert.equal(f({ flower: x(2), plume: x(2) }), 1);
  assert.equal(f({ flower: x(1), plume: x(1) }, false), 1);
  assert.equal(L.farmSet({}), undefined);
});

const weapon = (k) => DB.weapons.find((w) => w.k === k).id;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} em vez de ${b}`);
const total = (k, wk, more) =>
  L.sheet(ST, {
    id: char(k).id,
    el: char(k).el,
    lv: 90,
    wp: { id: weapon(wk), from: 90 },
    ...more,
  });
test("passivas fixas de personagem, só depois da elevação certa", () => {
  near(total("xingqiu", "harbingerofdawn").total.hydro_dmg_, 0.2);
  assert.equal(
    total("xingqiu", "harbingerofdawn", { lv: 50 }).total.hydro_dmg_,
    undefined,
  );
  near(
    total("sangonomiyakokomi", "thrillingtalesofdragonslayers").total.critRate_,
    -0.95,
  );
});

test("atributo que vira outro: Homa, Recarga da Raiden e o limite do Flins", () => {
  const homa = total("hutao", "staffofhoma");
  near(homa.total.hp, homa.base.hp * 1.2);
  near(homa.total.atk, homa.base.atk + homa.total.hp * 0.008);
  const r = total("raidenshogun", "engulfinglightning");
  const er = r.total.enerRech_ - 1;
  near(r.total.electro_dmg_, er * 0.4);
  near(r.total.atk, r.base.atk * (1 + er * 0.28));
  const f = total("flins", "engulfinglightning");
  near(f.total.eleMas, Math.min(160, f.total.atk * 0.08));
});

test("bônus de todos os elementos entra no do personagem", () => {
  near(total("kamisatoayaka", "mistsplitterreforged").total.cryo_dmg_, 0.12);
});

test("constelações que mudam a ficha", () => {
  const f = (cons) => total("flins", "engulfinglightning", { cons });
  near(f(4).total.atk - f(0).total.atk, f(0).base.atk * 0.2);
  near(f(4).total.eleMas, Math.min(220, f(4).total.atk * 0.1));
  const c = (cons) =>
    total("citlali", "thrillingtalesofdragonslayers", { cons }).total.eleMas;
  near(c(2) - c(1), 125);
});

test("os sets são identificados pelas peças", () => {
  const f = (...sets) =>
    L.detectSets(
      Object.fromEntries(
        sets.map((s, i) => [Object.keys(L.SLOTS)[i], s && { set: s }]),
      ),
    );
  assert.deepEqual(f(1, 1, 1, 1, 2), [1]);
  assert.deepEqual(f(1, 2, 1, 2, 1), [1, 2]);
  assert.deepEqual(f(2, 1, 1, 2, 3), [2, 1]);
  assert.deepEqual(f(1, 1, 1), [1]);
  assert.deepEqual(f(1), [1]);
  assert.equal(f(1, 2), null);
  assert.equal(f(), null);
});

test("regras da peça: principal, repetidos, valores e nível", () => {
  const e = (lv, main, ...subs) =>
    (L.pieceError(ST, { lv, main, subs }) || {}).t;
  assert.equal(e(20, "critRate_", ["critRate_", 3.9]), "main");
  assert.equal(e(20, "hp", ["critRate_", 3.9], ["critRate_", 3.5]), "twice");
  assert.equal(e(20, "hp", ["hp_", 4.7]), undefined); // Vida fixa e % são outras
  assert.equal(e(20, "hp", ["critRate_", 1.2]), "value");
  assert.equal(e(0, "hp", ["critRate_", 7.8]), "high");
  assert.equal(e(4, "hp", ["critRate_", 7.8]), undefined);
  assert.equal(e(20, "hp", ["critRate_", 23.3]), undefined);
  assert.equal(e(20, "hp", ["critRate_", 23.3], ["critDMG_", 46.6]), "total");
  const one = [
    ["critRate_", 3.9],
    ["critDMG_", 7.8],
    ["atk_", 5.8],
    ["def", 23],
  ];
  assert.equal(e(20, "hp", ...one), "few");
  assert.equal(e(0, "hp", ...one), undefined);
});

test("as peças reais da Navia passam nas regras", () => {
  const ok = (main, ...subs) =>
    assert.equal(L.pieceError(ST, { lv: 20, main, subs }), null);
  ok("hp", ["critRate_", 11.3], ["critDMG_", 21], ["eleMas", 19], ["def", 19]);
  ok(
    "atk",
    ["hp_", 4.7],
    ["enerRech_", 10.4],
    ["critRate_", 8.9],
    ["critDMG_", 13.2],
  );
  ok("atk_", ["critRate_", 10.5], ["critDMG_", 28], ["def", 16], ["hp_", 4.7]);
  ok(
    "geo_dmg_",
    ["def", 44],
    ["critDMG_", 19.4],
    ["enerRech_", 6.5],
    ["critRate_", 8.9],
  );
  ok(
    "critRate_",
    ["def_", 7.3],
    ["enerRech_", 18.1],
    ["eleMas", 42],
    ["critDMG_", 21],
  );
});

test("aumentos e qualidade batem com a ficha real da Navia", () => {
  const f = (...subs) => {
    const r = L.rollsOf(ST, { lv: 20, main: "x", subs });
    // o site do print soma só o que serve para ela: crítico e Recarga
    const good = r.filter((x, i) => /crit|enerRech/.test(subs[i][0]));
    return [
      r.map((x) => x.n),
      Math.round(good.reduce((s, x) => s + x.rv, 0) * 100),
    ];
  };
  assert.deepEqual(
    f(["critRate_", 11.3], ["critDMG_", 21], ["eleMas", 19], ["def", 19]),
    [[3, 3, 1, 1], 560],
  );
  assert.deepEqual(
    f(
      ["hp_", 4.7],
      ["enerRech_", 10.4],
      ["critRate_", 8.9],
      ["critDMG_", 13.2],
    ),
    [[1, 2, 3, 2], 560],
  );
  assert.deepEqual(
    f(["critRate_", 10.5], ["critDMG_", 28], ["def", 16], ["hp_", 4.7]),
    [[3, 4, 1, 1], 630],
  );
  assert.deepEqual(
    f(["def", 44], ["critDMG_", 19.4], ["enerRech_", 6.5], ["critRate_", 8.9]),
    [[2, 3, 1, 3], 580],
  );
  assert.deepEqual(
    f(["def_", 7.3], ["enerRech_", 18.1], ["eleMas", 42], ["critDMG_", 21]),
    [[1, 3, 2, 3], 550],
  );
});

test("sugere os valores possíveis mais próximos", () => {
  assert.deepEqual(L.nearSubs(ST, "critRate_", 9.0, 20), [8.9, 9.3]);
  assert.deepEqual(L.nearSubs(ST, "critRate_", 3, 0), [2.7, 3.1]);
});

const EK = require("../enka.js");
const sample = require("./enka.sample.js");
test("lê a vitrine do Enka", () => {
  const { chars, wl } = L.readEnka(DB, EK, sample);
  const [n, t] = chars;
  assert.equal(wl, 9);
  assert.deepEqual(
    [n.id, n.lv, n.up, n.cons, n.tal],
    [10000091, 90, false, 0, [10, 10, 9]],
  );
  assert.deepEqual(n.wp, { id: 12512, n: 90, up: false, ref: 1 });
  assert.equal(n.pieces.flower.lv, 20);
  assert.deepEqual(L.detectSets(n.pieces), [
    set("Nighttime Whispers in the Echoing Woods"),
  ]);
  assert.deepEqual(
    L.rollsOf(ST, n.pieces.sands).map((r) => r.n),
    [3, 4, 1, 1],
  );
  assert.deepEqual(L.panelDiff(DB, ST, n), []);
  for (const s in n.pieces) assert.equal(L.pieceError(ST, n.pieces[s]), null);
  // Viajante: elemento e gêmeo; 80 ainda não elevado; arma sem dados é ignorada
  assert.deepEqual(
    [t.el, t.twin, t.up, t.cons, t.tal, t.wp],
    ["CRYO", "F", false, 3, [1, 6, 8], undefined],
  );
});

test("aponta status diferentes do jogo, e aceita vitrine fechada", () => {
  const [n] = L.readEnka(DB, EK, sample).chars;
  n.panel.atk = 2500;
  assert.equal(L.panelDiff(DB, ST, n)[0][0], "atk");
  assert.deepEqual(L.readEnka(DB, EK, { playerInfo: {} }).chars, []);
  assert.equal(L.readEnka(DB, EK, { format: "GOOD" }), null);
});

test("a soma da tabela de rolls dá o total que o jogo mostra", () => {
  const [n] = L.readEnka(DB, EK, sample).chars;
  const { total: x } = L.sheet(ST, {
    id: n.id,
    el: "GEO",
    lv: 90,
    pieces: n.pieces,
    wp: { id: n.wp.id, from: 90, ref: 1 },
  });
  assert.equal((x.critDMG_ * 100).toFixed(1), "191.0");
  assert.equal((x.critRate_ * 100).toFixed(1), "97.8");
  assert.equal((x.enerRech_ * 100).toFixed(1), "135.0");
  assert.equal(Math.round(x.hp), 18609);
  assert.equal(Math.round(x.atk), 2205);
  assert.equal(Math.round(x.def), 930);
});

test("a Mora da conversão sai do estoque e entra no total", () => {
  assert.ok(DB.fams.every((f) => f.mora.length === f.ids.length - 1));
  const s = { [books[0]]: 9, [L.MORA]: 2000 };
  assert.deepEqual(L.take(DB, s, { [books[2]]: 1 }), {});
  assert.equal(s[L.MORA], 925);

  // talento 6 → 7 da Keqing com os livros um nível abaixo
  const k = char("keqing");
  const p = { id: k.id, tal: [[6, 7], null, null] };
  const need = L.planCost(DB, p).need;
  const stock = Object.assign({}, need);
  const top = books[2];
  stock[books[1]] = 3 * need[top];
  delete stock[top];
  const acc = { plans: [p], stock, opt: { wl: 9 } };
  const extra = 550 * need[top];
  assert.equal(L.summary(DB, acc).miss[L.MORA], extra);
  assert.equal(L.summary(DB, acc).need[L.MORA], need[L.MORA] + extra);
  const [r] = L.byChar(DB, acc);
  assert.equal(r.conv.mora, extra);
  assert.equal(r.ready, false);
  const [g] = L.goalsOf(DB, p, r, 9);
  assert.equal(g.miss[L.MORA], extra);
  assert.equal(g.ready, false);
  stock[L.MORA] += extra;
  assert.equal(L.byChar(DB, acc)[0].ready, true);
});

test("bônus que o jogo soma e o Enka mostra: Viajante, Xiphos, Neblina", () => {
  const w = (k) => DB.weapons.find((x) => x.k === k).id;
  const t = char("traveler").id;
  const a = L.sheet(ST, { id: t, el: "PYRO", lv: 90, pieces: {} });
  assert.equal(Math.round(a.base.hp), 10925);
  assert.equal(Math.round(a.base.atk), 222);
  assert.equal(a.total.eleMas, 15);
  const kazuha = {
    id: char("kaedeharakazuha").id,
    el: "ANEMO",
    lv: 90,
    pieces: {},
    wp: { id: w("xiphosmoonlight"), from: 90, ref: 5 },
  };
  const k = L.sheet(ST, kazuha).total;
  assert.ok(Math.abs(k.enerRech_ - (1 + k.eleMas * 0.00072)) < 1e-9);
  const c = {
    id: char("clorinde").id,
    lv: 90,
    pieces: {},
    wp: { id: w("mistsplitterreforged"), n: 90, ref: 1 },
    panel: { pyro_dmg_: 0.12, electro_dmg_: 0.12, physical_dmg_: 0 },
  };
  assert.deepEqual(L.panelDiff(DB, ST, c), []);
});

test("com arma ou artefato fora do site, não compara com o jogo", () => {
  const read = (fn) => {
    const j = structuredClone(sample);
    fn(j.avatarInfoList[0]);
    return L.readEnka(DB, EK, j).chars[0];
  };
  const wp = read((a) => (a.equipList[5].itemId = 12101)); // espadão inicial
  assert.deepEqual([wp.noWp, wp.wp, wp.panel], [true, undefined, undefined]);
  assert.equal(Object.keys(wp.pieces).length, 5);
  const three = read((a) => (a.equipList[0].flat.rankLevel = 3));
  assert.deepEqual([three.odd, three.panel], [1, undefined]);
  const lv95 = read((a) => (a.propMap[4001].val = "95"));
  assert.deepEqual([lv95.lv, lv95.panel], [90, undefined]);
  assert.deepEqual(L.panelDiff(DB, ST, wp), []);
});

test("peças de 4 estrelas: tabelas, limites e leitura do Enka", () => {
  const instructor = set("Instructor");
  const x = (lv, main, ...subs) => ({ set: instructor, r: 4, lv, main, subs });
  assert.equal(L.mainValue(ST, x(16, "hp")), 3571);
  assert.equal(L.mainValue(ST, x(0, "atk_")), 0.063);
  assert.equal(L.topLevel(4), 16);
  const err = (p) => (L.pieceError(ST, p) || {}).t || null;
  // nasce com 2 ou 3 subatributos; 4 só a partir do +4
  assert.equal(err(x(0, "hp", ["critRate_", 2.8], ["enerRech_", 5.2])), null);
  const four = [
    ["critRate_", 3.1],
    ["critDMG_", 6.2],
    ["atk_", 4.7],
    ["def", 19],
  ];
  assert.equal(err(x(0, "hp", ...four)), "total");
  assert.equal(err(x(4, "hp", ...four)), null);
  // no +16, o máximo num só é 4 aumentos: 4 × 3,11
  assert.equal(L.subRange(ST, "critRate_", 16, 4)[1], 12.4);
  assert.equal(err(x(16, "hp", ["critRate_", 15.6])), "high");
  // RV: um aumento máximo de 4 estrelas vale 80%
  const r = L.rollsOf(ST, x(4, "hp", ...four));
  assert.deepEqual(
    r.map((y) => y.n),
    [1, 1, 1, 1],
  );
  assert.ok(Math.abs(r[0].rv - 0.8) < 1e-9);

  const j = structuredClone(sample);
  const f = j.avatarInfoList[0].equipList[0];
  Object.assign(f.flat, {
    rankLevel: 4,
    icon: `UI_RelicIcon_${instructor}_4`,
    reliquarySubstats: [
      { appendPropId: "FIGHT_PROP_CRITICAL", statValue: 2.8 },
      { appendPropId: "FIGHT_PROP_CHARGE_EFFICIENCY", statValue: 5.2 },
    ],
  });
  Object.assign(f.reliquary, { level: 1, appendPropIdList: [401203, 401234] });
  const p = L.readEnka(DB, EK, j).chars[0].pieces.flower;
  assert.deepEqual([p.set, p.r, p.lv, p.real[0].v], [instructor, 4, 0, 0.028]);
  assert.deepEqual(ST.sets[instructor], ["eleMas", 80]);
});

test("artefatos esperam os materiais de todos, menos os escolhidos como foco", () => {
  const s = DB.sets.find((x) => x.dom);
  const art = plan("hutao", { art: { s: "farm", set: s.id } });
  const acc = { plans: [art, kq(), db()], stock: {}, opt: {} };
  const each = L.byChar(DB, acc);
  assert.equal(L.phase(art, each[0]), "art");
  assert.equal(L.phase(acc.plans[1], each[1]), "up");
  const kinds = () => L.dayPlan(DB, acc, each, NOW).tasks.map((t) => t.t);
  assert.ok(!kinds().slice(0, -1).includes("art"));
  assert.notEqual(kinds()[0], "art");
  acc.artFocus = art.id;
  assert.deepEqual(kinds(), ["art"]);
  // guardado para algum dia, deixa de valer
  art.off = true;
  assert.deepEqual(L.order(acc), [1, 2, 0]);
});

test("plano da semana: hoje igual ao do dia, e o feito não se repete", () => {
  const acc = { plans: [kq(), db()], stock: {}, opt: {} };
  const each = L.byChar(DB, acc);
  const runs = JSON.stringify(each.map((r) => r.jobs.map((j) => j.runs)));
  const week = L.weekPlan(DB, acc, each, NOW, 40);
  assert.deepEqual(week[0], L.dayPlan(DB, acc, each, NOW));
  // não mexe nas fontes de quem chamou
  assert.equal(
    JSON.stringify(each.map((r) => r.jobs.map((j) => j.runs))),
    runs,
  );
  // a soma dos dias dá exatamente as vezes que faltavam
  const sum = {};
  for (const d of week)
    for (const t of d.tasks) sum[t.key] = (sum[t.key] || 0) + t.runs;
  const want = {};
  for (const r of each)
    for (const j of r.jobs) want[j.key] = (want[j.key] || 0) + j.runs;
  for (const k in sum) assert.ok(sum[k] <= want[k], k);
  // termina no mesmo dia que a previsão
  const last = week
    .filter((d) => d.tasks.some((t) => t.who.includes(kq().id)))
    .pop();
  assert.equal(last.date, L.forecast(DB, acc, each, NOW)[0].date[0]);
  // cada chefe uma vez por semana, e no máximo três
  const boss = week.flatMap((d) =>
    d.tasks.filter((t) => t.t === "week").map((t) => d.week + t.key),
  );
  assert.ok(boss.length > 2);
  assert.equal(new Set(boss).size, boss.length);
});

test("leituras: separa o que ganhou, o que gastou no site e o que sumiu", () => {
  const [g, b, p] = books;
  let log = L.snapshot(
    [],
    { [g]: 10, [b]: 5 },
    { [g]: 12, [b]: 5 },
    "2026-12-20",
  );
  assert.deepEqual(
    log.map((x) => x.at),
    ["", "2026-12-20"],
  );
  assert.deepEqual(L.changes(log, 0, 1), {
    gain: { [g]: 2 },
    used: {},
    lost: {},
  });
  // gastou 8 verdes no site (12 → 4); a nova leitura acha 9 verdes e 1 azul
  log = L.snapshot(
    log,
    { [g]: 4, [b]: 5 },
    { [g]: 9, [b]: 1, [p]: 3, 1: 0 },
    "2026-12-28",
  );
  const c = L.changes(log, 1, 2);
  assert.deepEqual(c, {
    gain: { [g]: 5, [p]: 3 },
    used: { [g]: 8 },
    lost: { [b]: 4 },
  });
  assert.equal(log[2].stock[1], undefined);
  // de ponta a ponta, soma as duas partes
  assert.equal(L.changes(log, 0, 2).gain[g], 7);
  // outra leitura no mesmo dia troca a anterior, sem perder o gasto
  log = L.snapshot(
    log,
    { [g]: 9, [b]: 1, [p]: 3 },
    { [g]: 9, [b]: 5, [p]: 3 },
    "2026-12-28",
  );
  assert.equal(log.length, 3);
  assert.deepEqual(L.changes(log, 1, 2).lost, {});
  assert.deepEqual(L.changes(log, 1, 2).used, { [g]: 8 });
  // primeira de todas, sem estoque antes
  assert.equal(L.snapshot([], {}, { [g]: 1 }, "2026-12-20").length, 1);
});

test("dicas: personagens, armas, sets e status existem e o guia tem link", () => {
  const TIPS = require("../tips.js");
  for (const [k, t] of Object.entries(TIPS)) {
    const c = DB.chars.find((x) => x.k === k.split(":")[0]);
    assert.ok(c, k);
    assert.ok(t.src.length && t.src.every((s) => /^https:/.test(s[1])), k);
    assert.equal(t.main.length, 3, k);
    for (const [s, a, b] of t.goal)
      assert.ok(typeof s === "string" && a > 0 && (!b || b > a), k + " " + s);
    for (const [w] of [...t.wp, ...(t.wp2 ? t.wp2.wp : [])]) {
      const x = DB.weapons.find((y) => y.k === w);
      assert.ok(x && x.w === c.w, k + ": " + w);
    }
    for (const [ids] of t.set)
      for (const id of ids)
        assert.ok(
          DB.sets.some((s) => s.id === id),
          k + ": " + id,
        );
    // da melhor para a pior; ou todas com porcentagem, ou nenhuma
    const mid = (x) => (Array.isArray(x) ? (x[0] + x[1]) / 2 : x || 0);
    for (const rows of [
      t.wp.map((x) => mid(x[2])),
      t.set.map((x) => mid(x[1])),
    ])
      assert.ok(rows.every(Boolean) || !rows.some(Boolean), k + ": mistura");
    for (const all of [t.wp, ...(t.wp2 ? [t.wp2.wp] : [])]) {
      const w = all.map((x) => mid(x[2]));
      assert.ok(w.every(Boolean) || !w.some(Boolean), k + ": mistura");
      assert.deepEqual(
        w,
        [...w].sort((a, b) => b - a),
        k + ": ordem",
      );
    }
  }
});

test("simulações: armas e sets existem, do melhor (100) ao pior", () => {
  const SIM = require("../sim.js");
  for (const [k, s] of Object.entries(SIM)) {
    const c = DB.chars.find((x) => x.k === k.split(":")[0]);
    assert.ok(c, k);
    assert.ok(["char", "team"].includes(s.by) && s.teams.length, k);
    for (const list of [s.wp, s.set]) {
      const v = list.map((x) => x[1]);
      assert.equal(v[0], 100, k);
      assert.deepEqual(
        v,
        [...v].sort((a, b) => b - a),
        k,
      );
    }
    for (const [w] of s.wp)
      assert.equal(DB.weapons.find((x) => x.k === w).w, c.w, k + ": " + w);
    for (const [ids] of s.set)
      for (const id of ids)
        assert.ok(
          DB.sets.some((x) => x.id === id),
          k + ": " + id,
        );
  }
});

test("em campo ou fora de campo: a Columbina muda de set", () => {
  const SIM = require("../sim.js");
  const s = SIM.columbina;
  assert.deepEqual([s.role, s.alt.role], ["off", "on"]);
  // Serenata das Estrelas e da Lua fora; Noite da Revelação do Céu em campo
  assert.deepEqual(s.set[0][0], [15043]);
  assert.deepEqual(s.alt.set[0][0], [15041]);
  const R = require("../roles.js");
  for (const [k, x] of Object.entries(SIM)) {
    assert.equal(!!x.role, /[>=]/.test(R.of[k]), k);
    if (x.alt) for (const t of ["wp", "set"]) assert.equal(x.alt[t][0][1], 100);
  }
});

test("jeitos de jogar: todos têm um, e cada um mostra o próprio guia", () => {
  const R = require("../roles.js");
  const TIPS = require("../tips.js");
  const { lv } = require("../talents.js");
  const keys = DB.chars.flatMap((c) =>
    c.vars ? Object.keys(c.vars).map((e) => c.k + ":" + e) : [c.k],
  );
  assert.deepEqual(Object.keys(R.of).sort(), keys.sort());
  for (const [k, is] of Object.entries(R.of)) {
    assert.ok(["on", "off", "on>", "off>", "="].includes(is), k);
    if (R.by[k]) assert.ok(/[>=]/.test(is), k);
    const c = DB.chars.find((x) => x.k === k.split(":")[0]);
    for (const role of ["on", "off"]) {
      const t = L.tipFor(R, TIPS[k], lv[k], k, role);
      assert.ok(!t.main || t.main.length === 3, k);
      for (const [w] of t.wp || [])
        assert.equal((DB.weapons.find((x) => x.k === w) || {}).w, c.w, w);
      for (const [ids] of t.set || [])
        for (const id of ids)
          assert.ok(
            DB.sets.some((s) => s.id === id),
            k,
          );
    }
  }
  const tip = (k, r) => L.tipFor(R, TIPS[k], lv[k], k, r);
  assert.deepEqual(tip("columbina", "off").lv, lv.columbina);
  assert.equal(tip("columbina", "on").lv, null);
  assert.deepEqual(tip("columbina", "on").order, [1, 1, 2]);
  assert.ok(!tip("columbina", "off").set.some(([ids]) => ids[0] === 15041));
  // a nota que só dizia o jeito some; o resto dela fica
  assert.deepEqual(tip("xilonen", "on").set, [[[15038], 0, ""]]);
  assert.equal(tip("lynette", "on").set[0][2], "C6");
  assert.equal(L.roleOf(R, "columbina"), "off");
  assert.equal(L.roleOf(R, "columbina", "on"), "on");
  assert.equal(L.roleOf(R, "neuvillette", "off"), "on");
});

test("subir nível só desconta quando confirmado, com um recibo por nível", () => {
  const c = DB.chars.find((x) => x.k === "ganyu");
  const mk = (from) => ({
    id: c.id,
    lv: { from: 1, to: 1 },
    tal: [
      [1, 1],
      [from, 6],
      [1, 1],
    ],
  });
  const full = () =>
    Object.fromEntries(Object.keys(DB.mats).map((id) => [id, 1e7]));
  const want = full();
  L.takePlan(DB, want, mk(1));
  const p = Object.assign(mk(6), { owe: { t1: [1] } });
  const stock = full();
  L.settle(DB, stock, p, "t1", (q) => q.tal[1][0]);
  assert.deepEqual(stock, want);
  assert.deepEqual(
    p.paid.t1.map((x) => x[0]),
    [2, 3, 4, 5, 6],
  );
  assert.equal(p.owe.t1, undefined);
});

test("minhas armas: entram sozinhas, acompanham o plano e não duplicam", () => {
  const five = DB.weapons.find((w) => w.r === 5).id;
  const four = DB.weapons.find((w) => w.r === 4).id;
  const wp = (id, from, x) => ({ id, from, to: 90, ...x });
  const a = {
    plans: [
      { id: 1, wp: wp(five, 90) },
      { id: 2, wp: wp(five, 90) },
      { id: 3, wp: wp(four, 1) },
      { id: 4, wp: wp(four, 90, { ref: 5 }) },
      { id: 5, wp: wp(four, 90, { ref: 5 }) },
    ],
  };
  L.syncArms(DB, a);
  // a 5 estrelas igual é uma só; a 4 são duas; a do nível 1 é só plano
  assert.equal(a.arms.length, 3);
  assert.equal(a.plans[0].wp.i, a.plans[1].wp.i);
  assert.equal(a.plans[2].wp.i, undefined);
  let was = JSON.parse(JSON.stringify(a));
  a.plans[0].wp.ref = 2;
  L.syncArms(DB, a, was);
  assert.equal(a.plans[1].wp.ref, 2);
  // tirar do personagem não perde a arma; pôr de novo usa a mesma
  was = JSON.parse(JSON.stringify(a));
  delete a.plans[3].wp;
  L.syncArms(DB, a, was);
  assert.equal(a.arms.length, 3);
  was = JSON.parse(JSON.stringify(a));
  a.plans[3].wp = wp(four, 90, { ref: 5 });
  L.syncArms(DB, a, was);
  assert.equal(a.arms.length, 3);
  // mudar a arma no estoque muda quem usa
  was = JSON.parse(JSON.stringify(a));
  a.arms.find((m) => m.i === a.plans[0].wp.i).n = 80;
  L.syncArms(DB, a, was);
  assert.equal(a.plans[0].wp.from, 80);
  assert.equal(a.plans[1].wp.from, 80);
});

test("prints do inventário: junta linhas repetidas e atualiza as armas", () => {
  const row = (r, ids) => ids.map((id) => ({ id, n: 90, ref: 1, row: r }));
  const [A, B, C, D] = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
    [7, 7, 7],
  ];
  const one = [...row(0, A), ...row(1, B)];
  const two = [...row(-1, B), ...row(0, C)];
  assert.equal(L.joinShots([one, two]).length, 9);
  assert.equal(L.joinShots([two, one]).length, 9);
  assert.equal(L.joinShots([one, one]).length, 6);
  // linha de armas repetidas não serve de prova
  const x = [...row(0, A), ...row(1, D)];
  const y = [...row(0, D), ...row(1, C)];
  assert.equal(L.joinShots([x, y]).length, 12);

  const [x1, x2, x3] = DB.weapons.filter((w) => w.r === 4).map((w) => w.id);
  const fresh = () => ({
    plans: [{ id: 1, wp: { id: x1, i: 2 } }],
    arms: [
      { i: 1, id: x1, ref: 1, n: 40 },
      { i: 2, id: x1, ref: 1, n: 80, up: true },
      { i: 3, id: x2, ref: 5, n: 90 },
    ],
  });
  let a = fresh();
  const top = { id: x1, ref: 1, n: 90 };
  const list = [top, { id: x2, ref: 5, n: 90 }, { id: x3, ref: 1, n: 20 }];
  // a que alguém usa é a que subiu
  assert.deepEqual(L.takeArms(DB, a, list), {
    added: 1,
    changed: 1,
    same: 1,
    rest: [1],
  });
  assert.deepEqual(a.arms[1], { i: 2, id: x1, ref: 1, n: 90 });
  assert.deepEqual(a.arms[3], { i: 4, id: x3, ref: 1, n: 20 });
  // sem prints do resto, a antiga pode só não ter aparecido
  a = fresh();
  assert.equal(L.takeArms(DB, a, [top]).added, 1);
  assert.equal(a.arms[1].n, 80);
  // e uma cópia mais baixa não rebaixa a que existe
  a = fresh();
  assert.equal(L.takeArms(DB, a, [{ id: x1, ref: 4, n: 1 }]).added, 1);
  assert.equal(a.arms[0].n, 40);
});

test("prints de materiais: um de cada, e o que não foi lido fica", () => {
  const list = L.joinMats([
    { id: 1, n: 5, why: [] },
    { id: 2, n: 7, why: [] },
    { id: 1, n: 5, why: [] },
    { id: 2, n: 8, why: [] },
  ]);
  assert.deepEqual(
    list.map((x) => [x.id, x.n, x.why.length]),
    [
      [1, 5, 0],
      [2, 8, 1],
    ],
  );
  const a = { stock: { 1: 5, 2: 1, 3: 9 }, log: [], plans: [{ owe: {} }] };
  assert.deepEqual(L.takeMats(a, list, "2027-01-02"), { changed: 1, same: 1 });
  assert.deepEqual(a.stock, { 1: 5, 2: 8, 3: 9 });
  assert.equal(a.log.at(-1).at, "2027-01-02");
  assert.equal(a.plans[0].owe, undefined);
});

test("armas que sobram: saem, e quem usava passa para a igual", () => {
  const [x1, x2] = DB.weapons.filter((w) => w.r === 4).map((w) => w.id);
  const a = {
    plans: [
      { id: 1, wp: { id: x1, i: 1, from: 90, to: 90, ref: 5 } },
      { id: 2, wp: { id: x2, i: 2, from: 70, to: 90, ref: 1 } },
    ],
    arms: [
      { i: 1, id: x1, ref: 5, n: 90 },
      { i: 2, id: x2, ref: 1, n: 70 },
    ],
  };
  // no jogo ela está no 80: entra outra, e a do 90 sobra
  const { rest } = L.takeArms(DB, a, [{ id: x1, ref: 5, n: 80 }]);
  assert.deepEqual(rest, [1, 2]);
  L.dropArms(a, rest);
  assert.deepEqual(a.arms, [{ i: 3, id: x1, ref: 5, n: 80 }]);
  assert.deepEqual(a.plans[0].wp, { id: x1, i: 3, from: 80, to: 90, ref: 5 });
  assert.deepEqual(a.plans[1].wp, { id: x2, from: 1, to: 90, ref: 1 });
  // linha repetida com uma carta lida diferente continua sendo a mesma
  const row = (r, n) =>
    [...Array(10).keys()].map((k) => ({ id: k, n, ref: 1, row: r }));
  const two = row(0, 90);
  two[3] = { ...two[3], n: 9 };
  assert.equal(L.joinShots([row(1, 90), [...two, ...row(1, 20)]]).length, 20);
});

test("arma que sobe sem gastar nada não pede farm", () => {
  const w = DB.weapons.find((x) => x.free);
  const p = { id: DB.chars[0].id, wp: { id: w.id, from: 1, to: 90 } };
  assert.deepEqual(L.planCost(DB, p), { need: {}, cexp: 0, wexp: 0 });
});

test("trocar de arma: as duas personagens trocam", () => {
  const A = { id: 11, i: 1, from: 90, to: 90, ref: 1 };
  const B = { id: 12, i: 2, from: 50, to: 80, ref: 5 };
  const a = {
    plans: [
      { id: 1, wp: { ...A }, owe: { wp: [1] } },
      { id: 2, wp: { ...B }, paid: { wp: [] } },
      { id: 3, wp: { id: 13, from: 1, to: 90 } },
    ],
  };
  assert.deepEqual(L.swapArm(a, 2, 1), { id: 1, wp: B });
  assert.deepEqual([a.plans[0].wp, a.plans[1].wp], [B, A]);
  assert.equal(a.plans[0].owe.wp, undefined);
  // a arma só planejada não existe para dar em troca
  assert.deepEqual(L.swapArm(a, 3, 1), { id: 2, wp: null });
  assert.deepEqual(a.plans[2].wp, A);
  assert.equal(a.plans[1].wp, undefined);
  assert.equal(L.swapArm(a, 3, 9), null);
});

test("progresso: um retrato por dia, com as metas de hoje", () => {
  const c = DB.chars.find((x) => x.k === "ganyu");
  const a = {
    plans: [
      {
        id: c.id,
        lv: { from: 80, to: 90 },
        tal: [
          [1, 1],
          [8, 10],
          [6, 6],
        ],
      },
    ],
    stock: {},
    log: [],
    opt: { wl: 8 },
  };
  assert.equal(L.progressOf(DB, a, "2027-01-01"), null);
  assert.ok(L.markDay(a, "2027-01-01"));
  assert.ok(!L.markDay(a, "2027-01-01"));
  a.day = { key: "2027-01-01", done: [], resin: 120 };
  // mudar só a meta não é progresso
  a.plans[0].tal[2][1] = 9;
  let x = L.progressOf(DB, a, "2027-01-01");
  assert.deepEqual([x.rows.length, x.resin, x.spent], [0, 0, 120]);
  a.plans[0].tal[1][0] = 9;
  L.markDay(a, "2027-01-02");
  a.day = { key: "2027-01-02", done: [], resin: 40 };
  x = L.progressOf(DB, a, "2026-12-30");
  assert.equal(x.since, "2027-01-01");
  assert.deepEqual(x.rows[0].ups, [["t1", 8, 9]]);
  assert.ok(x.resin > 0);
  assert.equal(x.spent, 160);
  assert.equal(L.progressOf(DB, a, "2027-01-02").rows.length, 0);
  assert.equal(L.progressOf(DB, a, "2027-01-02").spent, 40);
  // guarda só os últimos dias, sem perder o estoque do primeiro
  a.stock = { 202: 5 };
  for (let n = 3; n < 45; n++) L.markDay(a, L.addDays("2027-01-01", n));
  assert.equal(a.hist.length, 31);
  assert.deepEqual(a.hist[0].stock, { 202: 5 });
  assert.equal(a.hist[1].stock, undefined);
});

test("minérios do ferreiro viram EXP de arma", () => {
  const w = DB.weapons.find((x) => x.r === 5);
  const p = { id: DB.chars[0].id, wp: { id: w.id, from: 1, to: 20 } };
  const plan = (stock) => {
    const r = L.takePlan(DB, stock, p);
    return { r, stock };
  };
  const exp = plan({}).r.wexp;
  assert.ok(exp > 0);
  // cristal primeiro, só o bastante; a Mora da forja também sai do estoque
  const n = Math.ceil(exp / 10000);
  const { r, stock } = plan({ 101003: 1000, 101001: 1000, 202: 1e7 });
  assert.equal(r.wexp, 0);
  assert.deepEqual(r.conv.forge, [[101003, n * 4, 104013, n]]);
  assert.equal(stock[101003], 1000 - n * 4);
  assert.equal(stock[101001], 1000);
  assert.ok(r.conv.mora >= n * 50);
  // o minério pronto vem antes da forja
  const ore = plan({ 104013: 1000, 101003: 1000 });
  assert.deepEqual(ore.r.conv.forge, []);
  // mais de um dia de forja: a EXP conta, mas ainda não dá para upar
  const big = { ...p, wp: { id: w.id, from: 1, to: 90 } };
  const stock2 = Object.fromEntries(
    Object.keys(DB.mats).map((id) => [id, 1e6]),
  );
  for (const id of [104011, 104012, 104013]) stock2[id] = 0;
  const acc = { plans: [big], stock: stock2, opt: { wl: 8 } };
  const [x] = L.byChar(DB, acc);
  assert.equal(x.wexp, 0);
  assert.ok(x.conv.forged > L.FORGE_DAY);
  assert.equal(x.ready, false);
});

test("recomendação do site: só no que o guia não diz, e bate com os guias", () => {
  const R = require("../roles.js");
  const TIPS = require("../tips.js");
  const SIM = require("../sim.js");
  const { lv } = require("../talents.js");
  const rec = (k, r) => (SIM[k].role === r ? SIM[k] : SIM[k].alt).rec;
  const tip = (k, r) => L.tipFor(R, TIPS[k], lv[k], k, r);
  // mesma ordem de talentos dos guias, medida sem olhar para eles
  for (const [k, r] of [
    ["nahida", "on"],
    ["venti", "on"],
    ["raidenshogun", "off"],
  ])
    assert.deepEqual(rec(k, r).order, tip(k, r).order, k);
  const g = L.fillTip(tip("ganyu", "off"), rec("ganyu", "off"));
  assert.ok(g.est.includes("order") && g.est.includes("goal"));
  assert.equal(g.goal[0][0], "enerRech_");
  const c = L.fillTip(tip("columbina", "on"), rec("columbina", "on"));
  assert.deepEqual(c.est, []);
});

test("talentos recomendados: personagem existe e níveis de 1 a 10", () => {
  const { lv, src } = require("../talents.js");
  assert.match(src[1], /^https:/);
  for (const [k, t] of Object.entries(lv)) {
    const [name, el] = k.split(":");
    const c = DB.chars.find((x) => x.k === name);
    assert.ok(c && (el ? c.vars[el] : !c.vars), k);
    assert.ok(t.length === 3 && t.every((n) => n >= 1 && n <= 10), k);
  }
});

test("conta com os artefatos: troca só o personagem e junta os times", () => {
  const C = require("../calc/calc.js");
  const T = require("../calc/teams.json");
  const SIM = require("../sim.js");
  const keys = Object.entries(SIM).flatMap(([k, s]) =>
    s.alt ? [k, `${k}@${s.alt.role}`] : [k],
  );
  assert.deepEqual(Object.keys(T.by).sort(), keys.sort());
  for (const { teams } of Object.values(T.by))
    for (const [f, name] of teams)
      assert.match(T.teams[f], new RegExp(`^${name}\\s+char\\s`, "m"));
  const cfg =
    'navia char lvl=90/90 cons=0 talent=9,9,9;\nnavia add weapon="x" refine=1;\nnavia add set="y" count=4;\nnavia add stats hp=1;\nnavia add stats cr=0.1;\nbennett add stats hp=1;\n';
  const out = C.build(cfg, "navia", {
    cons: 2,
    tal: [1, 9, 10],
    weapon: "serpentspine",
    ref: 3,
    sets: [["goldentroupe", 4]],
    stats: { critRate_: 0.311, geo_dmg_: 0.466, atk: 311 },
  });
  assert.equal(
    out,
    'navia char lvl=90/90 cons=2 talent=1,9,10;\nnavia add weapon="serpentspine" refine=3 lvl=90/90 +params=[stacks=5];\nnavia add set="goldentroupe" count=4;\nnavia add stats cr=0.311 geo%=0.466 atk=311;\nbennett add stats hp=1;\n',
  );
  const rows = [
    { a: 100, b: 50 },
    { a: 10, b: 8 },
    { a: 10, b: 9, c: 1 },
  ];
  assert.deepEqual(C.rank(rows, "b"), [
    ["a", 100],
    ["b", 80],
  ]);
});

const TIPS_ = require("../tips.js");
const mate = (k, cons = 0, wp = 0) => {
  const c = DB.chars.find((x) => x.k === k);
  return { k, el: c.el, cons, wp: wp && DB.weapons.find((w) => w.k === wp).id };
};
const erOf = (k, ...team) => {
  const all = team.map((x) => mate(...[x].flat()));
  const me = all.find((x) => x.k === k);
  const hit = L.goalFor(DB, TIPS_[k].goal, "enerRech_", me, all);
  return [hit.goal[1], hit.sure];
};
test("a meta de Recarga muda com o time", () => {
  assert.deepEqual(erOf("bennett", "bennett", "xiangling", "xingqiu"), [
    150,
    true,
  ]);
  assert.deepEqual(erOf("bennett", "bennett", "xingqiu", "sucrose"), [
    220,
    true,
  ]);
  assert.deepEqual(erOf("furina", "furina", "yelan", "hutao"), [140, true]);
  assert.deepEqual(erOf("diluc", ["diluc", 1], "bennett", "xingqiu"), [
    100,
    true,
  ]);
});
test("só a constelação e os talentos mudam em quem não tem o build", () => {
  const CALC = require("../calc/calc.js");
  const all = require("../calc/all.json");
  const ready = require("../calc/ready.js");
  for (const [key] of ready) {
    const { cfg, names, ks } = all[key];
    assert.equal(names.length, 4, key);
    assert.deepEqual([...ks].sort().join(), key);
    assert.equal((cfg.match(/^\s*target\s/gm) || []).length, 1, key);
  }
  const { cfg, names } = all[ready[0][0]];
  const out = CALC.build(cfg, names[0], { cons: 2, tal: [1, 9, 9] });
  assert.match(out, /cons=2/);
  assert.equal(
    (out.match(/add weapon/g) || []).length,
    (cfg.match(/add weapon/g) || []).length,
  );
});

test("ressonâncias, passivas e sets mudam a meta de Taxa Crítica", () => {
  const who = (k, x) => ({ ...mate(k), crit: 0.5, ...x });
  const goal = (n, team) => L.critGoal(n, team[0], L.teamBonus(team[0], team));
  const [skirk, escoffier, furina, shenhe] = [
    "skirk",
    "escoffier",
    "furina",
    "shenhe",
  ].map((k) => who(k));
  assert.deepEqual(L.resonances([skirk, escoffier, furina]), []);
  assert.deepEqual(L.resonances([skirk, escoffier, furina, shenhe]), ["CRYO"]);
  assert.deepEqual(
    L.resonances(["skirk", "furina", "bennett", "nahida"].map((k) => who(k))),
    ["ALL"],
  );
  // o guia de quem é Cryo já conta com a ressonância; o da Furina não
  assert.equal(goal(80, [skirk, escoffier, furina, shenhe]), 80);
  assert.equal(goal(60, [furina, skirk, escoffier, shenhe]), 45);
  // Herói Invernal em Congelamento: 40% do set e 15% da ressonância
  const cold = who("skirk", { set: 14001 });
  assert.equal(goal(80, [cold, escoffier, furina, shenhe]), 45);
  // a Rosaria divide 15% da Taxa Crítica dela
  const rosaria = who("rosaria", { crit: 0.8 });
  assert.equal(goal(80, [skirk, rosaria, furina, escoffier]), 68);
});

test("uma luta de chefe semanal serve a mais de um personagem", () => {
  // dois personagens, mesmo chefe, materiais diferentes
  const by = {};
  let pair = null;
  for (const c of DB.chars) {
    if (!c.week || c.weekOne) continue;
    const { bid } = DB.mats[c.week];
    by[bid] = by[bid] || c;
    if (by[bid].week !== c.week) pair = pair || [by[bid].k, c.k];
  }
  const goals = {
    tal: [
      [1, 9],
      [1, 9],
      [1, 9],
    ],
  };
  const days = (...names) => {
    const acc = { plans: names.map((k) => plan(k, goals)), stock: {}, opt: {} };
    const each = L.byChar(DB, acc);
    const now = Date.UTC(2026, 11, 28, 15);
    const f = L.forecast(DB, acc, each, now);
    const tasks = L.weekPlan(DB, acc, each, now, 7).flatMap((d) => d.tasks);
    return { f, each, week: tasks.find((t) => t.t === "week") };
  };
  const two = days(...pair);
  const runs = two.each.map((r) => r.jobs.find((j) => j.t === "week").runs);
  const need = two.each.map(
    (r, i) => r.miss[DB.chars.find((c) => c.k === pair[i]).week],
  );
  // o segundo termina antes do que se cada um lutasse só para si
  const weeks = two.f[1].days[0] / 7;
  assert.ok(weeks < runs[0] + runs[1] - 2, `${weeks} de ${runs}`);
  assert.deepEqual(two.week.who.length, 2);
  // sorteio: uma luta por semana; o Solvente vai primeiro para o da frente
  const rnd = rng(5);
  let total = 0;
  for (let t = 0; t < 3000; t++) {
    const got = [0, 0, 0];
    let solvent = 0;
    for (let w = 1; ; w++) {
      for (let q = roll(2.4, rnd); q > 0; q--) got[Math.floor(rnd() * 3)]++;
      if (rnd() < 0.33) solvent++;
      const lack = [0, 1].map((k) => Math.max(0, need[k] - got[k]));
      const spare =
        got[2] + [0, 1].reduce((s, k) => s + Math.max(0, got[k] - need[k]), 0);
      if (lack[0] + lack[1] <= Math.min(solvent, spare)) {
        total += w;
        break;
      }
    }
  }
  const real = total / 3000;
  if (process.env.SHOW) console.log("dois no chefe", { runs, weeks, real });
  assert.ok(Math.abs(weeks - real) < 2, `${weeks} contra ${real}`);
});
