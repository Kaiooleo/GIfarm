/*
 * Regras e cálculos, sem tela. Usado pelo site, pelos testes e pelo gerador
 * de dados. "DB" é o conteúdo de data.js; "need" e "stock" são { id: quantidade }.
 */
(function (root, make) {
  if (typeof module !== "undefined") module.exports = make();
  else root.Farm = make();
})(typeof self !== "undefined" ? self : this, function () {
  const MORA = 202;
  const CROWN = 104319;
  const SOLVENT_ID = 113021;
  const CEXP = [
    [104003, 20000],
    [104002, 5000],
    [104001, 1000],
  ];
  const WEXP = [
    [104013, 10000],
    [104012, 2000],
    [104011, 400],
  ];
  /*
   * Forja do ferreiro: [minério, quantos, o que vira, Mora]. Receitas da wiki
   * (Forging). O Pedaço de Cristal Mágico fica fora: a receita dele gasta resina.
   */
  const FORGE = [
    [101003, 4, 104013, 50],
    [101008, 4, 104013, 50],
    [101009, 4, 104013, 50],
    [101010, 4, 104013, 50],
    [101002, 3, 104012, 10],
    [101006, 3, 104012, 10],
    [101001, 2, 104011, 5],
  ];
  const FORGE_DAY = 400000; // EXP de arma que dá para forjar por dia
  const CAPS = [20, 40, 50, 60, 70, 80]; // níveis em que se eleva
  const DAY = 200; // resina por dia usada nas contas (a regeneração natural é 180)

  // ---------- Tabelas de custo ----------
  // Personagem: [mora, [pedra, n], chefe, especialidade, [drop, n]]
  const ASC = [
    [20000, [0, 1], 0, 3, [0, 3]],
    [40000, [1, 3], 2, 10, [0, 15]],
    [60000, [1, 6], 4, 20, [1, 12]],
    [80000, [2, 3], 8, 30, [1, 18]],
    [100000, [2, 6], 12, 45, [2, 12]],
    [120000, [3, 6], 20, 60, [2, 24]],
  ];
  // Talento 2 a 10: [mora, [livro, n], [drop, n], semanal, coroa]
  const TAL = [
    [12500, [0, 3], [0, 6], 0, 0],
    [17500, [1, 2], [1, 3], 0, 0],
    [25000, [1, 4], [1, 4], 0, 0],
    [30000, [1, 6], [1, 6], 0, 0],
    [37500, [1, 9], [1, 9], 0, 0],
    [120000, [2, 4], [2, 4], 1, 0],
    [260000, [2, 6], [2, 6], 1, 0],
    [450000, [2, 12], [2, 9], 2, 0],
    [700000, [2, 16], [2, 12], 2, 1],
  ];
  // Arma, por raridade: [mora, material, elite, comum]
  const WTIER = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 1],
    [2, 1, 1],
    [2, 2, 2],
    [3, 2, 2],
  ];
  const WASC = {
    3: [
      [5000, 2, 2, 1],
      [10000, 2, 8, 5],
      [15000, 4, 4, 4],
      [20000, 2, 8, 6],
      [25000, 4, 6, 4],
      [30000, 3, 12, 8],
    ],
    4: [
      [5000, 3, 3, 2],
      [15000, 3, 12, 8],
      [20000, 6, 6, 6],
      [30000, 3, 12, 9],
      [35000, 6, 9, 6],
      [45000, 4, 18, 12],
    ],
    5: [
      [10000, 5, 5, 3],
      [20000, 5, 18, 12],
      [30000, 9, 9, 9],
      [45000, 5, 18, 14],
      [55000, 9, 14, 9],
      [65000, 6, 27, 18],
    ],
  };

  const add = (o, id, n) => {
    if (n) o[id] = (o[id] || 0) + n;
    return o;
  };
  const merge = (o, x) => {
    for (const id in x) add(o, id, x[id]);
    return o;
  };

  /**
   * O personagem de um plano. O Viajante tem os materiais de talento conforme o
   * elemento (`p.el`): três livros que se revezam por nível e outro drop comum.
   */
  function charOf(DB, p) {
    const ch = DB.chars.find((c) => c.id === p.id);
    if (!ch || !ch.vars) return ch;
    const el = ch.vars[p.el] ? p.el : ch.el;
    return Object.assign({}, ch, ch.vars[el], { el });
  }
  function ascendCost(DB, ch, i) {
    const [mora, gem, boss, local, drop] = ASC[i - 1];
    const o = {};
    add(o, MORA, mora);
    add(o, DB.fams[ch.gem].ids[gem[0]], gem[1]);
    if (ch.boss) add(o, ch.boss, boss);
    add(o, ch.local, local);
    return add(o, DB.fams[ch.common].ids[drop[0]], drop[1]);
  }
  function talentCost(DB, ch, level) {
    const [mora, book, drop, week, crown] = TAL[level - 2];
    const o = {};
    add(o, MORA, mora);
    add(
      o,
      DB.fams[ch.books ? ch.books[(level - 2) % 3] : ch.book].ids[book[0]],
      book[1],
    );
    add(o, DB.fams[ch.drop ?? ch.common].ids[drop[0]], drop[1]);
    add(o, ch.week, ch.weekOne ? Math.min(week, 1) : week);
    return add(o, CROWN, crown);
  }
  function weaponAscendCost(DB, w, i) {
    const [mora, a, b, c] = WASC[w.r][i - 1];
    const t = WTIER[i - 1];
    const o = {};
    add(o, MORA, mora);
    add(o, DB.fams[w.wmat].ids[t[0]], a);
    add(o, DB.fams[w.elite].ids[t[1]], b);
    return add(o, DB.fams[w.common].ids[t[2]], c);
  }

  // ---------- Necessidade ----------
  /** Quantas elevações um nível já tem. `up`: já elevou no nível-limite. */
  const ascensions = (lv, up) =>
    CAPS.filter((c) => c < lv || (c === lv && up)).length;

  /** Custo de um item do plano. EXP fica à parte: { need, cexp, wexp }. */
  function planCost(DB, p) {
    const ch = charOf(DB, p);
    const need = {};
    let cexp = 0;
    let wexp = 0;
    if (!ch) return { need, cexp, wexp };
    const l = p.lv;
    if (l) {
      cexp = Math.max(0, DB.exp.char[l.to - 1] - DB.exp.char[l.from - 1]);
      add(need, MORA, Math.ceil(cexp / 5));
      for (
        let i = ascensions(l.from, l.up) + 1;
        i <= ascensions(l.to, l.toUp);
        i++
      )
        merge(need, ascendCost(DB, ch, i));
    }
    for (const t of p.tal || [])
      if (t)
        for (let n = t[0] + 1; n <= t[1]; n++)
          merge(need, talentCost(DB, ch, n));
    const w = p.wp && weaponOf(DB, p.wp);
    if (w && !w.free) {
      const table = DB.exp.weapon[w.r];
      wexp = Math.max(0, table[p.wp.to - 1] - table[p.wp.from - 1]);
      add(need, MORA, Math.ceil(wexp / 10));
      for (
        let i = ascensions(p.wp.from, p.wp.up) + 1;
        i <= ascensions(p.wp.to, p.wp.toUp);
        i++
      )
        merge(need, weaponAscendCost(DB, w, i));
    }
    return { need, cexp, wexp };
  }
  /** A arma do plano. Sem nome definido, vale `gen` (só raridade e materiais). */
  const weaponOf = (DB, wp) =>
    wp.id ? DB.weapons.find((w) => w.id === wp.id) : wp.gen || null;

  // ---------- Estoque ----------
  /**
   * Tira `need` do estoque (alterando-o) e devolve o que faltou. Em cada
   * família, a sobra de um nível vira o seguinte (3 para 1), e a Mora disso entra
   * na conta. `log` recebe o que foi convertido: `made` { id: quantos }, `swap`
   * [de, para, quantos] do Solvente e `mora`.
   */
  function take(DB, stock, need, log = {}) {
    log.made = {};
    log.swap = [];
    log.mora = 0;
    const miss = {};
    const fam = {};
    for (const id in need) {
      const f = DB.mats[id].f;
      if (f !== undefined) (fam[f] = fam[f] || {})[id] = need[id];
      else {
        const have = stock[id] || 0;
        const used = Math.min(have, need[id]);
        stock[id] = have - used;
        add(miss, id, need[id] - used);
      }
    }
    for (const f in fam) {
      const ids = DB.fams[f].ids;
      const lack = ids.map((id) => {
        const n = fam[f][id] || 0;
        const used = Math.min(stock[id] || 0, n);
        stock[id] = (stock[id] || 0) - used;
        return n - used;
      });
      // completa cada nível com o que sobrou nos de baixo
      for (let k = 1; k < ids.length; k++) {
        while (lack[k] > 0 && craft(stock, ids, k, log.made)) {
          stock[ids[k]]--;
          lack[k]--;
        }
      }
      ids.forEach((id, k) => add(miss, id, lack[k]));
    }
    for (const id in log.made) {
      const f = DB.fams[DB.mats[id].f];
      log.mora += log.made[id] * f.mora[f.ids.indexOf(+id) - 1];
    }
    const paid = Math.min(stock[MORA] || 0, log.mora);
    if (paid) stock[MORA] -= paid;
    if (log.mora > paid) add(miss, MORA, log.mora - paid);
    // chefe semanal: um Solvente troca um drop sobrando por outro do mesmo chefe
    for (const id in miss) {
      const m = DB.mats[id];
      if (m.t !== "week") continue;
      for (const o in DB.mats) {
        if (o === id || DB.mats[o].bid !== m.bid || DB.mats[o].t !== "week")
          continue;
        const n = Math.min(
          miss[id] || 0,
          stock[o] || 0,
          stock[SOLVENT_ID] || 0,
        );
        if (!n) continue;
        stock[o] -= n;
        stock[SOLVENT_ID] -= n;
        log.swap.push([+o, +id, n]);
        if (!(miss[id] -= n)) delete miss[id];
      }
    }
    return miss;
  }
  /** Fabrica 1 unidade do nível k, descendo os níveis se preciso. */
  function craft(stock, ids, k, made) {
    if (k === 0) return false;
    let total = 0;
    for (let j = 0; j < k; j++)
      total = Math.floor(total / 3) + (stock[ids[j]] || 0);
    if (total < 3) return false;
    while ((stock[ids[k - 1]] || 0) < 3) craft(stock, ids, k - 1, made);
    stock[ids[k - 1]] -= 3;
    stock[ids[k]] = (stock[ids[k]] || 0) + 1;
    add(made, ids[k], 1);
    return true;
  }
  // ---------- Leituras do inventário ----------
  const KEEP = 40; // quantas ficam guardadas
  /**
   * Guarda a leitura do dia: { at, stock, used }. `used` é o que saiu do estoque
   * pelo próprio site desde a leitura anterior. A primeira traz junto o estoque
   * que já havia, sem data (`at: ""`). Duas no mesmo dia viram uma.
   */
  function snapshot(log, before, after, at) {
    const full = (o) =>
      Object.fromEntries(Object.entries(o).filter((x) => x[1] > 0));
    const out = log.slice();
    if (!out.length && Object.keys(full(before)).length)
      out.push({ at: "", stock: full(before), used: {} });
    const last = out[out.length - 1];
    const used = {};
    if (last)
      for (const id in last.stock) {
        const n = last.stock[id] - (before[id] || 0);
        if (n > 0) used[id] = n;
      }
    if (last && last.at === at) {
      for (const id in last.used) add(used, id, last.used[id]);
      out.pop();
    }
    out.push({ at, stock: full(after), used });
    return out.slice(-KEEP);
  }
  /**
   * O que mudou da leitura `i` até a `j`: { gain, used, lost }. `lost` caiu sem
   * passar pelo site: leitura errada ou algo que a pessoa upou e não marcou.
   */
  function changes(log, i, j) {
    const used = {};
    for (const x of log.slice(i + 1, j + 1)) merge(used, x.used || {});
    const [a, b] = [log[i].stock, log[j].stock];
    const gain = {};
    const lost = {};
    for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const n = (b[id] || 0) - (a[id] || 0) + (used[id] || 0);
      if (n > 0) gain[id] = n;
      if (n < 0) lost[id] = -n;
    }
    return { gain, used, lost };
  }
  const DAYS_KEPT = 31;
  const cut = (p) =>
    JSON.parse(
      JSON.stringify({
        lv: p.lv && [p.lv.from, !!p.lv.up],
        tal: p.tal && p.tal.map((t) => t && t[0]),
        wp: p.wp && p.wp.id && [p.wp.id, p.wp.from, !!p.wp.up, p.wp.ref || 1],
      }),
    );
  /**
   * Guarda como a conta estava no começo do dia `at`, uma vez por dia:
   * { at, plans, stock, resin }. `stock` só quando mudou desde o dia anterior;
   * `resin` é a resina do plano marcada como feita, posta quando o dia termina.
   */
  function markDay(a, at) {
    const hist = Array.isArray(a.hist) ? a.hist : [];
    const last = hist[hist.length - 1];
    if (last && last.at >= at) return false;
    const day = a.day && hist.find((x) => x.at === a.day.key);
    if (day && a.day.resin) day.resin = a.day.resin;
    const stock = Object.fromEntries(
      Object.entries(a.stock).filter((x) => x[1] > 0),
    );
    const old = stockAt(hist, hist.length - 1);
    const now = {
      at,
      plans: Object.fromEntries(a.plans.map((p) => [p.id, cut(p)])),
    };
    if (!old || JSON.stringify(old) !== JSON.stringify(stock))
      now.stock = stock;
    hist.push(now);
    // ao tirar os mais antigos, o primeiro que fica leva o estoque dele
    const over = hist.length - DAYS_KEPT;
    if (over > 0) {
      hist[over].stock = stockAt(hist, over);
      hist.splice(0, over);
    }
    a.hist = hist;
    return true;
  }
  const stockAt = (hist, i) => {
    while (i >= 0 && !hist[i].stock) i--;
    return i >= 0 ? hist[i].stock : null;
  };
  /**
   * O que andou do começo do dia `from` (ou do primeiro guardado depois dele) até
   * agora: { since, rows, resin, spent, log }. As metas são as de hoje nos dois
   * lados, para mudar uma meta não parecer progresso. `resin` é quanto a resina
   * que falta diminuiu; `log`, a partir de que leitura o estoque conta.
   */
  function progressOf(DB, a, from) {
    const i = (a.hist || []).findIndex((x) => x.at >= from);
    if (i < 0) return null;
    const base = a.hist[i];
    const then = Object.assign({}, a, {
      stock: Object.assign({}, stockAt(a.hist, i)),
      plans: a.plans.map((p) => {
        const o = base.plans[p.id];
        if (!o) return p;
        const q = JSON.parse(JSON.stringify(p));
        const back = (g, n, up) => {
          if (n > g.from || (n === g.from && up && !g.up)) return;
          g.from = n;
          delete g.up;
          if (up) g.up = true;
        };
        if (o.lv && q.lv) back(q.lv, ...o.lv);
        if (o.tal && q.tal)
          q.tal = q.tal.map((t, k) =>
            t && o.tal[k] ? [Math.min(t[0], o.tal[k]), t[1]] : t,
          );
        if (o.wp && q.wp && q.wp.id === o.wp[0]) back(q.wp, o.wp[1], o.wp[2]);
        return q;
      }),
    });
    const [was, now] = [byChar(DB, then), byChar(DB, a)];
    const rows = [];
    a.plans.forEach((p, n) => {
      const q = then.plans[n];
      const ups = [];
      const level = (k) => {
        if (!p[k] || !q[k]) return;
        const [x, y] = [q[k], p[k]];
        if (x.from !== y.from || !x.up !== !y.up)
          ups.push([k, [x.from, !!x.up], [y.from, !!y.up]]);
      };
      level("lv");
      (p.tal || []).forEach((t, k) => {
        if (t && q.tal[k][0] !== t[0]) ups.push(["t" + k, q.tal[k][0], t[0]]);
      });
      level("wp");
      // a resina que falta a ele, com as mesmas metas
      const resin = was[n].resin - now[n].resin;
      if (ups.length || (!p.off && resin >= 10))
        rows.push({ id: p.id, ups, resin, left: now[n].resin });
    });
    const spent = a.hist.slice(i).reduce((s, x) => s + (x.resin || 0), 0);
    const today = a.day && !a.hist.some((x) => x.at > a.day.key);
    const log = (a.log || []).findIndex((x) => x.at && x.at >= base.at);
    return {
      since: base.at,
      rows,
      resin: summary(DB, then).resin - summary(DB, a).resin,
      spent: spent + (today && a.day.key >= base.at ? a.day.resin || 0 : 0),
      log: log < 1 ? 0 : log,
    };
  }
  const expIn = (stock, table) =>
    table.reduce((s, [id, v]) => s + (stock[id] || 0) * v, 0);
  /** Gasta EXP em livros/minérios (dos maiores aos menores); devolve o que faltou. */
  function takeExp(stock, table, exp) {
    for (const [id, v] of table) {
      const n = Math.min(stock[id] || 0, Math.floor(exp / v));
      stock[id] = (stock[id] || 0) - n;
      exp -= n * v;
    }
    // resto menor que um livro: arredonda com o menor que houver
    for (const [id, v] of [...table].reverse())
      if (exp > 0 && exp <= v && stock[id] > 0) {
        stock[id]--;
        exp = 0;
      }
    return exp;
  }
  /**
   * Forja o que falta de EXP de arma; devolve o que ainda falta. Em `conv` ficam
   * as receitas usadas, a EXP forjada e a Mora, que sai do estoque ou de `miss`.
   */
  function forge(stock, exp, conv, miss) {
    conv.forge = [];
    conv.forged = 0;
    let mora = 0;
    for (const [id, q, to, cost] of FORGE) {
      if (exp <= 0) break;
      const each = WEXP.find((x) => x[0] === to)[1];
      const n = Math.min(
        Math.floor((stock[id] || 0) / q),
        Math.ceil(exp / each),
      );
      if (!n) continue;
      stock[id] -= n * q;
      conv.forge.push([id, n * q, to, n]);
      conv.forged += n * each;
      exp -= n * each;
      mora += n * cost;
    }
    const paid = Math.min(stock[MORA] || 0, mora);
    if (paid) stock[MORA] -= paid;
    if (mora > paid) add(miss, MORA, mora - paid);
    conv.mora = (conv.mora || 0) + mora;
    return Math.max(0, exp);
  }
  function takePlan(DB, stock, p) {
    const c = planCost(DB, p);
    const conv = {};
    const miss = take(DB, stock, c.need, conv);
    const cexp = takeExp(stock, CEXP, c.cexp);
    const wexp = forge(stock, takeExp(stock, WEXP, c.wexp), conv, miss);
    return { miss, conv, cexp, wexp };
  }

  // ---------- Resina ----------
  /*
   * Como o jogo sorteia cada fonte, no nível mais alto (wiki, "Material Drop
   * Distribution"; dados da comunidade, não oficiais). Cada vez dá:
   *   - `base`: itens certos por nível. 2,2 = sempre 2, e 20% de chance do 3º;
   *   - `packs`: tantos sorteios extras, cada um com a raridade de `odds`.
   * `mora`: a que vem junto, já sem o que se gasta para converter os itens.
   */
  const SOURCES = {
    book: {
      each: 20,
      base: [2.2, 0, 0],
      packs: 2.2,
      odds: [0, 0.9, 0.1],
      mora: 1750,
    },
    wmat: {
      each: 20,
      base: [2.2, 0, 0, 0],
      packs: 3.1,
      odds: [0, 0.78, 0.2, 0.02],
      mora: 1150,
    },
    bossGem: {
      each: 40,
      base: [0, 1.02, 0, 0],
      packs: 2.895,
      odds: [0.746, 0.199, 0.05, 0.005],
      mora: 6000,
    },
    weekGem: {
      each: 30,
      base: [0, 1.02, 0, 0],
      packs: 5.1372,
      odds: [0.746, 0.199, 0.05, 0.005],
      mora: 0,
    },
  };
  // Chefe normal: 2 + 55,56% no Nível de Mundo 8. No 9, a BWIKI estima 20% a
  // mais (3,07): 3 garantidos, que o jogo confirma, e 1 em 15 de vir o 4º.
  // O Lobo do Norte também ganha 20%; os outros semanais não mudam.
  const WL9 = 1.2;
  const BOSS_DROP = { 8: 2.5556, 9: 2.5556 * WL9 };
  const WOLF = 29020101;
  // Chefe semanal: 2 + 40%, um terço de cada tipo; Solvente dos Sonhos em 33%.
  const WEEK_DROP = 2.4;
  const SOLVENT = 0.33;
  // Linha Ley: 4 ou 5 livros roxos e 6 ou 7 azuis (média de 122.500 EXP), ou
  // 60.000 de Mora fixos.
  const LEY = {
    exp: 122500,
    expVar: (20000 ** 2 + 5000 ** 2) / 4,
    mora: 60000,
  };
  const SAFE = 1.2816; // 90% de chance

  const fracVar = (m) => (m % 1) * (1 - (m % 1));
  /**
   * Média e variância, por vez, do que se acumula até cada nível, contado em
   * unidades do nível mais baixo (cada nível vale 3 do anterior).
   */
  function moments(src) {
    return src.odds.map((_, k) => {
      const val = (i) => (i <= k ? 3 ** i : 0);
      let mean = 0;
      let vari = 0;
      src.base.forEach((m, i) => {
        mean += m * val(i);
        vari += fracVar(m) * val(i) ** 2;
      });
      const e = src.odds.reduce((s, p, i) => s + p * val(i), 0);
      const e2 = src.odds.reduce((s, p, i) => s + p * val(i) ** 2, 0);
      return {
        mean: mean + src.packs * e,
        vari: vari + src.packs * (e2 - e * e) + fracVar(src.packs) * e * e,
      };
    });
  }
  /**
   * Quantas vezes até juntar `t` com folga de `z` desvios. Vem de resolver
   *   n · média − z · √(n · variância) = t
   */
  function times(t, m, z) {
    if (t <= 0) return 0;
    const b = z * Math.sqrt(m.vari);
    return ((b + Math.sqrt(b * b + 4 * m.mean * t)) / (2 * m.mean)) ** 2;
  }
  /**
   * Estimativa de uma fonte. `goals`: lista de [falta, momentos]; todas têm de
   * ser cumpridas, então vale a mais demorada.
   *   runs: provável (metade das vezes basta) · safe: com 90% de chance
   */
  function estimate(goals) {
    const at = (z) => Math.max(0, ...goals.map(([t, m]) => times(t, m, z)));
    const runs = Math.ceil(at(0) - 1e-9);
    return {
      runs,
      safe: Math.max(runs, Math.ceil(at(SAFE) - 1e-9)),
      sd: at(1) - at(0),
    };
  }
  /** Falta por nível -> metas acumuladas. `got`: o que já vem de outra fonte. */
  function tierGoals(lack, src, got) {
    const m = moments(src);
    let sum = 0;
    return lack.map((n, k) => {
      sum += (n - (got ? got[k] : 0)) * 3 ** k;
      return [sum, m[k]];
    });
  }
  const runsFor = (lack, src, got) => estimate(tierGoals(lack, src, got));
  /** Drops úteis por luta para quem usa `kinds` dos três tipos. */
  const weekMean = (kinds, drop = WEEK_DROP) =>
    (drop * Math.min(3, kinds)) / 3 + (kinds < 3 ? SOLVENT : 0);
  /** Chefe semanal: `kinds` = quantos dos três tipos servem. */
  function weekRuns(n, kinds, drop = WEEK_DROP) {
    const p = Math.min(1, kinds / 3);
    const solvent = p < 1 ? SOLVENT : 0;
    return estimate([
      [
        n,
        {
          mean: drop * p + solvent,
          vari:
            drop * p * (1 - p) +
            fracVar(drop) * p * p +
            solvent * (1 - solvent),
        },
      ],
    ]);
  }

  /**
   * Onde buscar o que falta e quanto custa. `miss` por material, `missC` em EXP
   * de personagem. O que não gasta resina (drops, especialidades) fica de fora.
   */
  function jobsFor(DB, miss, missC, wl) {
    const jobs = [];
    const gemGot = {};
    let mora = 0;
    const push = (j, est, each, moraEach) => {
      if (!est.runs) return;
      jobs.push(
        Object.assign(j, est, {
          each,
          resin: est.runs * each,
          safeResin: est.safe * each,
        }),
      );
      mora += est.runs * (moraEach || 0);
    };
    // pedras que caem junto, divididas entre os elementos que o chefe dá
    const addGem = (els, runs, src) => {
      const avg = src.odds.map((p, k) => src.base[k] + src.packs * p);
      els.forEach((el) => {
        const o = (gemGot[el] = gemGot[el] || [0, 0, 0, 0]);
        avg.forEach((a, k) => (o[k] += (a * runs) / els.length));
      });
    };
    const lackOf = (f) => DB.fams[f].ids.map((id) => miss[id] || 0);
    const fams = new Set(
      Object.keys(miss)
        .map((id) => DB.mats[id].f)
        .filter((f) => f !== undefined),
    );
    const weeks = {};
    for (const id in miss) {
      const m = DB.mats[id];
      if (m.t === "boss") {
        const drop = BOSS_DROP[wl];
        const est = estimate([[miss[id], { mean: drop, vari: fracVar(drop) }]]);
        push(
          { t: "boss", key: "boss" + id, mat: +id, mats: [+id] },
          est,
          40,
          SOURCES.bossGem.mora,
        );
        addGem(m.el, est.runs, SOURCES.bossGem);
      } else if (m.t === "week") {
        const w = (weeks[m.bid] = weeks[m.bid] || {
          bid: m.bid,
          boss: m.boss,
          el: m.el,
          mats: [],
          n: 0,
        });
        w.mats.push(+id);
        w.n += miss[id];
      }
    }
    for (const b in weeks) {
      const { n, ...w } = weeks[b];
      const drop = WEEK_DROP * (wl > 8 && w.bid === WOLF ? WL9 : 1);
      const est = weekRuns(n, w.mats.length, drop);
      push({ t: "week", key: "week" + w.bid, drop, ...w }, est, 30);
      addGem(w.el, est.runs, SOURCES.weekGem);
    }
    fams.forEach((i) => {
      const f = DB.fams[i];
      const src = SOURCES[f.t];
      if (src)
        push(
          { t: f.t, key: f.t + i, fam: i, mats: f.ids },
          runsFor(lackOf(i), src),
          src.each,
          src.mora,
        );
      // pedras: desconta o que já deve cair nos chefes acima
      if (f.t === "gem") {
        const el = DB.chars.find((c) => c.gem === i).gemEl;
        if (!el) return; // Diamante Brilhante não cai em chefe
        push(
          { t: "gem", key: "gem" + i, fam: i, mats: f.ids, el },
          runsFor(lackOf(i), SOURCES.bossGem, gemGot[el]),
          40,
          SOURCES.bossGem.mora,
        );
      }
    });
    push(
      { t: "cexp", key: "cexp", mats: [104003] },
      estimate([[missC, { mean: LEY.exp, vari: LEY.expVar }]]),
      20,
    );
    // Mora: desconta a que vem dos domínios e chefes acima
    push(
      { t: "mora", key: "mora", mats: [MORA] },
      estimate([[(miss[MORA] || 0) - mora, { mean: LEY.mora, vari: 0 }]]),
      20,
    );
    return jobs;
  }
  /** Resina provável e com 90% de chance (os azares não acontecem todos juntos). */
  function resinRange(jobs) {
    const likely = resinOf(jobs);
    const vari = jobs.reduce((s, j) => s + (j.sd * j.each) ** 2, 0);
    return [likely, Math.round((likely + SAFE * Math.sqrt(vari)) / 10) * 10];
  }
  const worldLevel = (acc) => (acc.opt && acc.opt.wl) || 8;
  const resinOf = (jobs) => jobs.reduce((s, j) => s + j.resin, 0);

  /** Tudo que falta para o plano inteiro e quanto custa em resina. */
  function summary(DB, acc) {
    const stock = Object.assign({}, acc.stock);
    const need = {};
    let cexp = 0;
    let wexp = 0;
    for (const p of acc.plans) {
      if (p.off) continue;
      const c = planCost(DB, p);
      merge(need, c.need);
      cexp += c.cexp;
      wexp += c.wexp;
    }
    const haveC = expIn(stock, CEXP);
    const haveW = expIn(stock, WEXP);
    const conv = {};
    const miss = take(DB, stock, need, conv);
    const missC = Math.max(0, cexp - haveC);
    const missW = forge(stock, Math.max(0, wexp - haveW), conv, miss);
    if (conv.mora) add(need, MORA, conv.mora);
    const jobs = jobsFor(DB, miss, missC, worldLevel(acc));
    const resin = resinOf(jobs);
    return {
      need,
      miss,
      jobs,
      resin,
      range: resinRange(jobs),
      exp: { cexp, wexp, haveC, haveW: haveW + conv.forged, missC, missW },
    };
  }

  /**
   * Índices dos planos na ordem em que usam o estoque: foco, fila, quem está
   * upando e, por fim, quem ficou para "algum dia" (`off`).
   */
  function order(acc) {
    const all = acc.plans.map((p, i) => i);
    const first = all.filter(
      (i) => acc.plans[i].id === acc.artFocus && !acc.plans[i].off,
    );
    const rest = all.filter((i) => !first.includes(i));
    return first.concat(
      rest.filter((i) => !acc.plans[i].off),
      rest.filter((i) => acc.plans[i].off),
    );
  }

  /** Fase do personagem: "later", "up", "art" ou "done". `r` vem de byChar. */
  /** Ainda há meta para cumprir (nível, arma ou talento)? */
  function isOpen(DB, p) {
    const c = planCost(DB, p);
    return c.cexp > 0 || c.wexp > 0 || Object.keys(c.need).length > 0;
  }
  const phase = (p, r) =>
    p.off
      ? "later"
      : r.open
        ? "up"
        : p.art && p.art.s === "ok"
          ? "done"
          : "art";

  /** Como ele joga: o que a pessoa escolheu ou o melhor dos dois jeitos. */
  function roleOf(R, k, mine) {
    const is = R.of[k] || "";
    if (is.endsWith(">") && mine) return mine;
    if (is === "=") return mine || (R.by[k] && R.by[k].home) || "on";
    return is.replace(">", "") || null;
  }
  const ROLE_NOTE = {
    on: /,?\s*(como dano principal|em campo)\b/,
    off: /,?\s*(como suporte|fora de campo)\b/,
  };
  /**
   * O guia de um personagem num dos jeitos de jogar. As linhas de tips.js que
   * dizem o jeito ("como suporte") vão só para ele, já sem dizer; as outras são
   * do jeito a que o guia se refere (`home`).
   */
  function tipFor(R, tip, lv, k, role) {
    const by = R.by[k] || {};
    if (!/[>=]/.test(R.of[k] || "")) return { ...tip, lv };
    const home = !by.home || by.home === role;
    const own = by[role] || {};
    const other = role === "on" ? "off" : "on";
    const split = (rows, at) =>
      (rows || []).flatMap((x) => {
        const note = x[at] || "";
        if (ROLE_NOTE[other].test(note)) return [];
        if (!ROLE_NOTE[role].test(note)) return home ? [x] : [];
        const y = [...x];
        y[at] = note.replace(ROLE_NOTE[role], "").replace(/^,\s*/, "");
        return [y];
      });
    const t = tip || {};
    const out = {
      goal: split(t.goal, 3),
      main: home ? t.main : null,
      subs: home ? t.subs : null,
      wp: split(t.wp, 3),
      wp2: home ? t.wp2 : null,
      set: split(t.set, 2),
      team: home ? t.team : "",
      // sem `home`, ataque normal alto é de quem fica em campo
      lv: lv && role === (by.home || (lv[0] < 6 ? "off" : "on")) ? lv : null,
      src: t.src,
      ...own,
    };
    return out;
  }

  const REC = {
    crit: "Crítico",
    em: "Proficiência",
    "atk%": "ATQ",
    "hp%": "Vida",
    "def%": "DEF",
  };
  /**
   * A recomendação do site para o que nenhum guia diz, a partir do que cada
   * coisa rendeu nos times simulados (tools/build-rec.js), com um item por time.
   */
  function recOf(rows, role, care = []) {
    const mean = (f) => rows.reduce((a, r) => a + f(r), 0) / rows.length;
    const tal = [0, 1, 2].map((q) => mean((r) => r.tal[q]));
    const top = Math.max(...tal);
    // perto de zero não precisa; quase igual ao anterior, empata com ele
    const use = tal.filter((v) => v >= 0.001 && v >= top * 0.08);
    const rank = [...use].sort((a, b) => b - a);
    const place = [];
    rank.forEach((v, n) =>
      place.push(n && v >= rank[n - 1] * 0.85 ? place[n - 1] : n + 1),
    );
    const sub = { crit: mean((r) => Math.max(r.sub.cr, r.sub.cd)) };
    for (const k of Object.keys(REC))
      if (k !== "crit") sub[k] = mean((r) => r.sub[k]);
    const order = use.length
      ? tal.map((v) => (use.includes(v) ? place[rank.indexOf(v)] : 0))
      : [0, 0, 0];
    // escudo e cura: fora de campo valem tanto quanto o dano; em campo, depois
    const last = Math.max(...order) + 1;
    for (const [q] of care) {
      if (role === "off") order[q] = 1;
      else if (!order[q]) order[q] = last;
    }
    const best = Math.max(...Object.values(sub));
    const grow = [...new Set(care.map((x) => REC[x[2]]))];
    const hurt = Object.keys(sub)
      .filter((k) => best >= 0.003 && sub[k] >= best * 0.25)
      .sort((a, b) => sub[b] - sub[a])
      .map((k) => REC[k]);
    const ers = rows
      .filter((r) => !r.spare)
      .map((r) => Math.round(r.er * 20) * 5)
      .sort((a, b) => a - b);
    // do time do meio ao mais exigente
    const er = [ers[ers.length >> 1], ers[ers.length - 1]];
    if (ers.length === 2) er[0] = Math.round((ers[0] + ers[1]) / 10) * 5;
    const need = er[0] > 110;
    return {
      order: order.some(Boolean) ? order : null,
      care: care.length ? care.map((x) => x.slice(0, 2)) : undefined,
      subs: [
        need && "Recarga até a meta",
        ...new Set(role === "off" ? [...grow, ...hurt] : [...hurt, ...grow]),
      ]
        .filter(Boolean)
        .join(", "),
      // mediu e basta a Recarga que ele já tem
      free: ers.length > 0 && !need,
      er: need ? [er[0], er[1] > er[0] ? er[1] : 0] : null,
    };
  }
  /** Preenche o que o guia não diz; `est` lista o que é estimado. */
  function fillTip(tip, rec) {
    if (!rec) return { ...tip, est: [] };
    const out = { ...tip, est: [] };
    const put = (k, v) => {
      if (!v || !v.length) return;
      out[k] = v;
      out.est.push(k);
    };
    if (!tip.lv && !tip.order) {
      put("order", rec.order);
      out.care = rec.care;
    }
    if (!(tip.goal || []).length && rec.free) out.noEr = true;
    if (!(tip.goal || []).length)
      put("goal", rec.er && [["enerRech_", ...rec.er, "estimado"]]);
    if (!tip.main) put("main", rec.main);
    if (!tip.subs) put("subs", rec.subs);
    if (!(tip.set || []).length) put("set", rec.set);
    return out;
  }

  /**
   * O que falta para cada personagem, com o progresso até a meta (0 a 1). Quem
   * está em "algum dia" é calculado como se fosse o próximo, sem reservar nada.
   */
  function byChar(DB, acc) {
    const stock = Object.assign({}, acc.stock);
    const wl = worldLevel(acc);
    const out = acc.plans.map(() => null);
    for (const i of order(acc)) {
      const p = acc.plans[i];
      const c = planCost(DB, p);
      const from = Object.assign({}, stock);
      const r = takePlan(DB, p.off ? Object.assign({}, stock) : stock, p);
      r.need = c.need;
      r.from = from; // estoque que sobrou para este personagem
      r.open = isOpen(DB, p);
      r.jobs = jobsFor(DB, r.miss, r.cexp, wl);
      r.resin = resinOf(r.jobs);
      r.range = resinRange(r.jobs);
      r.ready = r.open && isReady(r);
      const total = resinOf(jobsFor(DB, c.need, c.cexp, wl));
      // sem custo em resina, vale a quantidade; nunca 100% enquanto faltar algo
      const sum = (o) => Object.values(o).reduce((s, n) => s + n, 0);
      const part = total
        ? 1 - r.resin / total
        : r.open
          ? 1 - sum(r.miss) / Math.max(1, sum(c.need))
          : 1;
      r.progress = isReady(r) ? 1 : Math.max(0, Math.min(0.99, part));
      out[i] = r;
    }
    return out;
  }
  // ---------- Metas, uma a uma ----------
  // Pontos em que se para no jogo: 20/20, 20/40, 40/40 ... 80/90, 90/90
  const POINTS = [...CAPS.flatMap((n) => [2 * n, 2 * n + 1]), 180];
  const point = (n, up) => 2 * n + (up ? 1 : 0);
  /** O nível seguinte, sem passar da meta; null se já chegou. */
  function nextLevel(o) {
    const now = point(o.from, o.up);
    const goal = point(o.to, o.toUp);
    if (now >= goal) return null;
    const k = Math.min(goal, ...POINTS.filter((x) => x > now));
    return { n: k >> 1, up: k % 2 === 1 };
  }
  /** O nível anterior; null no nível 1. */
  function prevLevel(o) {
    const now = point(o.from, o.up);
    if (now <= 2) return null;
    const k = Math.max(2, ...POINTS.filter((x) => x < now));
    return { n: k >> 1, up: k % 2 === 1 };
  }
  /** Meta um passo acima ou abaixo, sem ficar atrás do nível atual. */
  function moveGoal(o, d) {
    const now = point(o.from, o.up);
    const goal = point(o.to, o.toUp);
    const k =
      d > 0
        ? Math.min(...POINTS.filter((x) => x > goal), 180)
        : Math.max(now, ...POINTS.filter((x) => x < goal));
    return { n: k >> 1, up: k % 2 === 1 };
  }
  /** O plano só com uma meta: "lv", "t0", "t1", "t2" ou "wp". */
  function only(p, k) {
    const o = { id: p.id };
    if (p.el) o.el = p.el;
    if (k === "lv" || k === "wp") o[k] = p[k];
    else o.tal = p.tal.map((t, i) => (k === "t" + i ? t : null));
    return o;
  }
  /** A mesma meta, mas só até o próximo nível; null se já chegou. */
  function nextStep(p, k) {
    const o = only(p, k);
    if (o.tal) {
      const [a, b] = p.tal[+k[1]];
      if (a >= b) return null;
      o.tal[+k[1]] = [a, a + 1];
      return o;
    }
    const n = nextLevel(p[k]);
    if (!n) return null;
    o[k] = Object.assign({}, p[k], { to: n.n, toUp: n.up });
    return o;
  }
  /**
   * Divide o que falta ao personagem (`r`, de byChar) entre as metas dele. O
   * que já tem vai para as primeiras; a resina de cada fonte é repartida pelo
   * que cada meta ainda precisa dela, então a soma bate com o total.
   *   step: plano até o próximo nível · ready: o estoque dá para esse nível
   */
  function goalsOf(DB, p, r, wl) {
    const keys = [
      p.lv && "lv",
      p.wp && "wp",
      ...(p.tal || []).map((t, i) => t && "t" + i),
    ].filter(Boolean);
    const have = {};
    // a Mora das conversões pode faltar além da que as metas pedem
    for (const id in r.need)
      have[id] = Math.max(0, r.need[id] - (r.miss[id] || 0));
    const out = keys.map((k) => {
      const c = planCost(DB, only(p, k));
      const miss = {};
      for (const id in c.need) {
        const used = Math.min(have[id], c.need[id]);
        have[id] -= used;
        add(miss, id, c.need[id] - used);
      }
      const step = nextStep(p, k);
      const left = step && takePlan(DB, Object.assign({}, r.from), step);
      return {
        k,
        need: c.need,
        miss,
        cexp: c.cexp,
        wexp: c.wexp,
        missC: c.cexp ? r.cexp : 0,
        missW: c.wexp ? r.wexp : 0,
        resin: 0,
        step,
        ready: !!step && isReady(left),
      };
    });
    for (const j of r.jobs) {
      const parts = out.map((g) =>
        j.t === "cexp"
          ? g.missC
          : j.mats.reduce((s, id) => {
              const f = DB.fams[DB.mats[id].f];
              return s + (g.miss[id] || 0) * (f ? 3 ** f.ids.indexOf(id) : 1);
            }, 0),
      );
      const total = parts.reduce((s, n) => s + n, 0);
      if (total)
        parts.forEach((n, i) => (out[i].resin += (j.resin * n) / total));
    }
    // sem resina, vale a quantidade; a Mora fica fora por ser grande demais
    const sum = (o) =>
      Object.keys(o).reduce((s, id) => s + (+id === MORA ? 0 : o[id]), 0);
    for (const g of out) {
      const open = g.missC || g.missW || Object.keys(g.miss).length;
      const all = resinOf(jobsFor(DB, g.need, g.cexp, wl));
      const part =
        all && g.resin
          ? g.resin / all
          : Math.max(
              sum(g.miss) / Math.max(1, sum(g.need)),
              g.missW / Math.max(1, g.wexp),
            );
      g.progress = open ? Math.max(0, Math.min(0.99, 1 - part)) : 1;
    }
    return out;
  }

  // com mais de um dia de forja pela frente, ainda não dá para upar
  const isReady = (r) =>
    !!r &&
    !r.cexp &&
    !r.wexp &&
    !Object.keys(r.miss).length &&
    !(r.conv && r.conv.forged > FORGE_DAY);

  // ---------- Status ----------
  // "ST" é o conteúdo de stats.js. Porcentagens vão de 0 a 1; nos subatributos
  // guardados no plano, são como aparecem no jogo (11.3 = 11,3%).
  const SLOTS = {
    flower: ["hp"],
    plume: ["atk"],
    sands: ["atk_", "hp_", "def_", "eleMas", "enerRech_"],
    goblet: [
      "pyro_dmg_",
      "hydro_dmg_",
      "anemo_dmg_",
      "electro_dmg_",
      "dendro_dmg_",
      "cryo_dmg_",
      "geo_dmg_",
      "physical_dmg_",
      "atk_",
      "hp_",
      "def_",
      "eleMas",
    ],
    circlet: [
      "critRate_",
      "critDMG_",
      "atk_",
      "hp_",
      "def_",
      "eleMas",
      "heal_",
    ],
  };
  const SUBS = [
    "critRate_",
    "critDMG_",
    "atk_",
    "enerRech_",
    "eleMas",
    "hp_",
    "def_",
    "atk",
    "hp",
    "def",
  ];
  const isPct = (k) => k.endsWith("_");
  /**
   * O jogo arredonda o que mostra. Cada aumento de 5 estrelas sorteia 70, 80, 90
   * ou 100% do máximo; aqui acham-se as somas de 1 a 6 aumentos que dão o número
   * mostrado: { value: média real, min, max, by: { n: { ways, rv } } }, com as
   * maneiras de chegar nele em n aumentos e a qualidade (1 = um aumento máximo).
   */
  // peça de 4 estrelas (`x.r = 4`): vai até +16, nasce com 2 ou 3 subatributos e
  // tem tabelas próprias; sem `r`, é de 5
  const subTable = (ST, r) => (r === 4 ? ST.sub4 : ST.sub);
  const topLevel = (r) => (r === 4 ? 16 : 20);
  const startsOf = (r) => (r === 4 ? [2, 3] : [3, 4]);
  /** O máximo de aumentos num só subatributo; o de 4 gasta um abrindo o 4º. */
  const mostRolls = (r, lv) => {
    const ups = Math.floor(lv / 4);
    return 1 + (r === 4 ? Math.max(0, ups - 1) : ups);
  };
  const FACT = [1, 1, 2, 6, 24, 120, 720];
  function rolls(ST, k, shown, r) {
    const scale = isPct(k) ? 1000 : 1;
    const want = Math.round(isPct(k) ? shown * 10 : shown);
    const [a, b, c, d] = subTable(ST, r)[k];
    const q = r === 4 ? 0.8 : 1; // 100% é um aumento máximo de 5 estrelas
    const by = {};
    let sum = 0;
    let n = 0;
    for (let i = 0; i <= 6; i++)
      for (let j = 0; i + j <= 6; j++)
        for (let l = 0; i + j + l <= 6; l++)
          for (let m = 0; i + j + l + m <= 6; m++) {
            const v = a * i + b * j + c * l + d * m;
            const t = i + j + l + m;
            if (!t || Math.round(v * scale + 1e-6) !== want) continue;
            sum += v;
            n++;
            const ways = FACT[t] / (FACT[i] * FACT[j] * FACT[l] * FACT[m]);
            const o = (by[t] = by[t] || { ways: 0, rv: 0 });
            const rv = q * (0.7 * i + 0.8 * j + 0.9 * l + m);
            o.rv = (o.rv * o.ways + rv * ways) / (o.ways + ways);
            o.ways += ways;
          }
    if (!n) return null;
    const ts = Object.keys(by).map(Number);
    return { value: sum / n, min: Math.min(...ts), max: Math.max(...ts), by };
  }
  /**
   * Quantos aumentos cada subatributo levou. Alguns valores aceitam mais de uma
   * conta; fica a mais provável entre as que fecham com o nível da peça.
   * Devolve [{ n, rv }] na ordem de x.subs, ou null se a peça está incompleta.
   */
  function rollsOf(ST, x) {
    if (x.real) return x.real; // veio do Enka: rolls exatos
    const ups = Math.floor(x.lv / 4);
    const starts = startsOf(x.r).filter(
      (n) => Math.min(4, n + ups) === x.subs.length,
    );
    if (!starts.length) return null;
    const list = x.subs.map(([k, v]) => rolls(ST, k, v, x.r));
    if (list.some((r) => !r)) return null;
    let best = null;
    const go = (i, left, odds, picked) => {
      if (i === list.length) {
        if (left === 0 && (!best || odds > best.odds)) best = { odds, picked };
        return;
      }
      for (const t in list[i].by) {
        const n = +t;
        if (n > left || n > mostRolls(x.r, x.lv)) continue;
        const o = list[i].by[t];
        go(i + 1, left - n, (odds * o.ways) / 4 ** n, [
          ...picked,
          { n, rv: o.rv },
        ]);
      }
    };
    for (const start of starts) go(0, start + ups, 1, []);
    return best && best.picked;
  }
  const realSub = (ST, k, shown, r) =>
    (rolls(ST, k, shown, r) || { value: null }).value;
  /**
   * Regras da peça de 5 estrelas: nasce com 3 ou 4 subatributos, todos
   * diferentes entre si e do principal, e ganha um aumento a cada 4 níveis (o
   * primeiro completa os 4, se nasceu com 3). Devolve o erro ou null:
   * A de 4 nasce com 2 ou 3.
   *   { t: "main" | "twice" | "value" | "high" | "total" | "few", k, max }
   */
  function pieceError(ST, x) {
    const ups = Math.floor(x.lv / 4);
    let min = 0;
    let max = 0;
    const seen = new Set();
    for (const [k, v] of x.subs) {
      if (k === x.main) return { t: "main", k };
      if (seen.has(k)) return { t: "twice", k };
      seen.add(k);
      const top = subRange(ST, k, x.lv, x.r)[1];
      if (v > top + 1e-9) return { t: "high", k, max: top };
      const r = rolls(ST, k, v, x.r);
      if (!r) return { t: "value", k };
      if (r.min > mostRolls(x.r, x.lv)) return { t: "high", k, max: top };
      min += r.min;
      max += r.max;
    }
    const [few, many] = startsOf(x.r);
    if (min > many + ups) return { t: "total" };
    if (x.subs.length === 4 && max < few + ups) return { t: "few" };
    return null;
  }
  /** Os valores possíveis logo abaixo e logo acima de `v` neste nível. */
  function nearSubs(ST, k, v, lv, q) {
    const one = isPct(k) ? 0.1 : 1;
    const [lo, hi] = subRange(ST, k, lv, q);
    const look = (d) => {
      for (let i = 1; i < 60; i++) {
        const x = Math.round((v + d * i * one) * 10) / 10;
        const r = x >= lo && x <= hi && rolls(ST, k, x, q);
        if (r && r.min <= mostRolls(q, lv)) return x;
      }
      return null;
    };
    return [look(-1), look(1)].filter((x) => x !== null);
  }
  /** Menor e maior valor que um subatributo pode mostrar neste nível. */
  function subRange(ST, k, lv, r) {
    const show = (v) => (isPct(k) ? Math.round(v * 1000) / 10 : Math.round(v));
    const t = subTable(ST, r)[k];
    return [show(t[0]), show(t[3] * mostRolls(r, lv))];
  }
  const mainValue = (ST, piece) =>
    (piece.r === 4 ? ST.main4 : ST.main)[piece.main][piece.lv];
  function grow(ST, x, lv, up) {
    const o = {};
    for (const [k, base, curve] of x.l)
      o[k] = (o[k] || 0) + base * ST.curves[curve][lv];
    const n = ascensions(lv, up);
    for (const k in x.a) o[k] = (o[k] || 0) + (x.a[k][n] || 0);
    return o;
  }
  const weaponAt = (ST, wp) => grow(ST, ST.weapons[wp.id], wp.from, wp.up);
  /** Os sets da build: um (4 peças) ou dois (2 + 2). */
  const setsOf = (p) =>
    p.art ? [p.art.set, p.art.mix && p.art.set2].filter(Boolean) : [];
  /**
   * Descobre a build pelas peças: [a] para 4 peças, [a, b] para 2 + 2, ou null
   * se ainda não dá para saber. Com 3 de um set, conta como caminho para as 4.
   */
  function detectSets(pieces) {
    const n = new Map();
    for (const s in SLOTS)
      if (pieces && pieces[s])
        n.set(pieces[s].set, (n.get(pieces[s].set) || 0) + 1);
    const [a, b] = [...n].sort((x, y) => y[1] - x[1]);
    if (!a || (a[1] === 1 && b)) return null;
    return b && b[1] > 1 ? [a[0], b[0]] : [a[0]];
  }
  /** Qual set farmar: no 2 + 2, o que tem menos peças prontas. */
  function farmSet(p) {
    const on = Object.values((p.art && p.art.p) || {});
    const n = (id) => on.filter((x) => x.set === id).length;
    const [a, b] = setsOf(p);
    return b && n(b) < Math.min(2, n(a)) ? b : a;
  }
  /** Quantas peças de cada set estão equipadas: [[id, peças], ...] */
  function setsOn(pieces) {
    const n = new Map();
    for (const s in SLOTS)
      if (pieces && pieces[s])
        n.set(pieces[s].set, (n.get(pieces[s].set) || 0) + 1);
    return [...n].filter((x) => x[1] > 1).sort((x, y) => y[1] - x[1]);
  }
  const ELS = ["pyro", "hydro", "anemo", "electro", "dendro", "cryo", "geo"];
  const NATLAN =
    "mualani kinich kachina xilonen chasca ororon citlali mavuika iansan varesa ifa".split(
      " ",
    );
  /**
   * Quanto o "quando" de uma meta combina com um time: -1 se contradiz, ou
   * quantas condições batem. O que não dá para saber pelo time é ignorado.
   * `me` e `team` (com ele): { k, el, cons, wp (id da arma) }
   */
  function fitGoal(DB, when, me, team, arms = []) {
    let t = when || "";
    let n = 0;
    let bad = false;
    const check = (ok) => (ok ? n++ : (bad = true));
    const count = (el) => team.filter((x) => x.el.toLowerCase() === el).length;
    const own = me.el.toLowerCase();
    // armas citadas; "outra arma" é qualquer uma fora as citadas nas irmãs
    const wps = DB.weapons.filter((w) => t.includes(w.n));
    if (wps.length) check(wps.some((w) => w.id === me.wp));
    for (const w of wps) t = t.replace(w.n, "");
    if (/outra arma/.test(t)) check(!arms.includes(me.wp));
    if (/a arma dela/.test(t)) bad = true;
    // personagens citados, às vezes com a constelação
    const named = [];
    for (const c of DB.chars) {
      const short = [c.n, c.n.split(" ")[0]].find(
        (s) => s.length > 3 && new RegExp(`(^|[ ,])${s}($|[ ,])`).test(t),
      );
      if (!short) continue;
      const m = t.match(new RegExp(`${short}(?: C(\\d)(?: a C(\\d))?)?`));
      const x = team.find((y) => y.k === c.k && y !== me);
      const fits =
        !!x &&
        (!m[1] ||
          (m[2] ? x.cons >= +m[1] && x.cons <= +m[2] : x.cons >= +m[1]));
      named.push({ fits, no: t.includes("sem " + short) });
      t = t.replace(m[0], "");
    }
    for (const x of named.filter((x) => x.no)) check(!x.fits);
    const yes = named.filter((x) => !x.no);
    if (yes.length)
      check(
        / ou /.test(when) ? yes.some((x) => x.fits) : yes.every((x) => x.fits),
      );
    if (/Natlan/.test(t))
      check(
        team.filter((x) => x !== me && NATLAN.includes(x.k)).length >
          (/outro de/.test(t) ? 1 : 0),
      );
    const c = t.match(/C(\d)(?: (?:a|e) C(\d))?/);
    if (c)
      check(
        c[2]
          ? me.cons >= +c[1] && me.cons <= +c[2]
          : +c[1]
            ? me.cons >= +c[1]
            : me.cons === 0,
      );
    if (/únic[oa]/.test(t)) check(count(own) === 1);
    for (const el of ELS) {
      const E = el[0].toUpperCase() + el.slice(1);
      const m = t.match(
        new RegExp(
          `(com |e |sem )?(outro|um só|um|dois ou três|dois ou mais|dois|três) ${E}`,
        ),
      );
      if (!m) continue;
      const more = el === own ? 1 : 0;
      const have = count(el);
      if (m[1] === "sem ") check(have <= more + yes.length);
      else if (m[2] === "outro")
        check(have >= 1 + more + (m[1] === "e " ? 1 : 0));
      else if (m[2] === "um só") check(have === 1);
      else if (m[2] === "um") check(have - more === 1);
      else if (m[2] === "dois ou três") check(have >= 2 + more);
      else if (m[2] === "dois ou mais") check(have >= 2);
      else {
        const q = m[2] === "dois" ? 2 : 3;
        // "com dois Pyro" são outros dois; "dois Pyro" conta ele
        check(
          m[1] === "com " ? have >= q + more : q === 3 ? have >= 3 : have === q,
        );
      }
    }
    return bad ? -1 : n;
  }
  /** A meta de `stat` que mais combina com o time; sem nenhuma, a principal. */
  function goalFor(DB, goals, stat, me, team) {
    const all = goals.filter((g) => g[0] === stat);
    const arms = DB.weapons
      .filter((w) => all.some((g) => (g[3] || "").includes(w.n)))
      .map((w) => w.id);
    let best = null;
    for (const g of all) {
      const q = fitGoal(DB, g[3], me, team, arms) + (g[4] ? 0 : 0.5);
      if (q >= 0 && (!best || q > best.q)) best = { q, g };
    }
    return best
      ? { goal: best.g, sure: true }
      : all.length
        ? { goal: all.find((g) => !g[4]) || all[0], sure: false }
        : null;
  }
  /** Os elementos em ressonância; precisa do time completo. */
  function resonances(team) {
    if (team.length < 4) return [];
    const n = {};
    for (const x of team) n[x.el] = (n[x.el] || 0) + 1;
    const on = Object.keys(n).filter((el) => n[el] >= 2);
    return on.length ? on : ["ALL"];
  }
  // sets de 4 peças que dão Taxa Crítica a quem usa: o menor valor garantido,
  // e o que muda com o time
  const CRIT_SETS = {
    14001: (has) => (!has("CRYO") ? 0 : has("HYDRO") ? 0.4 : 0.2),
    15031: (has, k) => (k("furina") ? 0.36 : 0),
    15038: () => 0.4,
    15041: () => 0.15,
    15046: () => 0.16,
    15047: () => 0.16,
    15049: () => 0.2,
  };
  /**
   * O que o time soma à Taxa Crítica de `me`: [{ from, v, sure }].
   * `from`: "res", "set" ou a chave de quem dá. `sure: false` é o que dura
   * pouco ou depende da reação: aparece, mas não desconta da meta.
   * `team`: { k, el, cons, crit (0 a 1), set (o de 4 peças) }
   */
  function teamBonus(me, team) {
    const out = [];
    const add = (from, v, sure = true) => v > 0 && out.push({ from, v, sure });
    const has = (el) => team.some((x) => x.el === el);
    // em Pyro e Electro, a própria reação tira o Cryo do inimigo
    if (resonances(team).includes("CRYO"))
      add("res", 0.15, me.el === "CRYO" || me.el === "HYDRO");
    const set = CRIT_SETS[me.set];
    if (set)
      add(
        "set",
        set(has, (k) => team.some((x) => x.k === k)),
      );
    for (const x of team) {
      if (x === me) {
        if (x.k === "wanderer") add(x.k, has("CRYO") ? 0.2 : 0, false);
        continue;
      }
      if (x.k === "rosaria") add(x.k, Math.min(0.15, 0.15 * x.crit));
      if (x.k === "hutao") add(x.k, 0.12, false);
      if (x.k === "mona" && x.cons >= 4) add(x.k, 0.15, false);
      if (x.k === "illuga" && me.el === "GEO")
        add(x.k, x.cons >= 6 ? 0.1 : 0.05);
      if (x.k === "traveler" && x.el === "GEO" && x.cons >= 1) add(x.k, 0.1);
      if (x.k === "xianyun" && me.k === "gaming") add(x.k, 0.04);
    }
    return out;
  }
  /**
   * A meta de Taxa Crítica (em %) num time. Os guias de quem é Cryo já contam
   * com a ressonância, e os de todos já contam com o set; o resto desconta. Com
   * tudo somado, passar de 100% não serve para nada.
   */
  function critGoal(goal, me, bonus) {
    const sure = bonus.filter((b) => b.sure);
    const sum = (list) => list.reduce((n, b) => n + b.v * 100, 0);
    const extra = sure.filter(
      (b) => b.from !== "set" && !(b.from === "res" && me.el === "CRYO"),
    );
    return Math.max(
      5,
      Math.round(Math.min(goal - sum(extra), 100 - sum(sure))),
    );
  }
  /** O aumento médio de um subatributo de 5 estrelas. */
  const avgRoll = (ST, k) => subTable(ST, 5)[k].reduce((s, v) => s + v, 0) / 4;
  /** O atributo principal de uma peça de 5 estrelas no nível 20. */
  const maxMain = (ST, k) => mainValue(ST, { r: 5, lv: 20, main: k });
  /** Tudo o que as peças somam, sem os efeitos de set. */
  function artStats(ST, pieces) {
    const t = {};
    const plus = (k, v) => (t[k] = (t[k] || 0) + v);
    for (const s in SLOTS) {
      const x = pieces && pieces[s];
      if (!x) continue;
      plus(x.main, mainValue(ST, x));
      for (const [i, [k, v]] of x.subs.entries())
        plus(
          k,
          x.real
            ? x.real[i].v
            : (realSub(ST, k, v, x.r) ?? (isPct(k) ? v / 100 : v)),
        );
    }
    return t;
  }
  /**
   * A tela de atributos do jogo: personagem, arma (com o bônus fixo dela),
   * artefatos e efeitos de 2 peças. Efeitos com condição ficam de fora.
   */
  function sheet(ST, { id, el, lv, up, wp, pieces, cons }) {
    const c = ST.chars[id];
    const me = grow(ST, c, lv, up);
    for (const k in c.g) me[k] = (me[k] || 0) + c.g[k];
    const base = { hp: me.hp, atk: me.atk, def: me.def };
    const t = { critRate_: 0.05, critDMG_: 0.5, enerRech_: 1, eleMas: 0 };
    const plus = (k, v) => (t[k] = (t[k] || 0) + v);
    for (const k in me) if (!(k in base)) plus(k, me[k]);
    for (const k in c.b) plus(k, c.b[k]);
    const own =
      c.p && ascensions(lv, up) >= c.p.at && (!c.p.el || c.p.el === el)
        ? c.p
        : {};
    for (const k in own.fix) plus(k, own.fix[k]);
    let turnOwn = own.conv;
    for (const n in c.q) {
      const x = c.q[n];
      if (!(cons >= n) || (x.el && x.el !== el)) continue;
      for (const k in x.fix) plus(k, x.fix[k]);
      if (x.conv && own.conv) turnOwn = x.conv;
    }
    const convs = turnOwn ? [turnOwn] : [];
    if (wp && ST.weapons[wp.id]) {
      const w = weaponAt(ST, wp);
      base.atk += w.atk;
      for (const k in w) if (k !== "atk") plus(k, w[k]);
      const r = ST.weapons[wp.id].r;
      const ref = wp.ref || 1;
      for (const k in r) plus(k, r[k][ref]);
      const v = ST.weapons[wp.id].v;
      if (v) convs.push([v[0], v[1], v[2][ref], v[3], v[4] && v[4][ref]]);
    }
    const art = artStats(ST, pieces);
    for (const k in art) plus(k, art[k]);
    for (const [set] of setsOn(pieces)) if (ST.sets[set]) plus(...ST.sets[set]);
    // um atributo que vira outro: a Recarga antes, o que vem do ATQ por último
    const turn = (from) =>
      convs
        .filter((x) => x[0] === from)
        .forEach(([, to, rate, off, max]) =>
          plus(
            to,
            Math.min(max ?? Infinity, Math.max(0, t[from] - off) * rate),
          ),
        );
    turn("enerRech_");
    for (const k in base)
      t[k] = base[k] * (1 + (t[k + "_"] || 0)) + (t[k] || 0);
    turn("hp");
    turn("eleMas");
    turn("atk");
    // bônus de todos os elementos: soma ao do personagem e aos que já tem
    const all = t.all_dmg_ || 0;
    delete t.all_dmg_;
    const mine = (el || "").toLowerCase() + "_dmg_";
    if (all) {
      if (el) t[mine] = t[mine] || 0;
      for (const k in t)
        if (/_dmg_$/.test(k) && k !== "physical_dmg_") t[k] += all;
    }
    return { total: t, base, all };
  }

  // ---------- Enka.Network ----------
  // Lê a vitrine de personagens do jogo (https://enka.network/api/uid/UID/).
  // "EK" é o conteúdo de enka.js.
  const FIGHT = {
    HP: "hp",
    HP_PERCENT: "hp_",
    ATTACK: "atk",
    ATTACK_PERCENT: "atk_",
    DEFENSE: "def",
    DEFENSE_PERCENT: "def_",
    ELEMENT_MASTERY: "eleMas",
    CHARGE_EFFICIENCY: "enerRech_",
    CRITICAL: "critRate_",
    CRITICAL_HURT: "critDMG_",
    HEAL_ADD: "heal_",
    PHYSICAL_ADD_HURT: "physical_dmg_",
    FIRE_ADD_HURT: "pyro_dmg_",
    WATER_ADD_HURT: "hydro_dmg_",
    WIND_ADD_HURT: "anemo_dmg_",
    ELEC_ADD_HURT: "electro_dmg_",
    GRASS_ADD_HURT: "dendro_dmg_",
    ICE_ADD_HURT: "cryo_dmg_",
    ROCK_ADD_HURT: "geo_dmg_",
  };
  const PANEL = {
    hp: 2000,
    atk: 2001,
    def: 2002,
    eleMas: 28,
    critRate_: 20,
    critDMG_: 22,
    enerRech_: 23,
    heal_: 26,
    physical_dmg_: 30,
    pyro_dmg_: 40,
    electro_dmg_: 41,
    hydro_dmg_: 42,
    dendro_dmg_: 43,
    anemo_dmg_: 44,
    geo_dmg_: 45,
    cryo_dmg_: 46,
  };
  const SLOT_NO = {
    4: "flower",
    2: "plume",
    5: "sands",
    1: "goblet",
    3: "circlet",
  };
  const statOf = (p) => FIGHT[String(p).replace("FIGHT_PROP_", "")];

  function readPiece(DB, EK, e) {
    const f = e.flat || {};
    const m = String(f.icon || "").match(/RelicIcon_(\d+)_(\d)/);
    const slot = m && SLOT_NO[m[2]];
    const set = m && +m[1];
    const main = f.reliquaryMainstat && statOf(f.reliquaryMainstat.mainPropId);
    if (
      !slot ||
      ![4, 5].includes(f.rankLevel) ||
      !DB.sets.some((s) => s.id === set)
    )
      return null;
    if (!SLOTS[slot].includes(main)) return null;
    const subs = (f.reliquarySubstats || []).map((s) => [
      statOf(s.appendPropId ?? s.appendPropID),
      s.statValue ?? s.propValue,
    ]);
    if (subs.some((s) => !SUBS.includes(s[0]) || !(s[1] > 0))) return null;
    const x = { set, lv: e.reliquary.level - 1, main, subs };
    if (f.rankLevel === 4) x.r = 4;
    x.lv = Math.min(topLevel(x.r), x.lv);
    // cada código é um roll; só vale se todos forem conhecidos
    const ids = (e.reliquary.appendPropIdList || []).map((id) => EK.rolls[id]);
    if (ids.length && ids.every(Boolean)) {
      const real = subs.map(([k]) => {
        const mine = ids.filter((r) => r[0] === k);
        const sum = (i) => mine.reduce((t, r) => t + r[i], 0);
        const rv = sum(2);
        return { n: mine.length, v: sum(1), rv };
      });
      if (real.every((r) => r.n)) x.real = real;
    }
    return [slot, x];
  }
  /**
   * { chars, wl, ttl } ou null se não for uma resposta do Enka. `chars` vem
   * vazio com a vitrine fechada. `odd`: peças que ficaram de fora (4 estrelas).
   */
  function readEnka(DB, EK, json) {
    if (
      !json ||
      typeof json !== "object" ||
      !(json.playerInfo || json.avatarInfoList)
    )
      return null;
    const chars = [];
    // a documentação deles escreve alguns campos de duas formas; vale qualquer uma
    for (const a of json.avatarInfoList || []) {
      const aid = a.avatarId ?? a.avatarID;
      const ch = DB.chars.find((c) => c.id === aid || c.twin === aid);
      const val = (id) => +(((a.propMap || {})[id] || {}).val || 0);
      const lv = val(4001);
      if (!ch || !(lv >= 1)) continue;
      const depot = ch.vars && EK.depots[a.skillDepotId];
      if (ch.vars && (!depot || !ch.vars[depot[0]])) continue; // sem elemento
      const order = depot ? depot.slice(1) : EK.skills[ch.id];
      const c = {
        id: ch.id,
        lv: Math.min(90, lv),
        up: CAPS.includes(lv) && ascensions(lv, true) <= val(1002),
        tal: order.map((s) => Math.min(10, (a.skillLevelMap || {})[s] || 0)),
        cons: Math.min(6, (a.talentIdList || []).length),
        pieces: {},
        odd: 0,
      };
      if (depot) {
        c.el = depot[0];
        c.twin = aid === ch.twin ? "F" : "M";
      }
      for (const e of a.equipList || []) {
        if (e.weapon) {
          if (!DB.weapons.some((w) => w.id === e.itemId)) {
            c.noWp = true; // 1 e 2 estrelas não estão na base
            continue;
          }
          const l = Math.min(90, e.weapon.level);
          c.wp = {
            id: e.itemId,
            n: l,
            up:
              CAPS.includes(l) &&
              ascensions(l, true) <= (e.weapon.promoteLevel || 0),
            ref: 1 + (Object.values(e.weapon.affixMap || {})[0] || 0),
          };
        } else if (e.reliquary) {
          const x = readPiece(DB, EK, e);
          if (x) c.pieces[x[0]] = x[1];
          else c.odd++;
        }
      }
      // só dá para comparar com o jogo quando tudo o que está equipado é conhecido
      if (a.fightPropMap && !c.odd && !c.noWp && lv <= 90) {
        c.panel = {};
        for (const k in PANEL)
          if (a.fightPropMap[PANEL[k]] !== undefined)
            c.panel[k] = a.fightPropMap[PANEL[k]];
      }
      chars.push(c);
    }
    return {
      chars,
      wl: (json.playerInfo && json.playerInfo.worldLevel) || 0,
      ttl: json.ttl || 0,
    };
  }
  /** Status em que a nossa conta difere da tela do jogo: [[k, nosso, jogo]]. */
  function panelDiff(DB, ST, c) {
    if (!c.panel) return [];
    const { total, all } = sheet(ST, {
      id: c.id,
      el: c.el || DB.chars.find((x) => x.id === c.id).el,
      lv: c.lv,
      up: c.up,
      wp: c.wp && { id: c.wp.id, from: c.wp.n, up: c.wp.up, ref: c.wp.ref },
      pieces: c.pieces,
      cons: c.cons,
    });
    return Object.keys(c.panel)
      .map((k) => [
        k,
        // o bônus de todos os elementos vale até para os que a ficha não mostra
        total[k] ?? (/_dmg_$/.test(k) && k !== "physical_dmg_" ? all : 0),
        c.panel[k],
      ])
      .filter(([k, a, b]) => Math.abs(a - b) > (isPct(k) ? 0.0015 : 2));
  }

  // ---------- Plano do dia ----------
  const RANK = { week: 0, book: 1, wmat: 2, boss: 3, gem: 4, cexp: 5, mora: 6 };
  const opensOn = (DB, j, weekday) => {
    const f = DB.fams[j.fam];
    return !f || !f.days || f.days.includes(weekday);
  };
  /**
   * Distribui a resina de um dia, na ordem da lista: só passa ao próximo quando
   * não há mais nada do anterior para fazer no dia. Artefatos ficam para o fim,
   * depois dos materiais de todos, menos os de `artFocus`, que a pessoa pôs na
   * frente.
   *   jobsOf(i): fontes que faltam · grant(i, fonte, vezes): o que foi feito
   */
  function spend(DB, acc, day, jobsOf, grant) {
    let left = day.budget;
    let slots = day.slots;
    const seen = new Set();
    const artifacts = (i) => {
      const p = acc.plans[i];
      const id = p.art && p.art.s === "farm" && farmSet(p);
      const set = id && DB.sets.find((x) => x.id === id);
      if (!set || !set.dom || left < 20) return;
      const n = Math.floor(left / 20);
      grant(
        i,
        { t: "art", key: "art" + set.id, set: set.id, mats: [], each: 20 },
        n,
      );
      left -= n * 20;
    };
    const list = order(acc).filter((i) => !acc.plans[i].off);
    // numa luta de chefe semanal, os tipos que não servem a `i` vão para os
    // próximos da fila que precisam deles (o Solvente fica com `i`)
    const share = (i, j) => {
      const taken = new Set(j.mats);
      for (const k of list) {
        if (k === i) continue;
        const o = jobsOf(k).find((x) => x.t === "week" && x.bid === j.bid);
        const mine = o ? o.mats.filter((id) => !taken.has(id)) : [];
        if (!mine.length) continue;
        mine.forEach((id) => taken.add(id));
        // quanto isso vale das lutas que ele faria sozinho
        const alone = weekMean(o.mats.length, o.drop);
        o.runs -= (o.drop * mine.length) / 3 / alone;
        if (day.also) day.also(k, j);
      }
    };
    for (const i of list) {
      const jobs = jobsOf(i)
        .filter((j) => opensOn(DB, j, day.weekday))
        .sort((a, b) => RANK[a.t] - RANK[b.t]);
      for (const j of jobs) {
        let n = Math.min(Math.ceil(j.runs), Math.floor(left / j.each));
        if (j.t === "week") {
          // cada chefe uma vez por semana, três com desconto
          if (seen.has(j.bid) || slots < 1 || day.killed(j.bid)) continue;
          n = Math.min(n, 1);
          if (n) {
            slots--;
            seen.add(j.bid);
          }
        }
        if (n < 1) continue;
        grant(i, j, n);
        left -= n * j.each;
        if (j.t === "week") share(i, j);
      }
      if (acc.artFocus === acc.plans[i].id) artifacts(i);
    }
    list.forEach(artifacts);
    return left;
  }

  function dayPlan(DB, acc, each, now) {
    return weekPlan(DB, acc, each, now, 1)[0];
  }
  /** O plano de `n` dias a partir de hoje, contando que o de cada dia seja feito. */
  function weekPlan(DB, acc, each, now, n = 7) {
    const start = gameDate(acc.opt && acc.opt.server, now);
    const todo = each.map((r) => r.jobs.map((j) => Object.assign({}, j)));
    const done = {};
    let week = weekOf(start);
    if (acc.week && acc.week.key === week) Object.assign(done, acc.week.done);
    let carry = 0;
    const days = [];
    for (let d = 0; d < n; d++) {
      const date = addDays(start, d);
      if (weekOf(date) !== week) {
        week = weekOf(date);
        for (const b in done) delete done[b];
      }
      const weekday = dayOf(date);
      const tasks = [];
      const left = spend(
        DB,
        acc,
        {
          weekday,
          budget: DAY + carry,
          slots: 3 - Object.values(done).filter((x) => x !== date).length,
          killed: (bid) => done[bid] && done[bid] !== date,
          also: (i, j) => {
            const { who } = tasks.find((x) => x.key === j.key);
            if (!who.includes(acc.plans[i].id)) who.push(acc.plans[i].id);
          },
        },
        (i) => todo[i].filter((j) => j.runs > 0),
        (i, j, n) => {
          const id = acc.plans[i].id;
          let t = tasks.find((x) => x.key === j.key);
          if (!t)
            tasks.push(
              (t = Object.assign({}, j, { runs: 0, resin: 0, who: [] })),
            );
          t.runs += n;
          t.resin += n * j.each;
          if (!t.who.includes(id)) t.who.push(id);
          if (j.t === "art") return;
          j.runs -= n;
          if (j.t === "week") done[j.bid] = date;
        },
      );
      carry = left < 40 ? left : 0;
      days.push({ date, week, weekday, tasks, left });
    }
    return days;
  }

  /**
   * Simula os próximos dias (resina, dias dos domínios, chefes semanais) e diz
   * quando cada personagem termina de juntar o que gasta resina:
   *   out[i] = { days: [provável, com 90%], date: [..], last: fonte } ou null
   */
  function forecast(DB, acc, each, now) {
    const start = gameDate(acc.opt && acc.opt.server, now);
    const active = acc.plans
      .map((p, i) => i)
      .filter((i) => !acc.plans[i].off && each[i].jobs.length);
    const out = acc.plans.map(() => null);
    const run = (runsOf, slot) => {
      const todo = {};
      active.forEach((i) => (todo[i] = runsOf(each[i].jobs)));
      const done = {};
      let week = weekOf(start);
      if (acc.week && acc.week.key === week) Object.assign(done, acc.week.done);
      let open = active.length;
      let idle = 0;
      let carry = 0;
      for (let d = 0; open && idle < 8 && d < 1000; d++) {
        const date = addDays(start, d);
        if (weekOf(date) !== week) {
          week = weekOf(date);
          for (const b in done) delete done[b];
        }
        idle++;
        const left = spend(
          DB,
          acc,
          {
            weekday: dayOf(date),
            budget: DAY + carry,
            slots: 3 - Object.keys(done).length,
            killed: (b) => done[b],
          },
          (i) => todo[i] || [],
          (i, j, n) => {
            if (j.t === "art") return;
            idle = 0;
            j.runs -= n;
            if (j.t === "week") done[j.bid] = date;
          },
        );
        carry = left < 40 ? left : 0;
        for (const i of active) {
          if (!todo[i]) continue;
          const last = todo[i];
          todo[i] = todo[i].filter((j) => j.runs > 0);
          if (todo[i].length) continue;
          delete todo[i];
          open--;
          out[i] = out[i] || { days: [], date: [] };
          if (!slot) out[i].last = last.sort((a, b) => a.runs - b.runs).pop();
          out[i].days[slot] = d + 1;
          out[i].date[slot] = date;
        }
      }
    };
    run((jobs) => jobs.map((j) => Object.assign({}, j)), 0);
    // no cenário de 90%, o azar é repartido conforme a incerteza de cada fonte
    run((jobs) => {
      const total = Math.sqrt(
        jobs.reduce((s, j) => s + (j.sd * j.each) ** 2, 0),
      );
      return jobs.map((j) =>
        Object.assign({}, j, {
          runs:
            j.runs +
            (total ? Math.ceil((SAFE * j.sd ** 2 * j.each) / total) : 0),
        }),
      );
    }, 1);
    return out.map((o) => (o && o.days[0] && o.days[1] ? o : null));
  }
  /** Previsão de um personagem como se só ele estivesse upando. */
  function forecastAlone(DB, acc, each, i, now) {
    const p = Object.assign({}, acc.plans[i]);
    delete p.off;
    return forecast(
      DB,
      Object.assign({}, acc, { plans: [p], artFocus: null }),
      [each[i]],
      now,
    )[0];
  }

  // ---------- Dia do jogo ----------
  const SERVERS = { america: -5, europe: 1, asia: 8 };
  /** Data no servidor (AAAA-MM-DD); o dia vira às 4h. */
  const gameDate = (server, now) =>
    new Date((now || Date.now()) + ((SERVERS[server] ?? -5) - 4) * 36e5)
      .toISOString()
      .slice(0, 10);
  const dayOf = (date) => new Date(date + "T00:00Z").getUTCDay();
  const addDays = (date, n) =>
    new Date(Date.parse(date + "T00:00Z") + n * 864e5)
      .toISOString()
      .slice(0, 10);
  const gameDay = (server, now) =>
    new Date(gameDate(server, now) + "T00:00Z").getUTCDay();
  /** Segunda-feira da semana de uma data. */
  const weekOf = (date) => {
    const d = new Date(date + "T00:00Z");
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  };

  // ---------- Importação ----------
  const norm = (s) =>
    String(s)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  /**
   * As armas da conta (`arms`): { i, id, ref, n, up }. O plano aponta para a que
   * usa em `wp.i`, e os dois ficam com o mesmo nível e refinamento: o que mudou
   * no plano desde `was` vai para a arma, e dela para todos que a usam. Arma de
   * plano que já passou do nível 1 entra sozinha.
   */
  function syncArms(DB, a, was) {
    a.arms = (Array.isArray(a.arms) ? a.arms : []).filter((m) =>
      DB.weapons.some((w) => w.id === m.id),
    );
    const find = (i) => a.arms.find((m) => m.i === i);
    const plans = a.plans.filter((p) => p.wp && p.wp.id);
    const same = (x, y) =>
      x.from === y.from && !x.up === !y.up && (x.ref || 1) === (y.ref || 1);
    for (const p of plans) {
      const { wp } = p;
      const q = was && was.plans.find((x) => x.id === p.id);
      const old = (q && q.wp) || {};
      if (wp.i && (find(wp.i) || {}).id !== wp.id) delete wp.i;
      if (!wp.i && old.i && old.id === wp.id && find(old.i)) wp.i = old.i;
      if (!wp.i && (wp.from > 1 || wp.up)) {
        const used = new Set(plans.map((x) => x.wp.i));
        const like = a.arms.filter(
          (m) => m.id === wp.id && m.ref === (wp.ref || 1),
        );
        const r = DB.weapons.find((w) => w.id === wp.id).r;
        // a que está livre; a de 5 estrelas igual é quase sempre a mesma
        const m =
          like.find((x) => !used.has(x.i) && x.n <= wp.from) ||
          (r === 5 && like.find((x) => x.n === wp.from && !x.up === !wp.up));
        if (m) wp.i = m.i;
        else {
          wp.i = Math.max(0, ...a.arms.map((x) => x.i)) + 1;
          a.arms.push({ i: wp.i, id: wp.id });
        }
      } else if (wp.i && old.i === wp.i && same(old, wp)) continue;
      if (!wp.i) continue;
      const m = find(wp.i);
      m.ref = wp.ref || 1;
      m.n = wp.from;
      if (wp.up) m.up = true;
      else delete m.up;
    }
    for (const p of plans) {
      const { wp } = p;
      const m = wp.i && find(wp.i);
      if (!m || same({ from: m.n, up: m.up, ref: m.ref }, wp)) continue;
      wp.from = m.n;
      wp.ref = m.ref;
      delete wp.up;
      if (m.up) wp.up = true;
      if (wp.to < wp.from) wp.to = wp.from;
      if (wp.up && wp.to === wp.from) wp.toUp = true;
      if (p.paid) delete p.paid.wp;
      if (p.owe) delete p.owe.wp;
    }
  }
  /**
   * `id` passa a usar a arma `i`, que está com outro: os dois trocam, cada uma com
   * a sua meta. Se `id` não tinha arma guardada, o outro fica sem. Devolve quem
   * trocou e a arma com que ficou.
   */
  function swapArm(a, id, i) {
    const p = a.plans.find((x) => x.id === id);
    const q = a.plans.find((x) => x.id !== id && x.wp && x.wp.i === i);
    if (!p || !q) return null;
    const mine = p.wp && p.wp.i ? p.wp : null;
    p.wp = q.wp;
    if (mine) q.wp = mine;
    else delete q.wp;
    for (const x of [p, q]) {
      if (x.paid) delete x.paid.wp;
      if (x.owe) delete x.owe.wp;
    }
    return { id: q.id, wp: mine };
  }
  /**
   * Desconta do estoque os níveis de `k` que subiram desde `p.owe[k]`, um por um,
   * e guarda o recibo de cada um em `p.paid[k]`: o nível (`read`) e o gasto.
   */
  function settle(DB, stock, p, k, read) {
    const [n, up] = p.owe[k];
    const q = JSON.parse(JSON.stringify(p));
    const at = (x) => (k[0] === "t" ? x.tal[+k[1]][0] : x[k].from);
    const top = [at(p), !!(p[k] && p[k].up)].join();
    const put = (v, u) => {
      if (k[0] === "t") return (q.tal[+k[1]][0] = v);
      q[k].from = v;
      delete q[k].up;
      if (u) q[k].up = true;
    };
    put(n, up);
    p.paid = p.paid || {};
    const paid = (p.paid[k] = p.paid[k] || []);
    for (let s; (s = nextStep(q, k)); ) {
      if ([at(q), !!(q[k] && q[k].up)].join() === top) break;
      const before = Object.assign({}, stock);
      takePlan(DB, stock, s);
      const diff = {};
      for (const m in stock) {
        const d = (before[m] || 0) - stock[m];
        if (d) diff[m] = d;
      }
      if (k[0] === "t") put(s.tal[+k[1]][1]);
      else put(s[k].to, s[k].toUp);
      paid.push([read(q), diff]);
    }
    delete p.owe[k];
  }

  /**
   * Junta prints do inventário: linhas do fim de um que se repetem no começo de
   * outro são as mesmas armas. Cada print é a lista lida, com `row`.
   */
  function joinShots(shots) {
    const rowsOf = (list) => {
      const by = {};
      for (const c of list) (by[c.row] = by[c.row] || []).push(c);
      return Object.keys(by)
        .sort((a, b) => a - b)
        .map((r) => by[r]);
    };
    // uma ou duas cartas lidas diferente não fazem a linha ser outra
    const same = (a, b) =>
      a.length === b.length &&
      a.filter(
        (x, i) => x.id === b[i].id && x.n === b[i].n && x.ref === b[i].ref,
      ).length >=
        a.length * 0.8;
    /** Quantas linhas do fim de `a` são o começo de `b`. */
    const overlap = (a, b) => {
      for (let k = Math.min(a.length, b.length); k; k--) {
        const end = a.slice(-k);
        if (!end.every((r, i) => same(r, b[i]))) continue;
        // uma linha só de armas repetidas não prova nada
        if (k > 1 || new Set(end[0].map((c) => c.id)).size > 2) return k;
      }
      return 0;
    };
    const parts = shots.map(rowsOf);
    for (let again = true; again; ) {
      again = false;
      for (let i = 0; i < parts.length && !again; i++)
        for (let j = 0; j < parts.length && !again; j++) {
          const k = i !== j && overlap(parts[i], parts[j]);
          if (!k) continue;
          parts[i] = [...parts[i], ...parts[j].slice(k)];
          parts.splice(j, 1);
          again = true;
        }
    }
    return parts.flat(2);
  }
  /**
   * Materiais lidos, um de cada: o inventário só tem uma carta por material. Se
   * dois prints discordam, fica a última quantidade, para conferir. Carta de nome
   * duvidoso não toma o lugar de uma certa: vem à parte.
   */
  function joinMats(list) {
    const by = new Map();
    const sure = new Set();
    for (const x of list) if (!x.why.includes("material")) sure.add(x.id);
    for (const x of list) {
      if (x.why.includes("material") && sure.has(x.id)) {
        by.set(x.id + ":" + x.n, x);
        continue;
      }
      const was = by.get(x.id);
      const why = was && was.n !== x.n ? ["quantidade"] : [];
      by.set(x.id, { ...x, why: [...new Set([...x.why, ...why])] });
    }
    return [...by.values()];
  }
  /** Passa as quantidades lidas para o estoque; o que não foi lido fica. */
  function takeMats(a, list, at) {
    const old = a.stock;
    a.stock = Object.assign({}, old);
    let changed = 0;
    for (const { id, n } of list) {
      changed += (old[id] || 0) !== n;
      a.stock[id] = n;
    }
    a.log = snapshot(a.log, old, a.stock, at);
    // o estoque lido já veio sem o que foi gasto
    for (const p of a.plans) delete p.owe;
    return { changed, same: list.length - changed };
  }
  /**
   * Passa as armas lidas para `arms`. A igual já está certa. Senão, a lida é uma
   * que subiu, se a antiga devia estar nos prints (o inventário vem por raridade
   * e nível) e não apareceu; se não, entra como nova. Arma não baixa de nível nem
   * de refinamento. O print não diz se a do limite já ascendeu: fica como estava.
   */
  function takeArms(DB, a, list) {
    const rar = (x) => DB.weapons.find((w) => w.id === x.id).r;
    const low = {};
    for (const c of list) low[rar(c)] = Math.min(low[rar(c)] || 91, c.n);
    const free = new Set(a.arms);
    const used = new Set(a.plans.map((p) => p.wp && p.wp.i));
    const left = list.filter((c) => {
      const m = [...free].find(
        (x) => x.id === c.id && x.n === c.n && x.ref === c.ref,
      );
      if (m) free.delete(m);
      return !m;
    });
    let added = 0;
    let changed = 0;
    for (const c of left) {
      const like = [...free].filter(
        (x) =>
          x.id === c.id && x.n <= c.n && x.ref <= c.ref && low[rar(x)] < x.n,
      );
      const m = like.find((x) => used.has(x.i)) || like[0];
      if (m) {
        free.delete(m);
        if (m.n !== c.n) delete m.up;
        m.n = c.n;
        m.ref = c.ref;
        changed++;
      } else {
        const i = Math.max(0, ...a.arms.map((x) => x.i)) + 1;
        a.arms.push({ i, id: c.id, ref: c.ref, n: c.n });
        added++;
      }
    }
    // `rest`: as que já estavam e não apareceram em nenhum print
    const rest = [...free].map((x) => x.i);
    return { added, changed, same: list.length - left.length, rest };
  }
  /**
   * Tira armas da conta. Quem usava uma delas passa para outra igual que esteja
   * livre; sem nenhuma, a arma fica só como meta, a partir do nível 1.
   */
  function dropArms(a, ids) {
    a.arms = a.arms.filter((m) => !ids.includes(m.i));
    for (const p of a.plans) {
      if (!p.wp || !ids.includes(p.wp.i)) continue;
      const used = new Set(a.plans.map((x) => x.wp && x.wp.i));
      const [m] = a.arms
        .filter((x) => x.id === p.wp.id && !used.has(x.i))
        .sort((x, y) => y.n - x.n || y.ref - x.ref);
      delete p.wp.up;
      if (m) {
        Object.assign(p.wp, { i: m.i, from: m.n, ref: m.ref });
        if (m.up) p.wp.up = true;
      } else {
        delete p.wp.i;
        p.wp.from = 1;
      }
      p.wp.to = Math.max(p.wp.to, p.wp.from);
      if (p.paid) delete p.paid.wp;
      if (p.owe) delete p.owe.wp;
    }
  }

  /** Lê um arquivo GOOD (GI Helper, Irminsul, Inventory Kamera). */
  function readGood(DB, json) {
    if (!json || json.format !== "GOOD") return null;
    const ids = {};
    for (const id in DB.mats) ids[DB.mats[id].k] = id;
    const stock = {};
    let ignored = 0;
    for (const k in json.materials || {}) {
      const n = Math.floor(Number(json.materials[k]));
      const id = ids[norm(k)];
      if (id && n >= 0) stock[id] = n;
      else ignored++;
    }
    const chars = [];
    for (const c of json.characters || []) {
      const key = norm(c.key);
      const ch = DB.chars.find((x) =>
        x.vars ? key.startsWith(x.k) : x.k === key,
      );
      if (ch && c.level >= 1 && c.level <= 90 && c.talent) {
        const x = {
          id: ch.id,
          lv: c.level,
          up: ascensions(c.level, true) <= c.ascension,
          tal: [c.talent.auto, c.talent.skill, c.talent.burst],
        };
        const el = ch.vars && key.slice(ch.k.length).toUpperCase();
        if (el && ch.vars[el]) x.el = el;
        if (c.constellation > 0) x.cons = Math.min(6, c.constellation);
        chars.push(x);
      }
    }
    // o GI Helper não lê talentos: manda 1/1/1 para todos
    const talents = chars.some((c) => c.tal.some((t) => t > 1));
    if (!talents) chars.forEach((c) => delete c.tal);
    return {
      stock,
      chars,
      talents,
      ignored,
      count: Object.keys(stock).length,
    };
  }

  return {
    SLOTS,
    SUBS,
    isPct,
    realSub,
    pieceError,
    readEnka,
    topLevel,
    panelDiff,
    nearSubs,
    rollsOf,
    subRange,
    mainValue,
    grow,
    weaponAt,
    setsOn,
    artStats,
    avgRoll,
    fitGoal,
    goalFor,
    resonances,
    teamBonus,
    critGoal,
    maxMain,
    setsOf,
    farmSet,
    detectSets,
    sheet,
    nextLevel,
    prevLevel,
    moveGoal,
    nextStep,
    goalsOf,
    roleOf,
    tipFor,
    recOf,
    fillTip,
    worldLevel,
    MORA,
    CROWN,
    SOLVENT_ID,
    CEXP,
    expIn,
    WEXP,
    FORGE,
    FORGE_DAY,
    CAPS,
    DAY,
    SOURCES,
    weekRuns,
    forecast,
    forecastAlone,
    SERVERS,
    charOf,
    ascendCost,
    talentCost,
    weaponAscendCost,
    ascensions,
    planCost,
    weaponOf,
    take,
    takePlan,
    snapshot,
    changes,
    addDays,
    markDay,
    progressOf,
    runsFor,
    summary,
    byChar,
    isReady,
    order,
    phase,
    isOpen,
    dayPlan,
    weekPlan,
    gameDate,
    weekOf,
    gameDay,
    readGood,
    syncArms,
    settle,
    joinShots,
    joinMats,
    takeMats,
    swapArm,
    takeArms,
    dropArms,
  };
});
