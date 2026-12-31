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
  assert.deepEqual(L.take(DB, s, { [books[2]]: 2 }), { [books[2]]: 1 });
  assert.equal(s[books[0]], 0);
});

test("a conversão não usa o que o próprio plano precisa", () => {
  const s = { [books[0]]: 5 };
  assert.deepEqual(L.take(DB, s, { [books[0]]: 3, [books[1]]: 1 }), {
    [books[1]]: 1,
  });
  assert.equal(s[books[0]], 2);
});

test("vezes no domínio cobrem a falta com a média", () => {
  assert.equal(L.runsFor([0, 0, 0], L.DROPS.book), 0);
  assert.equal(L.runsFor([22, 0, 0], L.DROPS.book), 10);
  const n = L.runsFor([0, 0, 38], L.DROPS.book);
  const purple = 0.22 + 1.98 / 3 + 2.2 / 9;
  assert.equal(n, Math.ceil(38 / purple));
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

test("o foco usa o estoque antes de quem está acima na lista", () => {
  const acc = {
    plans: [db(), kq()],
    stock: { [L.MORA]: 1e5 },
    focus: [char("keqing").id],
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
    focus: [char("keqing").id],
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

test("artefatos ficam com a resina que sobra do próprio personagem", () => {
  const set = DB.sets.find((s) => s.dom);
  const p = plan("keqing", { art: { s: "farm", set: set.id } });
  const acc = { plans: [p, db()], stock: {}, focus: [p.id], opt: {} };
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
  acc.focus = [art.id];
  assert.deepEqual(
    d().tasks.map((t) => [t.t, t.resin]),
    [["art", L.DAY]],
  );
});
