/* Telas e interação. Os cálculos ficam em logic.js e os dados do jogo em data.js. */
(() => {
  const DB = window.GENSHIN;
  const IC = window.ICONS;
  const L = window.Farm;
  const ST = window.STATS;
  const TIPS = window.TIPS;
  const TALENTS = window.TALENTS;
  const ROLES = window.ROLES;
  const CALC = window.CALC;
  const READY = window.READY;
  const SIM = window.SIM;
  const EK = window.ENKA;
  const KEY = "genshin-farm:data";
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const plain = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const num = (n) => Math.round(n).toLocaleString("pt-BR");
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const plural = (n, one, many) => num(n) + " " + (n === 1 ? one : many);
  const CH = Object.fromEntries(DB.chars.map((c) => [c.id, c]));
  const DAYS = [
    "Domingo",
    "Segunda",
    "Terça",
    "Quarta",
    "Quinta",
    "Sexta",
    "Sábado",
  ];
  const TAL = ["Ataque normal", "Habilidade", "Supremo"];
  const EL = {
    PYRO: "Pyro",
    HYDRO: "Hydro",
    ANEMO: "Anemo",
    ELECTRO: "Electro",
    DENDRO: "Dendro",
    CRYO: "Cryo",
    GEO: "Geo",
  };
  const WEAPON = {
    SWORD_ONE_HAND: "Espada",
    CLAYMORE: "Espadão",
    POLE: "Lança",
    BOW: "Arco",
    CATALYST: "Catalisador",
  };
  const ART = [
    ["no", "Não comecei"],
    ["farm", "Farmando"],
    ["ok", "Ok"],
  ];
  const TABS = [
    ["base", "Mora e EXP"],
    ["book", "Talentos"],
    ["boss", "Chefes"],
    ["gem", "Pedras"],
    ["drop", "Drops"],
    ["wmat", "Armas"],
    ["local", "Especialidades"],
    ["arms", "Minhas armas"],
  ];
  const TAB_OF = {
    mora: "base",
    cexp: "base",
    wexp: "base",
    ore: "base",
    crown: "book",
    week: "boss",
    boss: "boss",
    local: "local",
    solvent: "boss",
    gem: "gem",
    book: "book",
    common: "drop",
    elite: "drop",
    wmat: "wmat",
  };
  const kind = (id) =>
    DB.mats[id].f === undefined ? DB.mats[id].t : DB.fams[DB.mats[id].f].t;
  const tabOf = (id) => TAB_OF[kind(id)];

  // ---------- Dados salvos ----------
  // Já guarda uma lista de contas; por enquanto a tela usa só a atual (cur).
  const blank = () => ({
    v: 1,
    cur: 0,
    accounts: [
      {
        name: "Minha conta",
        plans: [],
        have: {},
        stock: {},
        opt: { wl: 8, server: "america" },
      },
    ],
  });
  const valid = (d) =>
    d &&
    d.v === 1 &&
    Array.isArray(d.accounts) &&
    d.accounts.length > 0 &&
    d.accounts.every(
      (a) =>
        a && Array.isArray(a.plans) && a.stock && typeof a.stock === "object",
    );
  // ---------- Nível e ascensão ----------
  // Como no jogo: 80/80 falta ascender, 80/90 já ascendeu. "80/?" é de quem veio
  // de um arquivo que não diz; conta como não ascendido até a pessoa responder.
  const capOf = (n, up) =>
    [...L.CAPS, 90].find((c) => c > n || (c === n && !(up && n < 90)));
  const lvText = (n, up, ask) => `${n}/${ask ? "?" : capOf(n, up)}`;
  // "80" e "80+" (já ascendido); "80?" é o de quem ainda não respondeu
  const lvVal = (n, up, ask) => n + (ask ? "?" : up ? "+" : "");
  const readLv = (v) => ({
    n: parseInt(v),
    up: v.includes("+"),
    ask: v.includes("?"),
  });
  const option = (v, text, now) =>
    `<option value="${v}" ${String(v) === String(now) ? "selected" : ""}>${text}</option>`;
  /** Níveis para o atual: todos. Para a meta: os limites, do atual em diante. */
  function levelOptions(o, goal) {
    const [n0, up0] = goal ? [o.to, o.toUp] : [o.from, o.up];
    const ask = !goal && o.ask;
    const now = lvVal(n0, up0, ask);
    const list = ask ? [[n0, false, true]] : [];
    for (let n = 1; n <= 90; n++) {
      const cap = L.CAPS.includes(n);
      if (goal && !cap && n !== 90 && n !== n0 && n !== o.from) continue;
      for (const up of cap ? [false, true] : [false])
        if (!goal || n > o.from || (n === o.from && (up || !o.up)))
          list.push([n, up]);
    }
    return list
      .sort((x, y) => x[0] - y[0])
      .map(([n, up, q]) => option(lvVal(n, up, q), lvText(n, up, q), now))
      .join("");
  }
  const talentOptions = ([a, b], goal) =>
    Array.from({ length: 10 }, (_, k) => k + 1)
      .filter((n) => !goal || n >= a)
      .map((n) => option(n, n, goal ? b : a))
      .join("");
  /** Junta atual e meta; a meta nunca fica atrás do atual. */
  function levels(a, b) {
    const o = { from: a.n, to: Math.max(a.n, b.n) };
    if (a.up) o.up = true;
    if (a.ask) o.ask = true;
    if (b.up && o.to === b.n) o.toUp = true;
    if (o.up && o.to === o.from) o.toUp = true;
    return o;
  }

  /** Guarda em `have` os níveis atuais que o plano informa. */
  function note(a, p) {
    const h = (a.have[p.id] = a.have[p.id] || {});
    if (p.el) h.el = p.el;
    if (p.lv) {
      h.lv = p.lv.from;
      h.up = !!p.lv.up;
      h.ask = !!p.lv.ask;
    }
    if (p.tal)
      h.tal = p.tal.map((t, k) => (t ? t[0] : (h.tal && h.tal[k]) || 0));
  }
  /** Nível e talentos sempre existem no plano; sem meta, ela é igual ao atual. */
  function fill(a, p) {
    const h = a.have[p.id] || {};
    if (!p.lv) {
      const now = { n: h.lv || 1, up: h.up, ask: h.ask };
      p.lv = levels(now, now);
    }
    p.tal = [0, 1, 2].map((k) => {
      const n = (h.tal && h.tal[k]) || 1;
      return (p.tal && p.tal[k]) || [n, n];
    });
  }
  /**
   * Dados de antes da ordem única: o foco e a fila vão para o começo da lista;
   * se o foco já estava nos artefatos, continua na frente.
   */
  function oneOrder(a) {
    if (!a.focus) return;
    const at = (p) => (a.focus.indexOf(p.id) + 1 || 9) + (p.off ? 9 : 0);
    a.plans.sort((x, y) => at(x) - at(y));
    const [p] = a.plans;
    if (p && p.id === a.focus[0] && !L.isOpen(DB, p)) a.artFocus = p.id;
    delete a.focus;
  }
  /** `artFocus` só vale para quem ainda está farmando artefatos. */
  function checkFocus(a) {
    const p = a.plans.find((x) => x.id === a.artFocus);
    if (!p || p.off || !p.art || p.art.s !== "farm") delete a.artFocus;
    else if (L.isOpen(DB, p)) {
      // ganhou meta nova: volta a upar, no 1º lugar
      delete a.artFocus;
      a.plans = [p, ...a.plans.filter((x) => x !== p)];
    }
  }
  function tidy(d) {
    for (const a of d.accounts) {
      a.plans = a.plans.filter((p) => CH[p.id]);
      for (const id in a.stock)
        if (!DB.mats[id] || !(a.stock[id] >= 0)) delete a.stock[id];
        else a.stock[id] = Math.floor(a.stock[id]);
      // dados de antes das fases: todos começam em "algum dia", menos o foco
      if (!a.phases) {
        a.phases = 1;
        for (const p of a.plans)
          if (!(a.focus || []).includes(p.id)) p.off = true;
      }
      // `have`: quem a pessoa tem e os níveis atuais, quando conhecidos
      a.have = Object.fromEntries(
        Object.entries(a.have || {}).filter(([id]) => CH[id]),
      );
      a.plans.forEach((p) => {
        fill(a, p);
        note(a, p);
      });
      L.syncArms(DB, a);
      oneOrder(a);
      checkFocus(a);
      a.opt = Object.assign({ wl: 8, server: "america" }, a.opt);
      const have = new Set(a.plans.map((p) => p.id));
      a.teams = (Array.isArray(a.teams) ? a.teams : []).map((t) =>
        t.filter((id) => have.has(id)).slice(0, 4),
      );
      a.log = (Array.isArray(a.log) ? a.log : []).filter((x) => x && x.stock);
    }
    d.cur = d.accounts[d.cur] ? d.cur : 0;
    return d;
  }
  let S = tidy(blank());
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (valid(d)) S = tidy(d);
  } catch {}
  const acc = () => S.accounts[S.cur];
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch {
      toast("Não consegui salvar neste navegador. Baixe um backup em Ajustes.");
    }
  }
  /** Altera, salva e redesenha; `msg` mostra o aviso com "Desfazer". */
  function change(fn, msg) {
    const before = clone(S);
    fn(acc());
    acc().plans.forEach((p) => fill(acc(), p));
    L.syncArms(DB, acc(), before.accounts[before.cur]);
    checkFocus(acc());
    save();
    draw();
    if (msg)
      toast(msg, () => {
        S = before;
        save();
        draw();
      });
  }

  let undo = null;
  let timer = 0;
  function toast(msg, back) {
    undo = back || null;
    $("toast").innerHTML =
      `<span>${esc(msg)}</span>` +
      (back ? '<button type="button" data-do="undo">Desfazer</button>' : "");
    $("toast").hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => ($("toast").hidden = true), 7000);
  }

  // ---------- Peças ----------
  function sprite(set, id, name) {
    const s = IC[set];
    const i = s.pos[id];
    if (i === undefined)
      return `<i class="no">${esc(
        name
          .split(/\s+/)
          .filter((w) => w.length > 2)
          .slice(0, 2)
          .map((w) => w[0])
          .join(""),
      )}</i>`;
    const x = ((i % s.cols) / (s.cols - 1)) * 100;
    const y = s.rows > 1 ? (Math.floor(i / s.cols) / (s.rows - 1)) * 100 : 0;
    return `<i style="background-image:url(img/${set}-${s.h}.webp);background-size:${s.cols * 100}% ${s.rows * 100}%;background-position:${x}% ${y}%"></i>`;
  }
  const icon = (id, label) => {
    const m = DB.mats[id];
    return `<div class="ic r${m.r}" data-mat="${id}" role="img" aria-label="${esc(m.n + (label === undefined ? "" : ": " + label))}">${sprite("mats", id, m.n)}${label === undefined ? "" : `<b>${esc(label)}</b>`}</div>`;
  };
  /** O elemento de um personagem; o do Viajante é o escolhido no plano. */
  const elOf = (id) => {
    const p = acc().plans.find((x) => x.id === id);
    const own = acc().have[id];
    return (p && p.el) || (own && own.el) || CH[id].el;
  };
  const artOf = (id) =>
    CH[id].twin && acc().opt.twin === "F" ? CH[id].twin : id;
  const face = (id) =>
    `<div class="av ${elOf(id)}" title="${esc(CH[id].n)}" role="img" aria-label="${esc(CH[id].n)}">${sprite("chars", artOf(id), CH[id].n)}</div>`;
  const back = (id) =>
    IC.card.includes(id)
      ? `<div class="bg" style="background-image:url(img/card/${id}.webp)"></div>`
      : "";
  const meter = (v) =>
    `<div class="meter" role="img" aria-label="${Math.floor(v * 100)}% da meta"><i style="width:${v * 100}%"></i></div>`;
  const faces = (ids) =>
    `<div class="avs">${ids.slice(0, 7).map(face).join("")}${ids.length > 7 ? `<span class="more">+${ids.length - 7}</span>` : ""}</div>`;
  const short = (n) =>
    n >= 1e6
      ? (n / 1e6).toFixed(1).replace(".", ",") + "M"
      : n >= 1e4
        ? Math.round(n / 1e3) + "k"
        : num(n);

  // ---------- Peças das telas ----------
  let sum = null;
  let each = null;
  let when = []; // previsão de cada personagem (logic.js, forecast)
  const idx = (id) => acc().plans.findIndex((p) => p.id === id);
  const section = (h, html, right) =>
    html
      ? `<section><div class="row"><h2>${h}</h2>${right || ""}</div>${html}</section>`
      : "";
  /** "34" ou "34 a 37": o provável e o que basta com 90% de chance. */
  const range = (a, b) => (a === b ? num(a) : `${num(a)} a ${num(b)}`);
  const times = (j) =>
    range(j.runs, j.safe) + (j.safe === 1 ? " vez" : " vezes");
  const cost = (j) =>
    `<div class="cost">${num(j.resin)}<small>${times(j)}</small></div>`;
  const MONTHS = "jan fev mar abr mai jun jul ago set out nov dez".split(" ");
  const dayMonth = (d) => `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]}`;
  const dates = ([a, b]) =>
    a === b ? dayMonth(a) : `${dayMonth(a)} a ${dayMonth(b)}`;
  /** O item que representa uma tarefa: o de maior nível que ainda falta. */
  const mainMat = (mats) =>
    mats.filter((id) => sum.miss[id]).pop() || mats[mats.length - 1];
  // o nome da fase do domínio (`dom`) não aparece: no mapa só há o do lugar
  const jobTitle = (j) => {
    if (j.t === "book" || j.t === "wmat") {
      const f = DB.fams[j.fam];
      return [
        DB.mats[mainMat(j.mats || f.ids)].n,
        "Domínio: " + f.place + ", " + f.reg,
      ];
    }
    if (j.t === "boss") return [DB.mats[j.mat].boss, "Chefe normal"];
    if (j.t === "week") return [j.boss, "Chefe semanal"];
    if (j.t === "gem")
      return ["Pedras " + EL[j.el], "Qualquer chefe do elemento"];
    if (j.t === "mora") return ["Linha Ley de Mora", ""];
    if (j.t === "cexp") return ["Linha Ley de EXP", ""];
    const s = DB.sets.find((x) => x.id === j.set);
    return [s.n, "Domínio: " + s.place];
  };
  const daysOf = (j) => {
    const f = DB.fams[j.fam];
    return f && f.days
      ? f.days
          .filter((d) => d)
          .map((d) => DAYS[d].slice(0, 3))
          .join(", ") + " e Dom"
      : "";
  };
  /** Cartão de uma fonte: onde ir, quantas vezes e o que falta. */
  const card = (j, miss, missC, people) => {
    const [title, sub] = jobTitle(j);
    const days = people ? "" : daysOf(j);
    const icons =
      j.t === "cexp"
        ? icon(104003, short(Math.ceil(missC / 20000)))
        : j.mats
            .filter((id) => miss[id])
            .map((id) => icon(id, short(miss[id])))
            .join("");
    return `<article class="card"><div class="head"><div><h3>${esc(title)}</h3><p class="dim">${esc([sub, days].filter(Boolean).join(" · "))}</p></div>${cost(j)}</div><div class="ics">${icons}</div>${people ? faces(people) : ""}</article>`;
  };
  /** Personagens, na ordem de prioridade, que ainda precisam desta fonte. */
  const who = (j) =>
    L.order(acc())
      .filter(
        (i) => !acc().plans[i].off && each[i].jobs.some((x) => x.key === j.key),
      )
      .map((i) => acc().plans[i].id);

  // ---------- Início ----------
  const phaseOf = (i) => L.phase(acc().plans[i], each[i]);
  const setOf = (p) =>
    p.art && p.art.set && DB.sets.find((x) => x.id === p.art.set);
  const setNames = (p) =>
    L.setsOf(p)
      .map((id) => setById(id).n)
      .join(" + ");
  function status(p, r) {
    const ph = L.phase(p, r);
    if (ph === "done") return "Completo";
    if (ph === "art") return setNames(p) || "Escolher o set";
    if (r.ready) return "Pronto para upar";
    if (!r.open) return "Metas prontas";
    if (!r.resin) return "Falta coletar";
    const w = when[idx(p.id)];
    return `${p.lv && p.lv.ask ? lvText(p.lv.from, false, true) + " · " : ""}${Math.floor(r.progress * 100)}%${w ? " · " + plural(w.days[0], "dia", "dias") : ""}`;
  }
  /** Quem está upando, na ordem: o 1º é o foco. */
  const queue = () =>
    L.order(acc())
      .filter((i) => phaseOf(i) === "up")
      .map((i) => acc().plans[i].id);
  /** O foco: quem foi posto na frente pelos artefatos ou o 1º da ordem. */
  const focusId = () => acc().artFocus || queue()[0];
  /** Grava a nova ordem de quem está upando, sem mexer no resto da lista. */
  function setQueue(a, ids) {
    const slots = ids.map((id) => a.plans.findIndex((p) => p.id === id));
    const plans = slots.map((i) => a.plans[i]);
    slots.sort((x, y) => x - y).forEach((i, n) => (a.plans[i] = plans[n]));
  }
  /** Categoria e posição ("Upando · 2º de 5"), com as setas da ordem. */
  function place(i) {
    const { id } = acc().plans[i];
    const k = phaseOf(i);
    const list = queue();
    const n = list.indexOf(id);
    const foc = focusId() === id;
    // Artefatos e Completos dependem de as metas estarem cumpridas
    const can = each[i].open ? ["up", "later"] : ["art", "done", "later"];
    const cat = `<select data-cat="${id}" aria-label="Categoria">${GROUPS.filter(
      (g) => can.includes(g[0]),
    )
      .map((g) => option(g[0], g[1], k))
      .join("")}</select>`;
    const bits = [
      foc && "<b>Foco</b>",
      n >= 0 && `<span>${n + 1}º de ${list.length}</span>`,
    ];
    const arrow = (d, sign, label, off) =>
      `<button type="button" data-do="move" data-v="${id}:${d}" aria-label="${label}" title="${label}" ${off ? "disabled" : ""}>${sign}</button>`;
    return `<div class="place ${k}">${cat}<p>${bits.filter(Boolean).join(" · ")}</p>${
      n >= 0 && list.length > 1
        ? arrow(-1, "↑", "Subir na ordem", !n) +
          arrow(1, "↓", "Descer na ordem", n === list.length - 1)
        : ""
    }</div>`;
  }
  /** Botão que traz o personagem para o foco (ou tira, se foi pelos artefatos). */
  function focusButton(i) {
    const { id } = acc().plans[i];
    const b = (act, text) =>
      `<button type="button" class="btn" data-do="${act}" data-v="${id}">${text}</button>`;
    if (acc().artFocus === id) return b("unfocus", "Tirar do foco");
    if (focusId() === id || phaseOf(i) === "done") return "";
    return b("focus", each[i].open ? "Tornar foco" : "Focar artefatos");
  }
  function hero(id, buttons, side, slim) {
    const c = CH[id];
    const i = idx(id);
    const p = acc().plans[i];
    const r = each[i];
    const art = ART.find(([k]) => k === (p.art ? p.art.s : "no"))[1];
    const w = when[i];
    const set = setNames(p);
    return `<div class="hero ${elOf(id)}${side ? " split" : ""}${slim ? " slim" : ""}">${back(id)}<div class="info">
      <div class="who">${face(id)}<div><p class="dim">${EL[elOf(id)]} · ${WEAPON[c.w]}</p><h1>${esc(c.n)}${slim ? " " + level(p) : ""}</h1></div>${slim ? place(i) : ""}</div>
      ${r.open ? meter(r.progress) : ""}
      <div class="stats">${r.open ? `<span><b>${Math.floor(r.progress * 100)}%</b> da meta</span>` : ""}${r.resin && slim ? `<span><b>${range(...r.range)}</b> de resina</span>` : ""}${w ? `<span><b>${range(...w.days)}</b> ${w.days[1] === 1 ? "dia" : "dias"}</span><span>Pronto: <b>${dates(w.date)}</b></span>` : ""}${slim || !r.open ? `<span>Artefatos: <b>${art.toLowerCase()}</b></span>${set ? `<span><b>${esc(set)}</b></span>` : ""}` : ""}</div>
      ${slim || !lacks(r, 12) ? "" : `<div class="ics lacks">${lacks(r, 12)}</div>`}
      <div class="row">${p.off ? `<button type="button" class="btn main" data-do="start" data-v="${id}">Upar agora</button>` : r.ready ? `<button type="button" class="btn main" data-do="done" data-v="${i}">Upei tudo</button>` : ""}${buttons}</div></div>${side || ""}</div>`;
  }
  /** O nível dele, para pôr ao lado do nome. */
  const level = (p) => {
    const { n, up, ask, guess } = levelOf(p);
    return guess ? "" : `<span class="lvl">Nv. ${lvText(n, up, ask)}</span>`;
  };
  const charCard = (id) => {
    const i = idx(id);
    const p = acc().plans[i];
    const r = each[i];
    const n = queue().indexOf(id);
    const tag = focusId() === id ? "Foco" : n >= 0 ? n + 1 + "º" : "";
    return `<a class="char ${elOf(id)}" href="#p-${id}">${back(id)}${face(id)}${tag ? `<span class="tag">${tag}</span>` : ""}<h3>${esc(CH[id].n)}</h3>${r.open ? meter(r.progress) : ""}<p>${esc(status(p, r))}</p></a>`;
  };
  /** Quem está upando: um cartão por linha, com a ordem e o que falta. */
  function upCard(id) {
    const i = idx(id);
    const r = each[i];
    const w = when[i];
    const ids = queue();
    const n = ids.indexOf(id);
    // com filtro ou outra ordenação, a posição na tela não é a da ordem
    const free = sort === "ordem" && !element && ids.length > 1;
    const arrow = (d, sign, label, off) =>
      `<button type="button" data-do="move" data-v="${id}:${d}" aria-label="${label}: ${esc(CH[id].n)}" title="${label}" ${off ? "disabled" : ""}>${sign}</button>`;
    return `<article class="upc ${elOf(id)}" ${free ? `data-drag="${id}"` : ""}>${free ? `<div class="mv">${arrow(-1, "↑", "Subir na ordem", !n)}<span class="grip" aria-hidden="true">≡</span>${arrow(1, "↓", "Descer na ordem", n === ids.length - 1)}</div>` : ""}<a href="#p-${id}" draggable="false">${face(id)}<div class="who"><p>${focusId() === id ? "Foco" : n + 1 + "º"}</p><h3>${esc(CH[id].n)}</h3></div><div class="how">${meter(r.progress)}<p>${esc(status(acc().plans[i], r))}${w ? ` · ${dates(w.date)}` : ""}</p></div><div class="ics">${lacks(r, 7)}</div></a><button type="button" class="btn park" data-do="later" data-v="${id}" aria-label="Deixar ${esc(CH[id].n)} para algum dia">Algum dia</button></article>`;
  }
  const doneToday = () => {
    const d = acc().day;
    return d && d.key === L.gameDate(acc().opt.server) ? d.done : [];
  };
  /** Imagem de uma tarefa: o que mais falta da fonte ou, nos artefatos, quem usa. */
  const taskPic = (t) =>
    t.t === "art"
      ? setPic(setById(t.set))
      : icon(t.t === "cexp" ? 104003 : mainMat(t.mats));
  let later = false; // "Próximos dias" aberto
  document.addEventListener(
    "toggle",
    (e) => {
      if (e.target.matches(".later")) later = e.target.open;
    },
    true,
  );
  /** Hoje, com o que marcar; os próximos dias ficam recolhidos. */
  function dayBox() {
    const [d, ...rest] = L.weekPlan(DB, acc(), each);
    const done = doneToday();
    const rows = d.tasks
      .map((t) => {
        const [title, sub] = jobTitle(t);
        return `<label class="task"><input type="checkbox" data-task="${t.key}" data-resin="${t.resin}" ${t.bid ? `data-boss="${t.bid}"` : ""} ${done.includes(t.key) ? "checked" : ""} />${taskPic(t)}<span><strong>${esc(title)}</strong>${DB.fams[t.fam] || t.t === "art" ? `<small>${esc(sub.replace("Domínio: ", ""))}</small>` : ""}</span>${faces(t.who)}<b>${t.runs}×<small>${num(t.resin)}</small></b></label>`;
      })
      .join("");
    // dias seguidos com as mesmas tarefas viram uma linha só
    const next = [];
    for (const x of rest) {
      const key = x.tasks.map((t) => t.key).join();
      const last = next[next.length - 1];
      if (last && last.key === key) last.to = x.weekday;
      else next.push({ key, from: x.weekday, to: x.weekday, tasks: x.tasks });
    }
    while (next.length && !next[next.length - 1].tasks.length) next.pop();
    const short3 = (n) => DAYS[n].slice(0, 3);
    const lines = next
      .slice(0, 5)
      .map(
        (x) =>
          `<li><b>${short3(x.from)}${x.to === x.from ? "" : " a " + short3(x.to)}</b><div>${x.tasks.map((t) => `<span>${taskPic(t)}${esc(jobTitle(t)[0])}${t.who.map(face).join("")}</span>`).join("") || '<span class="dim">Nada para farmar</span>'}</div></li>`,
      )
      .join("");
    return `<div class="today"><div class="row"><h2>${DAYS[d.weekday]}</h2><span class="dim push">${L.DAY - d.left} de ${L.DAY} de resina</span></div>${rows || '<p class="dim">Nada para farmar hoje.</p>'}${lines ? `<details class="later" ${later ? "open" : ""}><summary>Próximos dias</summary><ul class="next">${lines}</ul></details>` : ""}</div>`;
  }
  /** O que falta juntar, em ícones; passando de `max`, "+n". */
  function lacks(r, max) {
    const list = Object.keys(r.miss)
      .filter((id) => +id !== L.MORA)
      .map((id) => icon(id, short(r.miss[id])));
    if (r.cexp) list.push(icon(104003, short(Math.ceil(r.cexp / 20000))));
    if (r.wexp) list.push(icon(104013, short(Math.ceil(r.wexp / 10000))));
    if (r.miss[L.MORA]) list.push(icon(L.MORA, short(r.miss[L.MORA])));
    const over = list.length - max;
    return (
      (over > 0 ? list.slice(0, max - 1) : list).join("") +
      (over > 0 ? `<span class="more">+${over + 1}</span>` : "")
    );
  }
  let sort = "ordem";
  let seek = "";
  let element = "";
  const shown = (c) =>
    (!element || elOf(c.id) === element) &&
    (!seek.trim() || plain(c.n + " " + c.en).includes(plain(seek.trim())));
  const byRarity = (x, y) => y.r - x.r || x.n.localeCompare(y.n, "pt");
  const GROUPS = [
    ["up", "Upando"],
    ["art", "Artefatos"],
    ["later", "Algum dia"],
    ["done", "Completos"],
    ["none", "Não tenho"],
  ];
  let group = null;
  // Ordem para passar de um personagem a outro: a do Início, aba por aba. Fica
  // parada enquanto a pessoa passa, mesmo que as edições mudem a ordem lá.
  let walk = null;
  function walkList(id) {
    const all = () =>
      Object.entries(groups(true))
        .filter(([k]) => k !== "none")
        .flatMap((x) => x[1]);
    const list = all();
    if (list.includes(id)) return list;
    // aberto por outro caminho, fora do filtro do Início: vale a lista inteira
    const keep = [seek, element];
    seek = element = "";
    const full = all();
    [seek, element] = keep;
    return full;
  }
  /** Personagem anterior e o próximo, no topo da página. */
  function walkBar(id) {
    walk = walk || walkList(id);
    const a = acc();
    const list = walk.filter((x) => a.have[x] || idx(x) >= 0);
    const i = list.indexOf(id);
    const to = (x, prev) =>
      x
        ? `<button type="button" class="btn" data-do="walk" data-v="${x}" aria-label="${prev ? "Anterior" : "Próximo"}: ${esc(CH[x].n)}">${prev ? "<i>←</i>" : ""}${face(x)}<span>${esc(CH[x].n)}</span>${prev ? "" : "<i>→</i>"}</button>`
        : "<span></span>";
    return i < 0
      ? ""
      : `<div class="walk" role="navigation" aria-label="Personagens">${to(list[i - 1], true)}${to(list[i + 1])}</div>`;
  }
  /**
   * Os personagens de cada aba, já filtrados e na ordem de exibição; com `ids`,
   * só os códigos.
   */
  function groups(ids) {
    const a = acc();
    const out = { up: [], art: [], later: [], done: [], none: [] };
    const plans = L.order(a).filter((i) => shown(CH[a.plans[i].id]));
    const score = (i) => each[i].progress + (each[i].ready ? 1 : 0);
    if (sort === "progresso") plans.sort((x, y) => score(y) - score(x));
    if (sort === "nome")
      plans.sort((x, y) =>
        CH[a.plans[x].id].n.localeCompare(CH[a.plans[y].id].n, "pt"),
      );
    plans.forEach((i) => {
      const { id } = a.plans[i];
      const k = phaseOf(i);
      const card = k === "up" && !seek.trim() ? upCard : charCard;
      out[k].push(ids ? id : card(id));
    });
    DB.chars
      .filter((c) => idx(c.id) < 0 && shown(c))
      .sort(byRarity)
      .forEach((c) => {
        const own = a.have[c.id];
        if (ids) return own && out.later.push(c.id);
        const top = `${back(c.id)}${face(c.id)}<h3>${esc(c.n)}</h3>`;
        if (own)
          out.later.push(
            `<button type="button" class="char ${elOf(c.id)}" data-do="new" data-v="${c.id}">${top}<p>${own.lv ? "Nível " + lvText(own.lv, own.up, own.ask) : "Sem meta"}</p></button>`,
          );
        else
          out.none.push(
            `<div class="char none ${elOf(c.id)}">${top}<button type="button" class="btn" data-do="got" data-v="${c.id}" aria-label="Peguei ${esc(c.n)}">Peguei</button></div>`,
          );
      });
    return out;
  }
  function roster() {
    const g = groups();
    // sem escolha da pessoa, abre a primeira aba com alguém
    const cur =
      group || ["up", "art", "later", "none"].find((k) => g[k].length) || "up";
    const grid = (list) => `<div class="chars">${list.join("")}</div>`;
    // a busca procura em todas as abas
    if (seek.trim())
      return (
        GROUPS.filter(([k]) => g[k].length)
          .map(([k, n]) => section(n, grid(g[k])))
          .join("") || '<p class="dim">Nenhum personagem com esse nome.</p>'
      );
    return `<div class="seg tabs">${GROUPS.map(([k, n]) => `<button type="button" data-do="group" data-v="${k}" aria-pressed="${k === cur}">${n} <small>${g[k].length}</small></button>`).join("")}</div>${cur === "up" && queue().length > 3 ? '<div class="row sortup"><button type="button" class="btn" data-do="sortup">Mudar a ordem</button></div>' : ""}${g[cur].length ? (cur === "up" ? `<div class="ups">${g.up.join("")}</div>` : grid(g[cur])) : '<p class="dim">Ninguém aqui.</p>'}`;
  }
  // ---------- lembrete de backup ----------
  const SAVED = "genshin-farm:backup";
  const saved = () => {
    try {
      return JSON.parse(localStorage.getItem(SAVED)) || null;
    } catch {
      return null;
    }
  };
  const setSaved = (v) => {
    try {
      localStorage.setItem(SAVED, JSON.stringify(v));
    } catch {
      // sem armazenamento, sem lembrete
    }
  };
  function backupNote() {
    if (!acc().plans.length) return "";
    const s = saved();
    // a contagem começa na primeira visita com personagens
    if (!s) return (setSaved({ at: 0, from: Date.now() }), "");
    const days = Math.floor((Date.now() - (s.at || s.from)) / 864e5);
    if (days < 14 || (s.wait || 0) > Date.now()) return "";
    return `<div class="note"><span>${s.at ? `Último backup há ${days} dias` : "Você ainda não salvou um backup"}</span><button type="button" class="btn" data-do="backup">Salvar backup</button><button type="button" class="btn" data-do="later7">Depois</button></div>`;
  }
  const SPANS = [
    [1, "Hoje"],
    [3, "3 dias"],
    [7, "7 dias"],
    [30, "30 dias"],
  ];
  const tens = (n) => num(Math.round(n / 10) * 10);
  /** O que andou nos últimos dias: níveis, resina e o que entrou no estoque. */
  function viewProgress() {
    const a = acc();
    const span = a.opt.span || 3;
    const x = L.progressOf(
      DB,
      a,
      L.addDays(L.gameDate(a.opt.server), 1 - span),
    );
    if (!x || !a.plans.length)
      return '<div class="empty"><h2>Ninguém para acompanhar ainda</h2><a class="btn aslink" href="#inicio">Escolher personagem</a></div>';
    const at = (k, v) => (k[0] === "t" ? v : lvText(...v));
    const rows = x.rows
      .sort((p, q) => q.ups.length - p.ups.length || q.resin - p.resin)
      .map((r) => {
        const ups = r.ups.map(
          ([k, from, to]) =>
            `<span>${goalName(k)} <b>${at(k, from)} → ${at(k, to)}</b></span>`,
        );
        return `<a class="step" href="#p-${r.id}">${face(r.id)}<div><strong>${esc(CH[r.id].n)}</strong>${ups.length ? `<small>${ups.join("")}</small>` : ""}</div>${r.resin >= 10 ? `<b>−${tens(r.resin)}<small>de resina</small></b>` : ""}</a>`;
      });
    const last = a.log.length - 1;
    const gain =
      last > 0 && x.log
        ? Object.entries(L.changes(a.log, x.log - 1, last).gain)
            .filter(([id]) => DB.mats[id])
            .sort((p, q) => DB.mats[q[0]].r - DB.mats[p[0]].r || q[1] - p[1])
        : [];
    const facts = [
      x.resin >= 10 &&
        `<span><b>${tens(x.resin)}</b> de resina adiantada</span>`,
      x.spent > 0 &&
        `<span><b>${num(x.spent)}</b> de resina marcada no plano</span>`,
    ].filter(Boolean);
    return `<section class="progress"><div class="row"><h1>Progresso</h1><span class="dim">Desde ${dayMonth(x.since)}</span><div class="seg push" role="group" aria-label="Período">${SPANS.map(([n, t]) => `<button type="button" data-do="span" data-v="${n}" aria-pressed="${n === span}">${t}</button>`).join("")}</div></div>
      ${facts.length ? `<p class="facts">${facts.join("")}</p>` : ""}
      ${rows.length ? `<h2>Quem avançou</h2><div class="steps">${rows.join("")}</div>` : ""}
      ${
        gain.length
          ? `<h2>Ganhou</h2><div class="ics gain">${gain
              .map(([id, n]) => icon(id, "+" + short(n)))
              .join("")}</div>`
          : ""
      }
      ${facts.length || rows.length || gain.length ? "" : '<p class="dim">Nada mudou.</p>'}</section>`;
  }
  function viewHome() {
    const a = acc();
    const main = focusId();
    const top = main
      ? hero(
          main,
          `<a class="btn aslink" href="#p-${main}">Ver ficha</a><button type="button" class="btn" data-do="pick">Trocar foco</button>`,
          dayBox(),
        )
      : a.plans.length
        ? `<div class="hero split"><div class="info"><h1>Quem é o foco agora?</h1><div class="row"><button type="button" class="btn main" data-do="pick">Escolher personagem</button></div></div>${dayBox()}</div>`
        : `<div class="hero"><h1>Marque quem você tem</h1><div class="row"><button type="button" class="btn main" data-do="import">Importar arquivo</button></div></div>`;
    const options = (list, v) =>
      list
        .map(
          ([k, n]) =>
            `<option value="${k}" ${k === v ? "selected" : ""}>${n}</option>`,
        )
        .join("");
    return (
      backupNote() +
      `<div class="home">${top}</div>` +
      `<section class="filters"><input id="seek" type="search" placeholder="Buscar personagem" aria-label="Buscar personagem" value="${esc(seek)}" />
        <select id="element" aria-label="Elemento">${options([["", "Todos os elementos"], ...Object.entries(EL)], element)}</select>
        <select id="sort" aria-label="Ordenar">${options(
          [
            ["ordem", "Pela ordem"],
            ["progresso", "Mais perto da meta"],
            ["nome", "Por nome"],
          ],
          sort,
        )}</select></section><div id="roster">${roster()}</div>`
    );
  }

  // ---------- Ficha ----------
  const weaponPic = (w) =>
    `<div class="ic r${w.r}">${sprite("weapons", w.id, w.n)}</div>`;
  /** Ícone de um talento: 0 ataque normal (igual por arma), 1 e 2 do personagem. */
  const skillPic = (id, k) =>
    `<span class="sk">${sprite(
      "skills",
      k ? id + (CH[id].vars ? elOf(id) : "") + "se"[k - 1] : CH[id].w,
      TAL[k],
    )}</span>`;
  const stars = (n) =>
    `<span class="stars r${n}" role="img" aria-label="${n} estrelas">${"★".repeat(n)}</span>`;
  /** Texto da passiva no refinamento `ref` (1 a 5), com os valores em destaque. */
  const passive = (w, ref) =>
    Array.isArray(w.pt)
      ? esc(w.pt[ref - 1])
      : esc(w.pt).replace(
          /\{(\d+)\}/g,
          (_, k) => `<b>${esc(w.pv[k][ref - 1])}</b>`,
        );
  const weaponStats = (w) =>
    `<div class="attrs"><div><span>ATQ no nível 90</span><b>${w.atk}</b></div><div><span>${esc(w.st)}</span><b>${esc(w.sv)}</b></div></div>`;
  // do mais novo ao mais antigo; na mesma versão, por nome
  const newest = (x, y) =>
    DB.versions[y.v].localeCompare(DB.versions[x.v]) ||
    x.n.localeCompare(y.n, "pt");
  const since = (x) =>
    `<p class="dim">Versão ${x.v} · ${dayMonth(DB.versions[x.v])} de ${DB.versions[x.v].slice(0, 4)}</p>`;
  const PIECES = [4, 2, 5, 1, 3]; // flor, pluma, areia, cálice, tiara
  const piecesIn = (s) => (s.p1 ? [3] : PIECES); // há sets só de tiara
  const setPic = (s, n = piecesIn(s)[0], r = s.r || 5) =>
    `<div class="ic r${r}">${sprite("sets", `${s.id}${n}`, s.n)}</div>`;
  const setText = (s) =>
    `<div class="fx">${[
      ["1 peça", s.p1],
      ["2 peças", s.p2],
      ["4 peças", s.p4],
    ]
      .filter((x) => x[1])
      .map(([n, t]) => `<p><b>${n}</b>${esc(t)}</p>`)
      .join("")}</div>`;
  const setPlace = (s) =>
    s.dom ? `<p class="dim">${esc("Domínio: " + s.place)}</p>` : "";
  /** A arma no Farm: qual é e o refinamento; o nível fica na linha da meta. */
  function weaponHead(p) {
    const w = L.weaponOf(DB, p.wp);
    const ref = p.wp.ref || 1;
    return `<div class="arm">${w.id ? weaponPic(w) : ""}<div><h3>${esc(w.n || "Arma a definir")}</h3>${stars(w.r)}</div>${
      w.id
        ? `<div class="seg refs" role="group" aria-label="Refinamento">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-do="refine" data-v="${p.id}:${n}" aria-pressed="${n === ref}">R${n}</button>`).join("")}</div>`
        : ""
    }<button type="button" class="btn" data-do="weapons" data-v="${p.id}">Trocar</button></div>`;
  }
  /** Põe na build os sets que as peças formam. */
  function useDetected(p) {
    const d = L.detectSets(piecesOf(p));
    if (!d) return;
    p.art.set = d[0];
    delete p.art.mix;
    delete p.art.set2;
    if (d[1]) {
      p.art.mix = true;
      p.art.set2 = d[1];
    }
  }
  /** O set da build: um de 4 peças ou dois de 2. */
  function setBox(p) {
    const s = setOf(p);
    if (!s)
      return `<button type="button" class="btn" data-do="sets" data-v="${p.id}">Escolher set</button>`;
    const mix = !!p.art.mix;
    const two = mix && p.art.set2 && setById(p.art.set2);
    const mode = `<div class="seg refs" role="group" aria-label="Combinação">${[
      [0, "4 peças"],
      [1, "2 + 2"],
    ]
      .map(
        ([k, n]) =>
          `<button type="button" data-do="mix" data-v="${p.id}:${k}" aria-pressed="${!!k === mix}">${n}</button>`,
      )
      .join("")}</div>`;
    const found = L.detectSets(piecesOf(p));
    const same =
      found && [...found].sort().join() === [...L.setsOf(p)].sort().join();
    const tip = !found
      ? ""
      : same
        ? '<p class="dim">Identificado pelas peças</p>'
        : `<div class="row tip"><span>Pelas peças: <b>${esc(found.map((x) => setById(x).n).join(" + "))}</b></span><button type="button" class="btn push" data-do="detect" data-v="${p.id}">Usar</button></div>`;
    const half = (x, act) =>
      x
        ? `<div class="top half">${setPic(x)}<div><h3>${esc(x.n)}</h3>${setPlace(x)}</div><button type="button" class="btn" data-do="${act}" data-v="${p.id}">Trocar</button></div>`
        : `<button type="button" class="btn" data-do="${act}" data-v="${p.id}">Escolher o segundo set</button>`;
    if (mix)
      return `<article class="gear">${mode}${half(s, "sets")}${half(two, "sets2")}${tip}</article>`;
    return `<article class="gear">${mode}<div class="top"><div><h3>${esc(s.n)}</h3>${setPlace(s)}</div><button type="button" class="btn" data-do="sets" data-v="${p.id}">Trocar</button></div>
      <div class="ics five">${piecesIn(s)
        .map((n) => setPic(s, n))
        .join("")}</div>${tip}</article>`;
  }
  const PARTS = [
    ["sum", "Resumo"],
    ["farm", "Farm"],
    ["art", "Artefatos"],
    ["tips", "Dicas"],
  ];
  let part = "sum";
  const goalName = (k) =>
    k === "lv" ? "Nível" : k === "wp" ? "Arma" : TAL[+k[1]];
  /**
   * "12/83": o que já tem para esta meta e o que ela pede. Completo, mostra tudo
   * o que há no estoque ("5/2"); o que fecha por conversão conta como completo.
   */
  const tally = (id, need, miss) => {
    // os livros e minérios de EXP valem uns pelos outros: conta tudo no maior
    const exp = { 104003: L.CEXP, 104013: L.WEXP }[id];
    const own = exp
      ? Math.floor(L.expIn(acc().stock, exp) / exp[0][1])
      : acc().stock[id] || 0;
    const have = miss ? need - miss : Math.max(own, need);
    const round = (n) =>
      n >= 1e7
        ? Math.floor(n / 1e6) + "M"
        : n >= 1e3 && n < 1e4
          ? (Math.floor(n / 100) / 10).toString().replace(".", ",") + "k"
          : short(n);
    const text = round(have) + "/" + round(need);
    return `<div class="tally${miss ? "" : " full"}${text.length > 7 ? " long" : ""}">${icon(id, text).replace("<b>" + round(have), "<b><em>" + round(have) + "</em>")}</div>`;
  };
  const resinText = (g) =>
    g.resin
      ? `<b>${num(Math.max(10, Math.round(g.resin / 10) * 10))}</b> de resina`
      : g.progress < 1
        ? "Falta coletar"
        : '<span class="ok">Tem tudo</span>';
  const readAt = (p, k) =>
    k[0] === "t" ? p.tal[+k[1]][0] : lvText(p[k].from, p[k].up);
  /** Uma meta: nome, resina, − atual + → − meta + e barra. */
  function goalBits(p, g) {
    const v = `${p.id}:${g.k}`;
    const o = g.k === "lv" ? p.lv : g.k === "wp" ? p.wp : null;
    const t = o ? null : p.tal[+g.k[1]];
    const name = goalName(g.k);
    const ask = !!(o && o.ask);
    const top = o ? o.to === 90 : t[1] === 10;
    const low = o ? !L.prevLevel(o) : t[0] === 1;
    const b = (act, d, sign, label, off, on) =>
      `<button type="button" ${on ? 'class="on"' : ""} data-do="${act}" data-v="${v}:${d}" aria-label="${label}: ${name}" title="${label}" ${off ? "disabled" : ""}>${sign}</button>`;
    const pick = (side, label) =>
      `<label><small>${label}</small><select data-set="${v}:${side}" aria-label="${label}: ${name}">${(o ? levelOptions : talentOptions)(o || t, side === "to")}</select></label>`;
    return `<h3>${t ? skillPic(p.id, +g.k[1]) : ""}${g.k === "wp" ? "Nível da arma" : name}</h3><p class="res">${g.step ? resinText(g) : '<span class="ok">Na meta</span>'}</p>
      <div class="to"><span>${b("level", -1, "−", "Voltar um nível", low || ask)}${pick("from", "Atual")}${b("level", 1, "+", g.ready ? "Upei um nível (dá para upar agora)" : "Upei um nível", !g.step || ask, g.ready && !ask)}${b("level", "max", "»", "Upei até a meta", !g.step || ask)}</span><i aria-hidden="true">→</i><span>${b("goal", -1, "−", "Diminuir a meta", !g.step)}${pick("to", "Meta")}${b("goal", 1, "+", "Aumentar a meta", top)}${b("goal", "max", "»", "Meta no máximo", top)}</span></div>
      ${meter(g.progress)}${ask ? `<div class="ask"><span>Já ascendeu no ${o.from}?</span><button type="button" class="btn" data-do="asc" data-v="${p.id}:0">Não</button><button type="button" class="btn" data-do="asc" data-v="${p.id}:1">Sim</button></div>` : ""}${
        p.owe && p.owe[g.k]
          ? `<div class="ask"><span>Descontar do estoque?</span><button type="button" class="btn" data-do="pay" data-v="${v}:0">Não</button><button type="button" class="btn" data-do="pay" data-v="${v}:1">Sim</button></div>`
          : ""
      }`;
  }
  /** Materiais de uma ou mais metas, somados; primeiro o que falta. */
  function goalMats(goals) {
    const all = {};
    const put = (id, need, miss) => {
      if (!need) return;
      const m = (all[id] = all[id] || [0, 0]);
      m[0] += need;
      m[1] += miss;
    };
    for (const g of goals) {
      for (const id in g.need) put(id, g.need[id], g.miss[id] || 0);
      put(104003, Math.ceil(g.cexp / 20000), Math.ceil(g.missC / 20000));
      put(104013, Math.ceil(g.wexp / 10000), Math.ceil(g.missW / 10000));
    }
    const list = Object.entries(all).sort((x, y) => !x[1][1] - !y[1][1]);
    return list.length
      ? `<div class="ics">${list.map(([id, m]) => tally(id, ...m)).join("")}</div>`
      : "";
  }
  const goalRow = (p, g) =>
    `<article class="goal">${g.k === "wp" ? weaponHead(p) : ""}<div class="aim">${goalBits(p, g)}</div>${goalMats([g])}</article>`;
  /** Os três talentos num cartão só. */
  function talentBox(p, goals) {
    const mine = goals.filter((g) => g.k[0] === "t");
    return `<article class="goal">${mine.map((g) => `<div class="aim">${goalBits(p, g)}</div>`).join("")}${goalMats(mine)}</article>`;
  }
  /** Só o Viajante: elemento e gêmeo. */
  function twinBox(p) {
    const c = CH[p.id];
    if (!c.vars) return "";
    const els = Object.keys(c.vars).map((e) => option(e, EL[e], elOf(p.id)));
    return `<fieldset><label>Elemento<select data-el="${p.id}">${els.join("")}</select></label><label>Gêmeo<select data-twin="${p.id}">${option("M", "Aether", acc().opt.twin)}${option("F", "Lumine", acc().opt.twin)}</select></label></fieldset>`;
  }
  /** O que passar na bancada para as metas: 3 de um nível → 1 do seguinte. */
  function convBox({ made, swap, mora, forge, forged }) {
    const one = (from, to) =>
      `<div class="conv">${from.map((x) => icon(...x)).join('<i aria-hidden="true">+</i>')}<i aria-hidden="true">→</i>${icon(...to)}</div>`;
    const list = Object.keys(made).map((id) => {
      const ids = DB.fams[DB.mats[id].f].ids;
      return one(
        [[ids[ids.indexOf(+id) - 1], num(made[id] * 3)]],
        [id, num(made[id])],
      );
    });
    for (const [from, to, n] of swap)
      list.push(
        one(
          [
            [from, num(n)],
            [L.SOLVENT_ID, num(n)],
          ],
          [to, num(n)],
        ),
      );
    for (const [from, q, to, n] of forge)
      list.push(one([[from, num(q)]], [to, num(n)]));
    const days = Math.ceil(forged / L.FORGE_DAY);
    return section(
      "Converter",
      list.length && `<div class="convs">${list.join("")}</div>`,
      mora
        ? `<span class="dim push">${num(mora)} de Mora${days > 1 ? ` · ${days} dias de forja` : ""}</span>`
        : "",
    );
  }
  function partFarm(p, r, i) {
    const goals = L.goalsOf(DB, p, r, L.worldLevel(acc()));
    const row = (k) =>
      goalRow(
        p,
        goals.find((g) => g.k === k),
      );
    const rows =
      twinBox(p) +
      row("lv") +
      (p.wp
        ? row("wp")
        : `<article class="goal"><div class="aim"><h3>Arma</h3><button type="button" class="btn" data-do="weapons" data-v="${p.id}">Escolher arma</button></div></article>`) +
      talentBox(p, goals);
    const free = Object.keys(r.miss).filter(
      (m) => !r.jobs.some((j) => j.mats.includes(+m)),
    );
    const world =
      free.map((m) => icon(m, short(r.miss[m]))).join("") +
      (r.wexp ? icon(104013, short(Math.ceil(r.wexp / 10000))) : "");
    return (
      `<section class="goals">${rows}</section>` +
      convBox(r.conv) +
      section(
        "Onde farmar",
        r.jobs.length &&
          `<div class="cards">${r.jobs.map((j) => card(j, r.miss, r.cexp)).join("")}</div>`,
        when[i] && when[i].days[0] > r.resin / L.DAY + 3
          ? `<span class="dim push">Mais demorado: ${esc(jobTitle(when[i].last)[0])}</span>`
          : "",
      ) +
      section("Sem resina", world && `<div class="ics">${world}</div>`)
    );
  }
  function partArt(p) {
    const now = p.art ? p.art.s : "no";
    return (
      `<div class="build">${section("Set", setBox(p))}${section(
        "Como estão",
        `<div class="seg">${ART.map(([k, n]) => `<button type="button" data-do="art" data-v="${p.id}:${k}" aria-pressed="${k === now}">${n}</button>`).join("")}</div>`,
      )}</div>` + section("Peças", pieceCards(p))
    );
  }
  /** O que não é do dia a dia: fila, prioridade, editar e apagar. */
  function openMore(id) {
    const a = acc();
    const p = a.plans[idx(id)];
    const b = (act, v, name, off) =>
      `<button type="button" class="btn" data-do="${act}" data-v="${v}" ${off ? "disabled" : ""}>${name}</button>`;
    open(`<div class="stack menu"><div class="row"><h2>${esc(CH[id].n)}</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      ${b("allmax", id, "Metas no máximo")}
      ${b("remove", id, "Apagar metas")}${b("drop", id, "Não tenho")}</div>`);
  }
  function viewChar(id) {
    const i = idx(id);
    const p = acc().plans[i];
    return (
      `<div class="page ${elOf(id)}">` +
      walkBar(id) +
      hero(
        id,
        focusButton(i) +
          `<button type="button" class="btn" data-do="more" data-v="${id}">Mais</button>`,
        "",
        true,
      ) +
      `<div class="parts">${PARTS.map(([k, n]) => `<button type="button" data-do="part" data-v="${k}" aria-pressed="${k === part}">${n}</button>`).join("")}</div>` +
      (part === "sum"
        ? partSum(p)
        : part === "art"
          ? partArt(p)
          : part === "tips"
            ? partTips(p) + teamBox(p)
            : partFarm(p, each[i], i)) +
      "</div>"
    );
  }

  // ---------- Farm ----------
  let day = null;
  function viewFarm() {
    const today = L.gameDay(acc().opt.server);
    if (day === null) day = today;
    const list = (types, open) =>
      sum.jobs
        .filter(
          (j) =>
            types.includes(j.t) && (!open || DB.fams[j.fam].days.includes(day)),
        )
        .map((j) => ({ j, people: who(j) }))
        .sort(
          (x, y) =>
            L.order(acc()).indexOf(idx(x.people[0])) -
            L.order(acc()).indexOf(idx(y.people[0])),
        )
        .map(({ j, people }) => card(j, sum.miss, sum.exp.missC, people))
        .join("");
    const cards = (h, html) =>
      section(h, html && `<div class="cards">${html}</div>`);
    return (
      `<div class="days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" data-do="day" data-v="${d}" aria-pressed="${d === day}">${DAYS[d].slice(0, 3)}${d === today ? "<small>hoje</small>" : ""}</button>`).join("")}</div>` +
      cards("Livros de talento", list(["book"], true)) +
      cards("Materiais de arma", list(["wmat"], true)) +
      cards("Chefes semanais", list(["week"])) +
      cards("Chefes normais", list(["boss", "gem"])) +
      cards("Linhas Ley", list(["mora", "cexp"])) +
      gainBox()
    );
  }

  // ---------- O que falta ----------
  let showAll = false;
  function viewMissing() {
    const names = {
      book: "Livros de talento",
      wmat: "Materiais de arma",
      week: "Chefes semanais",
      boss: "Chefes normais",
      gem: "Pedras",
      mora: "Mora",
      cexp: "EXP de personagem",
    };
    const by = {};
    sum.jobs.forEach((j) => (by[j.t] = (by[j.t] || 0) + j.resin));
    const bars = Object.entries(by).sort((x, y) => y[1] - x[1]);
    const e = sum.exp;
    const row = (id, need, have, miss) =>
      !need || (!miss && !showAll)
        ? ""
        : `<div class="line">${icon(id)}<div>${esc(DB.mats[id].n)}<br /><span class="dim">${short(have)} de ${short(need)}</span></div><b class="${miss ? "hot" : "ok"}">${miss ? short(miss) : "ok"}</b></div>`;
    /** Uma fonte: o que falta dela, onde e quanto custa. */
    const source = (j) => {
      const [name, sub] = jobTitle(j);
      // nos domínios, o nome é o do item, que já está na lista
      const place = DB.fams[j.fam] && DB.fams[j.fam].dom ? "" : name;
      const ids =
        j.t === "cexp" ? [104003] : j.mats.filter((id) => sum.miss[id]);
      const lack = (id) =>
        j.t === "cexp" ? Math.ceil(e.missC / 20000) : sum.miss[id];
      const have = (id) =>
        j.t === "cexp" ? Math.floor(e.haveC / 20000) : acc().stock[id] || 0;
      const need = (id) =>
        j.t === "cexp" ? Math.ceil(e.cexp / 20000) : sum.need[id];
      const names = ids
        .map(
          (id) =>
            `<li>${esc(DB.mats[id].n)} <span class="dim">${short(have(id))} de ${short(need(id))}</span></li>`,
        )
        .join("");
      return `<article class="src"><div class="ics">${ids.map((id) => icon(id, short(lack(id)))).join("")}</div>
        <div><ul>${names}</ul><p class="dim">${esc([place, sub, daysOf(j)].filter(Boolean).join(" · "))}</p></div>${cost(j)}</article>`;
    };
    const TAB_JOBS = {
      base: ["mora", "cexp"],
      book: ["book"],
      boss: ["week", "boss"],
      gem: ["gem"],
      wmat: ["wmat"],
    };
    const groups = TABS.map(([t, name]) => {
      const jobs = sum.jobs
        .filter((j) => (TAB_JOBS[t] || []).includes(j.t))
        .sort((x, y) => y.resin - x.resin);
      const shownIds = new Set(jobs.flatMap((j) => j.mats.map(String)));
      // o que não gasta resina ou já está completo
      const rest =
        t === "base"
          ? (shownIds.has(String(L.MORA))
              ? ""
              : row(
                  L.MORA,
                  sum.need[L.MORA],
                  acc().stock[L.MORA] || 0,
                  sum.miss[L.MORA],
                )) +
            (e.missC
              ? ""
              : row(
                  104003,
                  Math.ceil(e.cexp / 20000),
                  Math.floor(e.haveC / 20000),
                  0,
                )) +
            row(
              104013,
              Math.ceil(e.wexp / 10000),
              Math.floor(e.haveW / 10000),
              Math.ceil(e.missW / 10000),
            )
          : matsOf(t)
              .filter((id) => !shownIds.has(id) || !sum.miss[id])
              .map((id) =>
                row(id, sum.need[id], acc().stock[id] || 0, sum.miss[id]),
              )
              .join("");
      const total = jobs.reduce((n, j) => n + j.resin, 0);
      return section(
        name,
        (jobs.length
          ? `<div class="srcs">${jobs.map(source).join("")}</div>`
          : "") + (rest ? `<div class="grid">${rest}</div>` : ""),
        total ? `<span class="dim push">${num(total)} de resina</span>` : "",
      );
    }).join("");
    const active = when.filter((w, i) => w && !acc().plans[i].off);
    const end = [0, 1].map((k) =>
      active.reduce((m, w) => (w.date[k] > m ? w.date[k] : m), ""),
    );
    const far = [0, 1].map((k) => Math.max(0, ...active.map((w) => w.days[k])));
    return (
      `<section class="figs"><div><b>${range(...sum.range)}</b>de resina</div>${active.length ? `<div><b>${range(...far)}</b>dias</div><div><b>${dates(end)}</b>tudo pronto</div>` : ""}</section>` +
      section(
        "Para onde vai a resina",
        bars.length &&
          `<div class="bars">${bars.map(([t, n]) => `<div><span>${names[t]}</span><i style="width:${(n / bars[0][1]) * 100}%"></i><b>${num(n)}</b></div>`).join("")}</div>`,
      ) +
      `<section><label class="row"><input type="checkbox" id="showall" ${showAll ? "checked" : ""} /> Mostrar também o que já tenho</label></section>` +
      groups
    );
  }

  // ---------- Estoque ----------
  let find = "";
  let sub = "itens"; // Estoque: "itens" ou "leitor"
  let tab = "base";
  let onlyFocus = false;
  const matsOf = (t) =>
    Object.keys(DB.mats)
      .filter((id) => tabOf(id) === t)
      .sort((x, y) => (DB.mats[x].f ?? 0) - (DB.mats[y].f ?? 0) || x - y);
  const REGIONS = [
    ...new Set(
      Object.values(DB.mats)
        .filter((m) => m.t === "local")
        .map((m) => m.reg.replace(/^Especialidade d[eao]s? /, "")),
    ),
  ];
  /** A parte da aba em que um material aparece, na ordem em que vêm. */
  const SECTIONS = [
    "",
    "Para forjar",
    ...REGIONS,
    "Coroa e missão",
    "Chefes semanais",
    "Solvente dos Sonhos",
    "Chefes de mundo",
  ];
  function sectionOf(m) {
    const f = m.f !== undefined && DB.fams[m.f];
    if (f) return f.reg || "";
    return (
      {
        local: (m.reg || "").replace(/^Especialidade d[eao]s? /, ""),
        ore: "Para forjar",
        crown: "Coroa e missão",
        week: "Chefes semanais",
        solvent: "Solvente dos Sonhos",
        boss: "Chefes de mundo",
      }[m.t] || ""
    );
  }
  function stockRows() {
    const q = plain(find.trim());
    if (tab === "arms" && !q) return armRows();
    const key = q.replace(/[^a-z0-9]/g, "");
    const foc = new Set();
    let exp = false;
    if (onlyFocus && focusId()) {
      const r = each[idx(focusId())];
      Object.keys(r.need).forEach((m) =>
        foc.add(DB.mats[m].f === undefined ? "m" + m : "f" + DB.mats[m].f),
      );
      exp = true;
    }
    // junta os níveis do mesmo item (família) e os drops do mesmo chefe semanal
    const groups = new Map();
    for (const id of q ? Object.keys(DB.mats) : matsOf(tab)) {
      const m = DB.mats[id];
      if (q && !plain(m.n).includes(q) && !(key && m.k.includes(key))) continue;
      const g =
        m.f !== undefined
          ? "f" + m.f
          : m.t === "week"
            ? "w" + m.bid
            : ["cexp", "wexp", "ore"].includes(m.t)
              ? m.t
              : "m" + id;
      if (
        onlyFocus &&
        !(
          foc.has(g) ||
          foc.has("m" + id) ||
          (exp && ["cexp", "wexp", "ore"].includes(m.t))
        )
      )
        continue;
      if (!groups.has(g))
        groups.set(g, {
          sec: sectionOf(m),
          ids: [],
        });
      if (m.f !== undefined) groups.get(g).ids = DB.fams[m.f].ids;
      else groups.get(g).ids.push(id);
    }
    const name = (g, ids) =>
      g[0] === "w" && g !== "wexp"
        ? DB.mats[ids[0]].boss
        : g === "cexp"
          ? "EXP de personagem"
          : g === "wexp"
            ? "EXP de arma"
            : DB.mats[ids[ids.length - 1]].n;
    const tile = (id) => {
      const m = DB.mats[id];
      const lack = sum.miss[id];
      return `<div class="ic r${m.r}${+id === L.MORA ? " wide" : ""}" data-mat="${id}">${sprite("mats", id, m.n)}${lack ? `<span class="lack">-${short(lack)}</span>` : ""}<input id="s${id}" data-mat="${id}" type="number" min="0" inputmode="numeric" aria-label="${esc(m.n)}" value="${acc().stock[id] || 0}" /></div>`;
    };
    const html = {};
    groups.forEach(({ ids, sec }, g) => {
      const box = `<article class="fam">${g === "ore" || ids.includes(String(L.SOLVENT_ID)) ? "" : `<h3>${esc(name(g, ids))}</h3>`}<div>${ids.map(tile).join("")}</div></article>`;
      const to = (html[sec] = html[sec] || ["", ""]);
      to[
        ids.length > 1 || +ids[0] === L.MORA || sec === "Chefes semanais"
          ? 0
          : 1
      ] += box;
    });
    return (
      SECTIONS.filter((x) => html[x])
        .map((x) => {
          const [many, one] = html[x];
          return `<section>${x ? `<div class="row"><h2>${esc(x)}</h2></div>` : ""}${many ? `<div class="fams">${many}</div>` : ""}${one ? `<div class="fams one">${one}</div>` : ""}</section>`;
        })
        .join("") ||
      `<p class="dim">${q ? "Nenhum material com esse nome." : "Nada do foco nesta aba."}</p>`
    );
  }
  /** O dia no relógio da pessoa: "2026-12-31". */
  const today = () => {
    const d = new Date();
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
      .map((n) => String(n).padStart(2, "0"))
      .join("-");
  };
  /** "Atualizado há 9 dias", pela última leitura importada. */
  function freshness() {
    const last = acc().log[acc().log.length - 1];
    if (!last || !last.at) return "";
    const n = Math.round((Date.parse(today()) - Date.parse(last.at)) / 864e5);
    return `<p class="dim">Atualizado ${n < 1 ? "hoje" : n === 1 ? "ontem" : `há ${n} dias`}</p>`;
  }
  /** O que mudou entre duas leituras; `just`: acabou de importar. */
  function openChanges(i, j, just) {
    const { log } = acc();
    j = j ?? log.length - 1;
    i = i ?? j - 1;
    const c = L.changes(log, i, j);
    const label = (x) =>
      !x.at
        ? "Antes"
        : dayMonth(x.at) +
          (x.at.slice(0, 4) === today().slice(0, 4)
            ? ""
            : " de " + x.at.slice(0, 4));
    const pick = (name, now, from, to) =>
      `<label>${name === "de" ? "De" : "Até"}<select data-log="${name}">${log
        .map((x, n) => (n >= from && n <= to ? option(n, label(x), now) : ""))
        .join("")}</select></label>`;
    const order = TABS.map((t) => t[0]);
    const part = (title, o, sign, cls) => {
      const ids = Object.keys(o)
        .filter((id) => DB.mats[id])
        .sort(
          (x, y) =>
            order.indexOf(tabOf(x)) - order.indexOf(tabOf(y)) ||
            (DB.mats[x].f ?? 1e3) - (DB.mats[y].f ?? 1e3) ||
            x - y,
        );
      return ids.length
        ? `<h3>${title}</h3><div class="ics ${cls}">${ids.map((id) => icon(id, sign + short(o[id]))).join("")}</div>`
        : "";
    };
    const body =
      part("Ganhou", c.gain, "+", "gain") +
      part("Gastou no site", c.used, "−", "") +
      part("Caiu sem registro", c.lost, "−", "lost");
    open(`<div class="stack changes"><div class="row"><h2>O que mudou</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      <fieldset>${pick("de", i, 0, log.length - 2)}${pick("ate", j, i + 1, log.length - 1)}</fieldset>
      ${body || '<p class="dim">Nada mudou.</p>'}${just ? '<div class="row"><button type="button" class="btn" data-do="undo">Desfazer a importação</button></div>' : ""}</div>`);
    dlg.classList.add("wide");
  }
  const stockItems = () => `
    <input id="find" type="search" placeholder="Buscar em português ou inglês" aria-label="Buscar material" value="${esc(find)}" />
    <div class="seg tabs">${TABS.map(([k, n]) => `<button type="button" data-do="tab" data-v="${k}" aria-pressed="${k === tab && !find.trim()}">${n}</button>`).join("")}</div>
    ${focusId() && tab !== "arms" ? `<label class="row"><input type="checkbox" id="onlyfocus" ${onlyFocus ? "checked" : ""} /> Só do foco</label>` : ""}</section><div id="rows">${stockRows()}</div>`;
  const viewStock =
    () => `<section class="tools"><div class="row"><h2>Estoque</h2>${freshness()}${acc().log.length > 1 ? '<button type="button" class="btn push" data-do="changes">O que mudou</button>' : ""}<button type="button" class="btn ${acc().log.length > 1 ? "" : "push"}" data-do="import">Importar arquivo</button></div>
    <div class="seg subs">${[
      ["itens", "Itens"],
      ["leitor", "Leitor"],
    ]
      .map(
        ([k, n]) =>
          `<button type="button" data-do="sub" data-v="${k}" aria-pressed="${k === sub}">${n}</button>`,
      )
      .join(
        "",
      )}</div>${sub === "leitor" ? `</section>${viewScan()}` : stockItems()}`;

  // ---------- Janelas ----------
  const dlg = $("dlg");
  const open = (html) => {
    dlg.innerHTML = html;
    dlg.className = "";
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  };
  function openPick() {
    const a = acc();
    const part = (ph, name) => {
      const html = L.order(a)
        .filter((i) => phaseOf(i) === ph && a.plans[i].id !== focusId())
        .map((i) => {
          const { id } = a.plans[i];
          return `<button type="button" data-do="focus" data-v="${id}">${face(id)}${esc(CH[id].n)}</button>`;
        })
        .join("");
      return html && `<h3>${name}</h3><div class="pick">${html}</div>`;
    };
    open(`<div class="stack"><div class="row"><h2>Personagem foco</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      ${part("up", "Upando")}${part("art", "Artefatos")}${part("later", "Algum dia")}</div>`);
  }
  /** A ordem de quem está upando: arrasta pela alça, ou setas do teclado. */
  function openOrder() {
    const row = (id) =>
      `<li data-id="${id}">${face(id)}<span>${esc(CH[id].n)}</span><button type="button" class="grip" aria-label="Mover ${esc(CH[id].n)}">≡</button></li>`;
    open(`<div class="stack"><div class="row"><h2>Ordem</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      <ol class="rank">${queue().map(row).join("")}</ol></div>`);
    const list = dlg.querySelector(".rank");
    const store = () => {
      const ids = [...list.children].map((li) => +li.dataset.id);
      if (ids.join() !== queue().join()) change((a) => setQueue(a, ids));
    };
    let held = null;
    list.addEventListener("pointerdown", (e) => {
      const grip = e.target.closest(".grip");
      if (!grip) return;
      e.preventDefault();
      grip.focus();
      held = grip.parentNode;
      held.classList.add("held");
      list.setPointerCapture(e.pointerId);
    });
    list.addEventListener("pointermove", (e) => {
      if (!held) return;
      const mid = (li) => {
        const r = li.getBoundingClientRect();
        return r.top + r.height / 2;
      };
      const before = held.previousElementSibling;
      const after = held.nextElementSibling;
      if (before && e.clientY < mid(before)) before.before(held);
      else if (after && e.clientY > mid(after)) after.after(held);
    });
    const drop = () => {
      if (!held) return;
      held.classList.remove("held");
      held = null;
      store();
    };
    list.addEventListener("pointerup", drop);
    list.addEventListener("pointercancel", drop);
    list.addEventListener("keydown", (e) => {
      const li = e.target.closest("li");
      const to = { ArrowUp: "previous", ArrowDown: "next" }[e.key];
      if (!li || !to) return;
      e.preventDefault();
      const other = li[to + "ElementSibling"];
      if (!other) return;
      other[to === "next" ? "after" : "before"](li);
      e.target.focus();
      store();
    });
  }
  /**
   * Arrastar os cartões de quem está upando: com o mouse, por qualquer parte;
   * no toque, pela alça, para o resto do cartão continuar rolando a página.
   */
  let drag = null;
  function dragTo(y) {
    const { card } = drag;
    const box = (x) => x.getBoundingClientRect();
    card.style.transform = "";
    const before = card.previousElementSibling;
    const after = card.nextElementSibling;
    const mid = (x) => box(x).top + box(x).height / 2;
    // o centro do cartão solto, e não o ponteiro, decide a troca
    const center = y - drag.grab + box(card).height / 2;
    if (before && center < mid(before)) before.before(card);
    else if (after && center > mid(after)) after.after(card);
    card.style.transform = `translateY(${y - drag.grab - box(card).top}px)`;
  }
  /** Perto da borda da tela, a página rola sozinha. */
  function dragScroll() {
    if (!drag || !drag.on) return;
    const edge = 90;
    const over =
      drag.y < edge
        ? drag.y - edge
        : Math.max(0, drag.y - (innerHeight - edge));
    if (over) {
      scrollBy(0, over / 6);
      dragTo(drag.y);
    }
    requestAnimationFrame(dragScroll);
  }
  function dragEnd(keep) {
    if (!drag) return;
    const { card, on } = drag;
    drag = null;
    if (!on) return;
    card.classList.remove("held");
    card.style.transform = "";
    // o clique que vem depois de soltar não abre a ficha
    const stop = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => removeEventListener("click", stop, true), 50);
    const ids = [...card.parentNode.children].map((x) => +x.dataset.drag);
    if (!keep) draw();
    else if (ids.join() !== queue().join()) change((a) => setQueue(a, ids));
  }
  document.addEventListener("pointerdown", (e) => {
    const card = e.target.closest("[data-drag]");
    if (!card || e.button || e.target.closest("button")) return;
    const grip = e.target.closest(".grip");
    if (e.pointerType !== "mouse" && !grip) return;
    const grab = e.clientY - card.getBoundingClientRect().top;
    drag = { card, grab, y: e.clientY, from: e.clientY, id: e.pointerId };
  });
  document.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.y = e.clientY;
    if (!drag.on) {
      if (Math.abs(e.clientY - drag.from) < 6) return;
      drag.on = true;
      drag.card.classList.add("held");
      hideItem();
      getSelection().removeAllRanges();
      requestAnimationFrame(dragScroll);
    }
    dragTo(e.clientY);
  });
  document.addEventListener("pointerup", () => dragEnd(true));
  document.addEventListener("pointercancel", () => dragEnd(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") dragEnd(false);
  });
  // ---------- detalhes de um item ----------
  const FROM = {
    gem: "Chefes normais e semanais do elemento",
    common: "Inimigos comuns",
    elite: "Inimigos de elite",
    mora: "Linha Ley de Mora",
    cexp: "Linha Ley de EXP",
    wexp: "Expedições e forja",
    crown: "Eventos",
    solvent: "Chefes semanais",
  };
  /** Onde se consegue: o lugar e, se houver, os dias. */
  function whereFrom(m) {
    const f = DB.fams[m.f];
    if (f && f.dom)
      return [`Domínio: ${f.place}, ${f.reg}`, daysOf({ fam: m.f })];
    if (m.t === "local") return [m.reg];
    if (m.boss)
      return [
        `${m.boss} · ${m.t === "week" ? "chefe semanal" : "chefe normal"}`,
      ];
    return [FROM[f ? f.t : m.t]];
  }
  const TRIP = {
    boss: "Lutas no chefe",
    week: "Lutas no chefe",
    gem: "Lutas em chefes",
    cexp: "Idas à Linha Ley",
    mora: "Idas à Linha Ley",
  };
  /**
   * Idas e resina para juntar o que falta deste item. Na página de alguém, as
   * dele, e as de todos quando passam disso.
   */
  function tripsFor(id) {
    const find = (jobs) => jobs.find((j) => j.mats.includes(id));
    const all = find(sum.jobs);
    const h = location.hash;
    const i = h.startsWith("#p-") ? idx(+h.slice(3)) : -1;
    const own = i >= 0 && find(each[i].jobs);
    const j = own || all;
    if (!j) return "";
    const line = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`;
    return (
      line(TRIP[j.t] || "Idas ao domínio", range(j.runs, j.safe)) +
      line("Resina", range(j.resin, j.safeResin)) +
      (own && all && all.runs > own.runs
        ? line(
            "Somando todos",
            `${range(all.runs, all.safe)}<small>${range(all.resin, all.safeResin)} de resina</small>`,
          )
        : "")
    );
  }
  const tipBox = document.body.appendChild(document.createElement("div"));
  tipBox.className = "itemtip";
  // popover: fica por cima até das janelas abertas
  tipBox.popover = "manual";
  let tipFor = null;
  function hideItem() {
    if (!tipFor) return;
    tipFor = null;
    if (tipBox.matches(":popover-open")) tipBox.hidePopover();
  }
  function showItem(el) {
    if (el === tipFor || !tipBox.showPopover) return;
    hideItem();
    tipFor = el;
    const id = +el.dataset.mat;
    const m = DB.mats[id];
    const miss = Math.ceil(sum.miss[id] || 0);
    const who = acc()
      .plans.filter((p, i) => !p.off && each[i].miss[id] > 0)
      .map((p) => p.id);
    tipBox.innerHTML = `<h3>${esc(m.n)}</h3>${stars(m.r)}${whereFrom(m)
      .filter(Boolean)
      .map((t) => `<p>${esc(t)}</p>`)
      .join(
        "",
      )}<div><span>Você tem</span><b>${num(acc().stock[id] || 0)}</b></div>${miss ? `<div><span>Falta no total</span><b class="hot">${num(miss)}</b></div>` : ""}${tripsFor(id)}${who.length ? `<div><span>Para</span>${faces(who)}</div>` : ""}`;
    tipBox.showPopover();
    const r = el.getBoundingClientRect();
    const w = tipBox.offsetWidth;
    const h = tipBox.offsetHeight;
    const x = r.left + r.width / 2 - w / 2;
    const up = r.top - h - 8;
    tipBox.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + "px";
    tipBox.style.top =
      (up > 8 ? up : Math.min(r.bottom + 8, innerHeight - h - 8)) + "px";
  }
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse" || (drag && drag.on)) return;
    const el = e.target.closest("[data-mat]");
    if (el) showItem(el);
    else hideItem();
  });
  // no toque, tocar no item mostra os detalhes; botões e caixas seguem iguais
  let touched = false;
  document.addEventListener("pointerdown", (e) => {
    touched = e.pointerType !== "mouse";
    if (!touched) hideItem();
  });
  document.addEventListener(
    "click",
    (e) => {
      if (!touched) return;
      const el = e.target.closest("[data-mat]");
      if (!el || el === tipFor || el.closest("button, label"))
        return hideItem();
      e.preventDefault();
      e.stopPropagation();
      showItem(el);
    },
    true,
  );
  addEventListener("scroll", hideItem, { passive: true, capture: true });
  addEventListener("hashchange", hideItem);
  // ---------- Status ----------
  const STAT = {
    hp: "Vida",
    atk: "ATQ",
    def: "DEF",
    hp_: "Vida",
    atk_: "ATQ",
    def_: "DEF",
    eleMas: "Proficiência Elemental",
    critRate_: "Taxa Crítica",
    critDMG_: "Dano Crítico",
    enerRech_: "Recarga de Energia",
    heal_: "Bônus de Cura",
    physical_dmg_: "Bônus de Dano Físico",
  };
  for (const e in EL)
    STAT[e.toLowerCase() + "_dmg_"] = "Bônus de Dano " + EL[e];
  const SLOT = {
    flower: ["Flor da Vida", 4],
    plume: ["Pluma da Morte", 2],
    sands: ["Areia do Tempo", 5],
    goblet: ["Cálice de Eonothem", 1],
    circlet: ["Tiara de Logos", 3],
  };
  // o empurrão evita que 190,95 vire 190,9 por erro de conta do computador
  const pct = (v) => (v * 100 + 1e-6).toFixed(1).replace(".", ",") + "%";
  const statText = (k, v) => (L.isPct(k) ? pct(v) : num(v));
  /** Subatributo como foi digitado (11.3 → "11,3%"). */
  const subText = (k, v) =>
    L.isPct(k) ? v.toFixed(1).replace(".", ",") + "%" : num(v);
  const setById = (id) => DB.sets.find((s) => s.id === id);
  const piecesOf = (p) => (p.art && p.art.p) || {};
  /** Nível para os status: o do plano, o último conhecido ou, sem saber, 90. */
  function levelOf(p) {
    if (p.lv) return { n: p.lv.from, up: p.lv.up, ask: p.lv.ask };
    const h = acc().have[p.id] || {};
    return h.lv ? { n: h.lv, up: h.up, ask: h.ask } : { n: 90, guess: true };
  }
  /** Os status totais do personagem, com a arma e as peças do plano. */
  function sheetOf(p) {
    const lv = levelOf(p);
    return L.sheet(ST, {
      id: p.id,
      el: elOf(p.id),
      lv: lv.n,
      up: lv.up,
      wp: p.wp && p.wp.id && L.weaponOf(DB, p.wp) && p.wp,
      pieces: piecesOf(p),
      cons: (acc().have[p.id] || {}).cons || 0,
    });
  }
  // ---------- simulação com os artefatos da pessoa ----------
  const MINE = "genshin-farm:calc";
  let mode = "own"; // "own", "goal" (metas batidas) ou "std"
  let busy = null; // { id, text, at }
  const calcs = (() => {
    try {
      return JSON.parse(localStorage.getItem(MINE)) || {};
    } catch {
      return {};
    }
  })();
  const simKey = (id) => (CH[id].vars ? CH[id].k + ":" + elOf(id) : CH[id].k);
  const roleOf = (p) => L.roleOf(ROLES, simKey(p.id), p.role);
  const tipOf = (p) => {
    const k = simKey(p.id);
    const role = roleOf(p);
    const tip = L.tipFor(ROLES, TIPS[k], TALENTS.lv[k], k, role);
    const sim = simOf(p);
    const own = ((ROLES.by[k] || {})[role] || {}).rec;
    return L.fillTip(
      tip,
      own || (sim && sim.rec && { ...sim.rec, main: sim.main }),
    );
  };
  /**
   * A conta de um personagem no jeito em que ele é jogado. Com times dos dois
   * jeitos, `alt` é o segundo; sem time num deles, não há conta para ele.
   */
  const simId = (p) => {
    const key = simKey(p.id);
    const s = SIM[key];
    const role = roleOf(p);
    return s && s.alt && role === s.alt.role ? key + "@" + role : key;
  };
  const simOf = (p) => {
    const s = SIM[simKey(p.id)];
    if (!s || !s.role || s.role === roleOf(p)) return s;
    return simId(p).includes("@") ? s.alt : null;
  };
  /** O que muda a conta: se algo aqui mudar, o resultado guardado não vale. */
  function calcInput(p) {
    const w = p.wp && p.wp.id && L.weaponOf(DB, p.wp);
    return {
      key: simId(p),
      role: (SIM[simKey(p.id)] || {}).role && roleOf(p),
      cons: (acc().have[p.id] || {}).cons || 0,
      // a meta de cada talento; as constelações entram pelo próprio gcsim
      tal: [0, 1, 2].map((k) => Math.max(1, ...((p.tal && p.tal[k]) || [9]))),
      stats: L.artStats(ST, piecesOf(p)),
      on: L.setsOn(piecesOf(p)),
      wp: w ? [w.k, p.wp.ref || 1] : null,
      v: 2,
    };
  }
  const simBy = (key) => {
    const [k, role] = key.split("@");
    return role ? SIM[k].alt : SIM[k];
  };
  const keep = () => {
    try {
      localStorage.setItem(MINE, JSON.stringify(calcs));
    } catch {
      // sem espaço ou bloqueado: vale até fechar a página
    }
  };
  /** As metas do guia com as que a pessoa mudou por cima. */
  function goalsOf(p) {
    const tip = tipOf(p);
    const mine = p.goal || {};
    return [
      ...Object.keys(mine).map((k) => [k, mine[k], 0, "sua meta"]),
      ...(tip.goal || []).filter(([k]) => !(k in mine)),
    ];
  }
  /** O time escolhido para as metas dele, se ainda existe. */
  const teamFor = (p) =>
    p.use && teamsOf().find((t) => t.length > 1 && keyOf(t) === p.use);
  /** As metas que valem agora: com um time escolhido, as que servem nele. */
  function goalsNow(p) {
    const all = goalsOf(p);
    const ids = teamFor(p);
    if (!ids) return all;
    const team = crew(ids);
    const me = team.find((x) => x.id === p.id);
    if (!me) return all;
    const er = L.goalFor(DB, all, "enerRech_", me, team);
    const crit = critIn(all, me, team);
    return [
      er && [...er.goal.slice(0, 4), false],
      crit && ["critRate_", crit.low, crit.high, crit.notes, false],
      ...all.filter(([k]) => k !== "enerRech_" && k !== "critRate_"),
    ].filter(Boolean);
  }
  /** O que falta, em atributos, para bater as metas principais. */
  function toGoals(p, stats) {
    const { total } = sheetOf(p);
    const more = {};
    for (const [k, a, , , extra] of goalsNow(p)) {
      if (extra) continue;
      const lack = (L.isPct(k) ? a / 100 : a) - (total[k] || 0);
      if (lack > 0) more[k] = Math.max(more[k] || 0, lack);
    }
    return CALC.plus(stats, more);
  }
  const avg = Object.fromEntries(CALC.USEFUL.map((k) => [k, L.avgRoll(ST, k)]));
  const mains = Object.fromEntries(
    Object.entries(L.SLOTS).map(([x, l]) => [
      x,
      l.map((k) => [k, L.maxMain(ST, k)]),
    ]),
  );
  /** Cada peça com o principal separado dos subatributos. */
  const partsOf = (p) =>
    Object.fromEntries(
      Object.entries(piecesOf(p)).map(([x, piece]) => {
        const value = L.mainValue(ST, piece);
        const subs = L.artStats(ST, { [x]: piece });
        subs[piece.main] -= value;
        return [x, { main: piece.main, value, subs }];
      }),
    );
  const loadSim = () =>
    CALC.start("calc/", (x) =>
      step(x < 1 ? "Baixando o simulador" : "Abrindo o simulador", x),
    );
  let goalEdit = 0; // de quem as metas estão em edição
  /** Cada jeito de jogar guarda o próprio resultado. */
  const slotOf = (p) => {
    const role = simId(p).split("@")[1];
    return role ? p.id + "@" + role : String(p.id);
  };
  const calcOf = (p) => {
    const c = calcs[slotOf(p)];
    return c && c.sig === JSON.stringify(calcInput(p)) ? c : null;
  };
  /** Armas: as melhores do padrão, as dos guias e as que a pessoa já tem. */
  function calcWeapons(me, tip) {
    const own = {};
    for (const q of acc().plans) {
      const w = q.wp && q.wp.id && L.weaponOf(DB, q.wp);
      if (w) own[w.k] = Math.max(own[w.k] || 1, q.wp.ref || 1);
    }
    const tested = simBy(me.key).wp.map((x) => x[0]);
    const list = new Set([
      ...(me.wp ? [me.wp[0]] : []),
      ...tested.slice(0, 12),
      ...(tip.wp || []).map((x) => x[0]).filter((k) => tested.includes(k)),
      ...tested.filter((k) => own[k]),
    ]);
    return [...list].map((k) => ({
      id: k,
      weapon: k,
      ref:
        me.wp && me.wp[0] === k
          ? me.wp[1]
          : own[k] || (DB.weapons.find((w) => w.k === k).r === 5 ? 1 : 5),
    }));
  }
  const setArg = ([id, n]) => [CALC.good(setById(id).en), n];
  /** Sets: os mesmos status, com o efeito de cada um. */
  function calcSets(me, weapon, tip) {
    const four = me.on.find((x) => x[1] >= 4);
    const now = (four ? [four] : me.on).map((x) => x[0]);
    const id = (ids) => [...ids].sort((a, b) => a - b).join("+");
    // só 2 peças de um set, ou nenhum: não é o mesmo que as 4 dele
    const half = !four && now.length < 2;
    const at = half ? "half" : id(now);
    const list = new Map([[at, { ids: now, half, sets: me.on.map(setArg) }]]);
    for (const [ids] of [...simBy(me.key).set.slice(0, 6), ...(tip.set || [])])
      if (!list.has(id(ids)))
        list.set(id(ids), {
          ids,
          sets: ids.map((s) => setArg([s, ids.length > 1 ? 2 : 4])),
        });
    return {
      now: at,
      list,
      opts: [...list].map(([k, o]) => ({ id: k, sets: o.sets, ...weapon })),
    };
  }
  function step(text, at) {
    Object.assign(busy, { text, at });
    document
      .querySelectorAll(`[data-calc="${busy.id}"]`)
      .forEach((el) => (el.innerHTML = calcBar()));
  }
  const calcBar = () =>
    `<span>${busy.text}</span><i class="meter" style="--w:${Math.round(busy.at * 100)}%"></i>`;
  /** Roda `work` com a barra de progresso em `id`; um de cada vez. */
  async function working(id, work) {
    if (busy) return;
    busy = { id, text: "Baixando o simulador", at: 0 };
    draw();
    try {
      await work(await loadSim());
    } catch (e) {
      console.error(e);
      toast("A conta não terminou. Confira a internet e tente de novo.");
    }
    busy = null;
    draw();
  }
  const calculate = (id, goal) =>
    working(id, async ({ teams, pool }) => {
      const p = acc().plans[idx(id)];
      const me = calcInput(p);
      const sig = JSON.stringify(me);
      const by = teams.by[me.key];
      const base = {
        cons: me.cons,
        tal: me.tal,
        stats: goal ? toGoals(p, me.stats) : me.stats,
      };
      const go = async (opts, more, from, to) =>
        CALC.rowsOf(
          by,
          await CALC.run(
            pool,
            CALC.jobsFor(teams.teams, by, { ...base, ...more }, opts, 15),
            (x) => step("Calculando", from + x * (to - from)),
          ),
        );
      const equip = { sets: me.on.map(setArg) };
      const arms = calcWeapons(me, tipOf(p));
      const wp = CALC.rank(
        await go(arms, equip, 0, goal ? 0.9 : 0.55),
        arms[0].id,
      );
      if (!wp.length) throw new Error("sem resultado");
      const wps = wp.map(([k, v]) => [k, arms.find((x) => x.id === k).ref, v]);
      const asked = JSON.stringify(goalsNow(p));
      if (goal) {
        // quanto bater as metas muda, com a arma de agora
        const best = arms.find((x) => x.id === (me.wp ? me.wp[0] : wp[0][0]));
        const pair = await go(
          [
            { id: "base", stats: me.stats },
            { id: "goal", stats: base.stats },
          ],
          { ...equip, weapon: best.weapon, ref: best.ref },
          0.9,
          1,
        );
        const gain = CALC.gains(pair, "base").goal;
        calcs[slotOf(p)] = {
          ...calcs[slotOf(p)],
          goal: { asked, wp: wps, gain },
        };
        mode = "goal";
        return keep();
      }
      const best = arms.find((x) => x.id === (me.wp ? me.wp[0] : wp[0][0]));
      const hand = { weapon: best.weapon, ref: best.ref };
      const { now, list, opts } = calcSets(me, hand, tipOf(p));
      const set = CALC.rank(await go(opts, {}, 0.55, 0.72), now);
      const out = {
        sig,
        wp: wps,
        set: set.map(([k, v]) => [list.get(k).ids, v, "", list.get(k).half]),
      };
      // em quem só ajuda o time, o dano dele não diz qual peça é pior
      if (by.metric === "char") {
        const on = { ...equip, ...hand };
        out.worth = CALC.gains(
          await go(CALC.rollOptions(me.stats, avg), on, 0.72, 0.84),
          "base",
        );
        const parts = partsOf(p);
        const el = elOf(id).toLowerCase() + "_dmg_";
        const swaps = CALC.pieceOptions(
          me.stats,
          parts,
          out.worth,
          mains,
          avg,
          el,
        );
        const got = CALC.gains(
          await go([{ id: "base", stats: me.stats }, ...swaps], on, 0.84, 1),
          "base",
        );
        delete got.base;
        const top = {};
        for (const k in got) {
          const [slot, main] = k.split(":");
          if (!top[slot] || got[k] > top[slot][1])
            top[slot] = [slot, got[k], main];
        }
        out.swap = Object.values(top).sort((a, b) => b[1] - a[1]);
      }
      calcs[slotOf(p)] = out;
      mode = "own";
      keep();
    });
  // ---------- onde a resina rende mais ----------
  const gainKey = "resina";
  /** As metas abertas de quem está upando, com o dano que cada uma dá. */
  const openGoals = (p, r) =>
    L.goalsOf(DB, p, r, acc().opt.wl).filter((g) => g.step);
  const goalAt = (p, k) =>
    (k[0] === "t"
      ? p.tal[+k[1]].join()
      : [p[k].from, !!p[k].up, p[k].to, !!p[k].toUp].join()) +
    (p.role ? "@" + p.role : "");
  const lvOf = (n, up) => `${n}/${capOf(n, up)}`;
  const weigh = () =>
    working(gainKey, async ({ teams, pool }) => {
      const jobs = [];
      const own = [];
      acc().plans.forEach((p, i) => {
        const by = simOf(p) && teams.by[simId(p)];
        if (p.off || !by || by.metric !== "char") return;
        const me = calcInput(p);
        if (!me.wp || Object.keys(piecesOf(p)).length < 5) return;
        const goals = openGoals(p, each[i]);
        if (!goals.length) return;
        const tal = [0, 1, 2].map((k) => (p.tal && p.tal[k] ? p.tal[k][0] : 9));
        const base = {
          cons: me.cons,
          stats: me.stats,
          weapon: me.wp[0],
          ref: me.wp[1],
          sets: me.on.map(setArg),
          tal,
          lv: p.lv ? lvOf(p.lv.from, p.lv.up) : "90/90",
          wlv: p.wp.from ? lvOf(p.wp.from, p.wp.up) : "90/90",
        };
        const opts = goals.map(({ k }) => {
          if (k === "lv") return { id: k, lv: lvOf(p.lv.to, p.lv.toUp) };
          if (k === "wp") return { id: k, wlv: lvOf(p.wp.to, p.wp.toUp) };
          return {
            id: k,
            tal: tal.map((n, t) => (t === +k[1] ? p.tal[t][1] : n)),
          };
        });
        const two = { ...by, teams: by.teams.slice(0, 2) };
        own.push({ p, by: two, goals });
        for (const j of CALC.jobsFor(
          teams.teams,
          two,
          base,
          [{ id: "base" }, ...opts],
          10,
        ))
          jobs.push({ ...j, id: p.id + "#" + j.id });
      });
      const out = await CALC.run(pool, jobs, (x) => step("Calculando", x));
      const rows = [];
      for (const { p, by, goals } of own) {
        const mine = {};
        for (const id in out)
          if (id.startsWith(p.id + "#"))
            mine[id.slice(String(p.id).length + 1)] = out[id];
        const g = CALC.gains(CALC.rowsOf(by, mine), "base");
        for (const { k } of goals)
          if (g[k] !== undefined) rows.push([p.id, k, goalAt(p, k), g[k]]);
      }
      calcs[gainKey] = rows;
      keep();
    });
  function gainBox() {
    const a = acc();
    const rows = (calcs[gainKey] || [])
      .map(([id, k, at, gain]) => {
        const i = idx(id);
        const p = a.plans[i];
        const o = p && (k[0] === "t" ? p.tal && p.tal[+k[1]] : p[k]);
        // subiu ou mudou a meta depois da conta: some da lista
        if (!o || p.off || goalAt(p, k) !== at) return null;
        const g = openGoals(p, each[i]).find((x) => x.k === k);
        return g && { p, k, o, gain, resin: Math.round(g.resin) };
      })
      .filter((x) => x && x.gain >= 0.05)
      .map((x) => ({
        ...x,
        per: x.resin ? (x.gain / x.resin) * 100 : Infinity,
      }))
      .sort((x, y) => y.per - x.per || y.gain - x.gain)
      .slice(0, 12);
    const top = Math.max(0, ...rows.map((x) => (x.resin ? x.per : 0)));
    const pc = (v) => v.toFixed(1).replace(".", ",") + "%";
    const list = rows
      .map(({ p, k, o, gain, resin, per }) => {
        const [from, to] =
          k[0] === "t"
            ? o
            : [lvText(o.from, o.up, o.ask), lvText(o.to, o.toUp)];
        const what = k === "lv" ? "Nível" : k === "wp" ? "Arma" : TAL[+k[1]];
        return `<a class="tip" href="#p-${p.id}">${face(p.id)}<div><p><b>${esc(CH[p.id].n)}</b></p><small>${what} ${from} → ${to} · ${resin ? num(resin) + " de resina" : "sem resina"}</small><i class="meter" style="--w:${resin ? Math.round((per / top) * 100) : 100}%"></i></div><strong>+${pc(gain)}${resin ? `<small>${pc(per)} a cada 100</small>` : ""}</strong></a>`;
      })
      .join("");
    const act =
      busy && busy.id === gainKey
        ? `<div class="calc" data-calc="${gainKey}" role="status">${calcBar()}</div>`
        : `<button type="button" class="btn" data-do="weigh" ${busy ? "disabled" : ""}>${calcs[gainKey] ? "Calcular de novo" : "Calcular"}</button>`;
    return section(
      "Onde a resina rende mais",
      `<div class="tips one">${act}${list ? `<article class="sheet">${list}</article>` : calcs[gainKey] && !busy ? '<p class="dim">Nada para comparar agora.</p>' : ""}</div>`,
    );
  }
  // ---------- times ----------
  const teamsOf = () => (acc().teams = acc().teams || []);
  /** As pessoas de um time com o que a escolha da meta precisa. */
  const crew = (ids) =>
    ids
      .filter((id) => idx(id) >= 0)
      .map((id) => {
        const p = acc().plans[idx(id)];
        return {
          id,
          p,
          k: CH[id].k,
          el: elOf(id),
          cons: (acc().have[id] || {}).cons || 0,
          wp: p.wp && p.wp.id,
          crit: sheetOf(p).total.critRate_,
          set: (L.setsOn(piecesOf(p)).find(([, n]) => n >= 4) || [])[0],
        };
      });
  const keyOf = (ids) => ids.map(simKey).sort().join();
  const readyAt = new Map(READY);
  const fullSet = (p) =>
    Object.keys(piecesOf(p)).length === 5 && !!calcInput(p).wp;
  const teamSig = (ids) =>
    JSON.stringify(ids.map((id) => calcInput(acc().plans[idx(id)])));
  /** O build da pessoa; sem as cinco peças, só constelação e talentos. */
  function ownBuild(p) {
    const me = calcInput(p);
    const some = { cons: me.cons, tal: me.tal };
    return fullSet(p)
      ? {
          ...some,
          stats: me.stats,
          weapon: me.wp[0],
          ref: me.wp[1],
          sets: me.on.map(setArg),
        }
      : some;
  }
  const rankKey = "times";
  /** Os times prontos dele em que os quatro já têm arma e cinco peças. */
  const rankTeams = (me) =>
    working(rankKey, async ({ pool }) => {
      const all = await loadTeams();
      const has = new Map(
        acc()
          .plans.filter(fullSet)
          .map((p) => [simKey(p.id), ownBuild(p)]),
      );
      const jobs = READY.filter(([key]) => {
        const ks = key.split(",");
        return ks.includes(me) && ks.every((k) => has.has(k));
      }).map(([key]) => {
        const { cfg, names, ks } = all[key];
        return {
          id: key,
          cfg: ks.reduce((c, k, i) => CALC.build(c, names[i], has.get(k)), cfg),
          char: 0,
          n: 5,
        };
      });
      const out = await CALC.run(pool, jobs, (x) => step("Calculando", x));
      calcs[rankKey] = Object.assign({}, calcs[rankKey]);
      for (const [key, x] of Object.entries(out))
        if (!x.err && x.team > 0) calcs[rankKey][key] = Math.round(x.team);
      keep();
    });
  const simTeam = (n) =>
    working("time" + n, async ({ pool }) => {
      const ids = teamsOf()[n];
      const all = await loadTeams();
      const { cfg: raw, names, ks } = all[keyOf(ids)];
      let cfg = raw;
      const mine = [];
      for (const id of ids) {
        const p = acc().plans[idx(id)];
        cfg = CALC.build(cfg, names[ks.indexOf(simKey(id))], ownBuild(p));
        if (fullSet(p)) mine.push(id);
      }
      const jobs = ids.map((id) => ({
        id: String(id),
        cfg,
        char: ks.indexOf(simKey(id)),
        n: 40,
      }));
      const out = await CALC.run(pool, jobs, (x) => step("Calculando", x));
      if (ids.some((id) => out[id].err)) throw new Error(out[ids[0]].err);
      calcs["time:" + keyOf(ids)] = {
        sig: teamSig(ids),
        team: out[ids[0]].team,
        by: ids.map((id) => [id, out[id].char]),
        mine,
      };
      keep();
    });
  let allTeams = null;
  const loadTeams = () =>
    (allTeams =
      allTeams ||
      fetch("calc/all.json")
        .then((x) => x.json())
        .catch((e) => {
          allTeams = null;
          throw e;
        }));
  const RESON = {
    PYRO: "ATQ +25%",
    HYDRO: "Vida +25%",
    CRYO: "Taxa Crítica +15% em inimigos congelados ou afetados por Cryo",
    ELECTRO: "partículas Electro nas reações",
    GEO: "com escudo, Dano +15% e RES Geo do inimigo −20%",
    ANEMO: "recarga das Habilidades −5%",
    DENDRO: "Proficiência +50, e até +50 nas reações",
    ALL: "RES Elemental e Física +15%",
  };
  /** O que a ressonância soma a um atributo do painel. */
  const resonOn = (k, base, on) =>
    k === "hp" && on.includes("HYDRO")
      ? base.hp * 0.25
      : k === "atk" && on.includes("PYRO")
        ? base.atk * 0.25
        : k === "eleMas" && on.includes("DENDRO")
          ? 50
          : 0;
  /** A meta de Taxa Crítica, já sem o que o time dá. */
  function critIn(goals, me, team) {
    const hit = L.goalFor(DB, goals, "critRate_", me, team);
    if (!hit) return null;
    const bonus = L.teamBonus(me, team);
    const [, a, b] = hit.goal;
    // a meta que a pessoa pôs à mão fica como está
    const low = hit.goal[3] === "sua meta" ? a : L.critGoal(a, me, bonus);
    const high = b ? L.critGoal(b, me, bonus) : 0;
    const name = (x) =>
      x === "res"
        ? "Ressonância Cryo"
        : x === "set"
          ? setById(me.set).n
          : CH[team.find((y) => y.k === x).id].n;
    return {
      low,
      high: high > low ? high : 0,
      notes: bonus
        .map(
          (x) =>
            `${name(x.from)} +${Math.round(x.v * 100)}%${x.sure ? "" : " em parte do tempo"}`,
        )
        .join(" · "),
    };
  }
  /** Taxa Crítica e os atributos com teto, com o que o time soma. */
  function teamStats(me, team, on) {
    const { total, base } = sheetOf(me.p);
    const line = (k, v, goal, max, notes) =>
      `<div><span>${esc(CH[me.id].n)}<small>${notes.filter(Boolean).join(" · ")}</small></span><b><em class="${Math.round(v * (L.isPct(k) ? 1000 : 1)) / (L.isPct(k) ? 10 : 1) >= goal ? "yes" : "not"}">${statText(k, v)}</em> / ${num(goal)}${max ? " a " + num(max) : ""}${L.isPct(k) ? "%" : ""}</b></div>`;
    const rows = { crit: "", cap: "" };
    const hit = critIn(goalsOf(me.p), me, team);
    if (hit)
      rows.crit = line("critRate_", total.critRate_, hit.low, hit.high, [
        hit.notes,
      ]);
    for (const [k, a, b, when, , cap] of goalsOf(me.p)) {
      if (!cap || L.isPct(k)) continue;
      const more = resonOn(k, base, on);
      rows.cap += line(k, total[k] + more, a, b, [
        STAT[k] + (/para o bônus máximo$/.test(when || "") ? "" : ` ${when}`),
        more && `Ressonância +${statText(k, more)}`,
      ]);
    }
    return rows;
  }
  // simulados com uma versão própria, de tempos estimados, até o gcsim ter a dele
  const ESTIMATED = ["anastasya", "vesna"];
  function teamCard(ids, n, p) {
    const team = crew(ids);
    const slots = [0, 1, 2, 3]
      .map((i) => {
        const x = team[i];
        return x
          ? `<button type="button" class="slot" data-do="slot" data-v="${n}:${i}" aria-label="Trocar ${esc(CH[x.id].n)}">${face(x.id)}<span>${esc(CH[x.id].n)}</span></button>`
          : `<button type="button" class="slot none" data-do="slot" data-v="${n}:${i}"><b aria-hidden="true">+</b><span>Escolher</span></button>`;
      })
      .join("");
    const rows = team
      .map((me) => {
        const v = sheetOf(me.p).total.enerRech_ || 1;
        const hit = L.goalFor(DB, goalsOf(me.p), "enerRech_", me, team);
        if (!hit)
          return `<div><span>${esc(CH[me.id].n)}<small>${TIPS[simKey(me.id)] ? "sem meta de Recarga" : "ainda sem guia"}</small></span><b>${statText("enerRech_", v)}</b></div>`;
        const [, a, b, when] = hit.goal;
        const ok = Math.round(v * 1000) / 10 >= a;
        return `<div><span>${esc(CH[me.id].n)}${when ? `<small>${esc(when)}</small>` : ""}</span><b><em class="${hit.sure ? (ok ? "yes" : "not") : ""}">${statText("enerRech_", v)}</em> / ${num(a)}${b ? " a " + num(b) : ""}%</b></div>`;
      })
      .join("");
    const full = team.length === 4;
    const on = L.resonances(team);
    const reson = on
      .map(
        (el) =>
          `<div><span>${el === "ALL" ? "Quatro elementos" : EL[el] || el}<small>${RESON[el]}</small></span></div>`,
      )
      .join("");
    const more = team.map((me) => teamStats(me, team, on));
    const crit = more.map((x) => x.crit).join("");
    const cap = more.map((x) => x.cap).join("");
    const can = full && readyAt.has(keyOf(ids));
    const old = full && calcs["time:" + keyOf(ids)];
    const res = old && old.sig === teamSig(ids) ? old : null;
    const act = !can
      ? full
        ? '<p class="dim">Sem rotação pronta para simular</p>'
        : ""
      : busy && busy.id === "time" + n
        ? `<div class="calc" data-calc="time${n}" role="status">${calcBar()}</div>`
        : res
          ? ""
          : `<button type="button" class="btn" data-do="simteam" data-v="${n}" ${busy ? "disabled" : ""}>Simular o dano</button>`;
    const bars =
      res &&
      `<h3>${num(res.team)} de dano por segundo${team.some((x) => ESTIMATED.includes(simKey(x.id))) ? ", estimado" : ""}</h3>` +
        [...res.by]
          .sort((a, b) => b[1] - a[1])
          .map(
            ([id, d]) =>
              `<div class="tip">${face(id)}<div><p><b>${esc(CH[id].n)}</b></p>${res.mine.includes(id) ? "" : "<small>build padrão</small>"}<i class="meter" style="--w:${Math.round((d / res.team) * 100)}%"></i></div><strong>${Math.round((d / res.team) * 100)}%</strong></div>`,
          )
          .join("");
    return `<article class="sheet team"><div class="slots">${slots}</div>${reson ? `<h3>Ressonância</h3>${reson}` : ""}${rows ? `<h3>Recarga de Energia</h3>${rows}` : ""}${crit ? `<h3>Taxa Crítica</h3>${crit}` : ""}${cap ? `<h3>Para o bônus máximo</h3>${cap}` : ""}${act}${bars || ""}<div class="row">${ids.length > 1 ? `<button type="button" class="btn toggle" data-do="useteam" data-v="${n}:${p.id}" aria-pressed="${p.use === keyOf(ids)}">Usar nas metas</button>` : ""}<button type="button" class="btn push" data-do="dropteam" data-v="${n}">Remover</button></div></article>`;
  }
  /** Os times de um personagem, nas Dicas: os da pessoa e os prontos. */
  function teamBox(p) {
    const me = simKey(p.id);
    const list = teamsOf()
      .map((ids, n) => [ids, n])
      .filter(([ids]) => ids.includes(p.id))
      .sort(([a], [b]) => (keyOf(b) === p.use) - (keyOf(a) === p.use));
    const open = (list.find(([t]) => t.length < 4) || [[]])[0];
    const need = [me, ...open.map(simKey)];
    const have = new Map(acc().plans.map((x) => [simKey(x.id), x.id]));
    const made = new Set(list.map(([ids]) => keyOf(ids)));
    const mine = calcs[rankKey] || {};
    const all = READY.filter(([key]) => {
      const ks = key.split(",");
      return (
        !made.has(key) &&
        ks.every((k) => have.has(k)) &&
        need.every((k) => ks.includes(k))
      );
    });
    const ready = all
      .sort(([a], [b]) => (mine[b] || 0) - (mine[a] || 0))
      .slice(0, 9)
      .map(([key]) => {
        const ids = key.split(",").map((k) => have.get(k));
        return `<button type="button" class="pickteam" data-do="addteam" data-v="${p.id}:${ids.join()}"><span>${ids.map(face).join("")}</span><small>${ids.map((id) => esc(CH[id].n)).join(", ")}</small>${mine[key] ? `<b>${num(mine[key])}</b>` : ""}</button>`;
      })
      .join("");
    return (
      `<section><div class="row"><h2>Times</h2><button type="button" class="btn push" data-do="newteam" data-v="${p.id}">Novo time</button></div>` +
      (list.length
        ? `<div class="tips teams">${list.map(([ids, n]) => teamCard(ids, n, p)).join("")}</div>`
        : "") +
      (ready
        ? `<div class="row"><h3>${open.length > 1 ? "Prontos com quem você escolheu" : "Prontos"}</h3><button type="button" class="btn push" data-do="rankteams" data-v="${me}" ${busy ? "disabled" : ""}>${all.some(([k]) => mine[k]) ? "Calcular de novo" : "Ordenar pelo dano dos meus builds"}</button></div>${
            busy && busy.id === rankKey
              ? `<div class="sheet"><div class="calc" data-calc="${rankKey}" role="status">${calcBar()}</div></div>`
              : ""
          }<div class="ready">${ready}</div>`
        : "") +
      "</section>"
    );
  }
  function openSlot(v) {
    const [n, i] = v.split(":").map(Number);
    const ids = teamsOf()[n];
    const list = acc()
      .plans.map((p) => p.id)
      .filter((id) => !ids.includes(id))
      .sort((a, b) => CH[a].n.localeCompare(CH[b].n, "pt"));
    open(`<div class="stack"><div class="row"><h2>Escolher personagem</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      <input id="seekslot" type="search" placeholder="Buscar personagem" aria-label="Buscar personagem" />
      <div class="slotlist">${ids[i] ? `<button type="button" class="slot none" data-do="putslot" data-v="${n}:${i}:0"><b aria-hidden="true">−</b><span>Deixar vazio</span></button>` : ""}${list.map((id) => `<button type="button" class="slot" data-do="putslot" data-v="${n}:${i}:${id}" data-n="${esc(plain(CH[id].n))}">${face(id)}<span>${esc(CH[id].n)}</span></button>`).join("")}</div></div>`);
  }
  /** Dicas: metas de status, armas e sets dos guias, ao lado do que ele usa. */
  function partTips(p) {
    const c = CH[p.id];
    // o Viajante tem um guia por elemento
    const key = simKey(p.id);
    const tip = tipOf(p);
    const sim = simOf(p);
    const { lv } = tip;
    const has = tip.set && tip.set.length;
    if (!TIPS[key] && !SIM[key] && !TALENTS.lv[key])
      return `<p class="dim">Ainda sem dicas.</p>`;
    const { total } = sheetOf(p);
    const any = Object.keys(piecesOf(p)).length;
    // mínimo: Recarga, Taxa Crítica e limites do kit; o resto é referência
    const edit = goalEdit === p.id;
    const asks = edit ? goalsOf(p) : goalsNow(p);
    const ids = !edit && teamFor(p);
    const reson = ids ? L.resonances(crew(ids)) : [];
    const goalRows = (min) =>
      asks
        .filter(([k, , , , , cap]) => min === (cap || /^(ener|critR)/.test(k)))
        .map(([k, a, b, when, extra]) => {
          const more = resonOn(k, sheetOf(p).base, reson);
          const v = (total[k] || 0) + more;
          const unit = L.isPct(k) ? "%" : "";
          when = [when, more && `Ressonância +${statText(k, more)}`]
            .filter(Boolean)
            .join(" · ");
          // a ficha mostra uma casa: 109,96% já aparece como 110%
          const ok = Math.round(v * (unit ? 1000 : 10)) / 10 >= a;
          const goal = num(a) + (b ? " a " + num(b) : "") + unit;
          if (edit && !extra)
            return `<div><span>${STAT[k]}${when ? `<small>${esc(when)}</small>` : ""}</span><label><input type="number" min="0" step="1" value="${a}" data-goal="${p.id}:${k}" aria-label="Meta de ${STAT[k]}" />${unit}</label></div>`;
          return `<div><span>${STAT[k]}${when ? `<small>${esc(when)}</small>` : ""}</span><b><em class="${ok ? "yes" : extra || !min ? "" : "not"}">${statText(k, v)}</em> / ${goal}</b></div>`;
        })
        .join("");
    const [least, more] = [goalRows(true), goalRows(false)];
    const goals =
      (!asks.length && tip.noEr && !edit
        ? "<div><span>Recarga de Energia<small>estimado</small></span><b>não precisa</b></div>"
        : "") +
      (least && `<h3>Mínimo</h3>${least}`) +
      (more && `<h3>Referência</h3>${more}`);
    const free = Object.keys(STAT).filter(
      (k) =>
        /^(hp|atk|def|eleMas|enerRech_|critRate_|critDMG_)$/.test(k) &&
        !asks.some((g) => g[0] === k && !g[4]),
    );
    const tools = edit
      ? `<div class="row">${free.length ? `<select data-addgoal="${p.id}" aria-label="Adicionar meta"><option value="">Adicionar meta</option>${free.map((k) => `<option value="${k}">${STAT[k]}</option>`).join("")}</select>` : ""}${p.goal ? `<button type="button" class="btn" data-do="resetgoal" data-v="${p.id}">Voltar às do guia</button>` : ""}<button type="button" class="btn main push" data-do="editgoal" data-v="0">Pronto</button></div>`
      : `<div class="row"><button type="button" class="btn push" data-do="editgoal" data-v="${p.id}">${goals ? "Editar metas" : "Adicionar metas"}</button></div>`;
    const mainOf = tip.main;
    // o que nenhum guia diz deste jeito de jogar é recomendação do site
    const est = (k, text = "") =>
      tip.est.includes(k) ? (text ? `${text}, estimado` : "Estimado") : text;
    const mains = (mainOf ? ["Areia", "Cálice", "Tiara"] : [])
      .map((n, i) => `<div><span>${n}</span><b>${esc(mainOf[i])}</b></div>`)
      .join("");
    // sem as constelações, como na meta da aba Farm
    const gives = (k) => {
      const all = (tip.care || []).filter((x) => x[0] === k).map((x) => x[1]);
      return all.length ? `<small>${all.join(" e ")}</small>` : "";
    };
    const tals = (lv || tip.order || [])
      .map((n, k) => {
        const own = (acc().have[p.id] || {}).tal || [];
        const v = (p.tal && p.tal[k] && p.tal[k][0]) || own[k] || 1;
        if (!lv)
          return `<div class="t"><span>${skillPic(p.id, k)}<span>${TAL[k]}${gives(k)}</span></span><b>${n ? n + "º" : "não precisa"}</b></div>`;
        return `<div class="t"><span>${skillPic(p.id, k)}${TAL[k]}</span><b><em class="${v < n ? "not" : "yes"}">${v}</em> / ${n}</b></div>`;
      })
      .join("");
    // tudo em relação ao primeiro da lista, que vale 100%
    const list = (rows, top) => {
      const mid = (x) => (Array.isArray(x) ? (x[0] + x[1]) / 2 : x);
      const best = mid(rows[0].v);
      const rel = (x) => Math.round((x / best) * 100);
      return rows
        .filter((r, i) => i < top || r.mine)
        .map((r) => {
          const range = Array.isArray(r.v) && r.v.map(rel);
          const text = !best
            ? rows.filter((x, n) => n <= rows.indexOf(r) && !x.tie).length + "º"
            : range && range[0] !== range[1]
              ? `${range[0]} a ${range[1]}%`
              : rel(mid(r.v)) + "%";
          return `<div class="tip${r.mine ? " mine" : ""}">${r.pic}<div><p><b>${esc(r.n)}</b>${r.mine ? '<span class="tag">Você usa</span>' : ""}</p>${r.sub ? `<small>${esc(r.sub)}</small>` : ""}${best ? `<i class="meter" style="--w:${Math.min(100, rel(mid(r.v)))}%"></i>` : ""}</div><strong>${text}</strong></div>`;
        })
        .join("");
    };
    const arms = (all) =>
      all.map(([k, ref, v, note, tie]) => {
        const w = DB.weapons.find((x) => x.k === k);
        // em dois refinamentos, vale o maior que não passe do dela
        const refs = all.filter((x) => x[0] === k).map((x) => x[1]);
        const own = (p.wp && p.wp.ref) || 1;
        const near = Math.max(...refs.filter((x) => x <= own));
        const mine =
          !!p.wp && p.wp.id === w.id && (refs.length < 2 || ref === near);
        return {
          v,
          mine,
          tie,
          n: w.n,
          pic: weaponPic(w),
          sub: [
            ref && "R" + ref,
            note,
            mine && `a sua: R${p.wp.ref || 1}, ${lvText(p.wp.from, p.wp.up)}`,
          ]
            .filter(Boolean)
            .join(" · "),
        };
      });
    const on = L.setsOn(piecesOf(p));
    const sets = (all4) =>
      all4.map(([ids, v, note, half]) => {
        const all = ids.map(setById);
        // o que a pessoa usa pode ser só 2 peças, ou nenhum set
        const has = (n) =>
          ids.every((id) => on.some(([s, c]) => s === id && c >= n));
        const need = ids.length > 1 || half ? 2 : 4;
        return {
          v,
          mine: has(need),
          n: all.map((s) => s.n).join(" + ") || "Sem set",
          pic: `<div class="ics">${all.map((s) => setPic(s)).join("")}</div>`,
          sub: [
            ids.length > 1
              ? "2 + 2 peças"
              : ids.length && (half ? "2 peças" : "4 peças"),
            note,
            // Selo da Insulação: 25% da Recarga vira Dano do Supremo, até 75%
            ids.length === 1 &&
              ids[0] === 15020 &&
              `com a sua Recarga, +${pct(Math.min(0.75, total.enerRech_ / 4))} no Supremo (máx. 75%)`,
          ]
            .filter(Boolean)
            .join(" · "),
        };
      });
    const box = (h, html, side) =>
      `<article class="sheet"><div class="row"><h2>${h}</h2>${side ? `<span class="dim push">${esc(side)}</span>` : ""}</div>${html}</article>`;
    // simulado: 5 estrelas em R1, as outras em R5
    const got = sim && any === 5 && calcOf(p);
    const hit =
      got && got.goal && got.goal.asked === JSON.stringify(asks) && got.goal;
    const aim = mode === "goal" && hit;
    const own = got && mode !== "std" && !aim;
    const label = [
      own ? "Com os seus artefatos" : aim ? "Com as metas batidas" : "Simulado",
      sim && sim.by === "team" && "dano do time",
      ESTIMATED.includes(simKey(p.id)) && "estimado",
    ]
      .filter(Boolean)
      .join(", ");
    const now = own ? "own" : aim ? "goal" : "std";
    const flip = (m, n) =>
      `<button type="button" data-do="mine" data-v="${m}:${p.id}" aria-pressed="${m === now}">${n}</button>`;
    const is = ROLES.of[key] || "";
    const role = roleOf(p);
    const both = /[>=]/.test(is);
    const WAY = { on: "Em campo", off: "Fora de campo" };
    const verdict = both
      ? is === "="
        ? "Funciona bem dos dois jeitos"
        : `Melhor ${WAY[is.slice(0, -1)].toLowerCase()}`
      : is && `Só ${WAY[is].toLowerCase()}`;
    const way = is
      ? `<div class="way">${both ? `<div class="seg" role="group" aria-label="Como você joga">${["on", "off"].map((r) => `<button type="button" data-do="role" data-v="${p.id}:${r}" aria-pressed="${r === role}" ${busy ? "disabled" : ""}>${WAY[r]}</button>`).join("")}</div>` : ""}<b>${verdict}</b></div>`
      : "";
    const calc =
      !sim || any < 5
        ? ""
        : busy && busy.id === p.id
          ? `<div class="calc" data-calc="${p.id}" role="status">${calcBar()}</div>`
          : got
            ? `<div class="seg">${flip("own", "Meus artefatos")}${asks.some((g) => !g[4]) ? flip("goal", "Metas batidas") : ""}${flip("std", "Padrão")}</div>`
            : `<button type="button" class="btn" data-do="calc" data-v="${p.id}" ${busy ? "disabled" : ""}>Calcular com os meus artefatos</button>`;
    const swap =
      own && got.swap
        ? box(
            "Qual peça trocar primeiro",
            got.swap
              .map(([slot, gain, main]) => {
                const x = piecesOf(p)[slot];
                const good = gain < 1.5;
                return `<div class="tip">${setPic(setById(x.set), SLOT[slot][1], x.r)}<div><p><b>${SLOT[slot][0]}</b></p><small>${good ? "já está boa" : main === x.main ? `${STAT[main].replace("Bônus de ", "")}, com subatributos melhores` : `trocar ${STAT[x.main].replace("Bônus de ", "")} por ${STAT[main].replace("Bônus de ", "")}`}</small></div><strong>${good ? "" : `até +${Math.round(gain)}%`}</strong></div>`;
              })
              .join(""),
          ) +
          box(
            "Subatributos que mais rendem",
            Object.entries(got.worth)
              .filter(([k, v]) => k !== "base" && v / 2 >= 0.15)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 4)
              .map(
                ([k, v]) =>
                  `<div><span>${STAT[k]}</span><b>+${(v / 2).toFixed(1).replace(".", ",")}%</b></div>`,
              )
              .join(""),
            "Por aumento",
          )
        : "";
    const tested = sim
      ? calc +
        (aim && aim.gain !== undefined
          ? box(
              "Dano",
              `<div><span>Com as metas batidas</span><b>${aim.gain < 0 ? "−" : "+"}${Math.round(Math.abs(aim.gain))}%</b></div>`,
            )
          : "") +
        swap +
        box(
          "Armas",
          list(
            arms(
              own || aim
                ? (aim || got).wp
                : sim.wp.map(([k, v]) => [
                    k,
                    DB.weapons.find((w) => w.k === k).r === 5 ? 1 : 5,
                    v,
                  ]),
            ),
            6,
          ),
          label,
        ) +
        (aim ? "" : box("Sets", list(sets(own ? got.set : sim.set), 4), label))
      : "";
    const guide = sim ? " nos guias" : "";
    const guides = has
      ? (tip.wp && tip.wp.length
          ? box("Armas" + guide, list(arms(tip.wp), 5), tip.team)
          : "") +
        (tip.wp2 && !sim
          ? box("Armas", list(arms(tip.wp2.wp), 5), tip.wp2.team)
          : "") +
        box("Sets" + guide, list(sets(tip.set), 3), est("set"))
      : "";
    const main =
      box(
        "Metas",
        goals + tools,
        any < 5
          ? `${any} de 5 artefatos`
          : !edit && teamFor(p)
            ? "No time escolhido"
            : "",
      ) +
      (tals
        ? box("Talentos", tals, lv ? "" : est("order", "Prioridade"))
        : "") +
      (mains
        ? box(
            "Atributos principais",
            mains +
              (tip.subs
                ? `<div class="subs"><span>Subatributos</span><b>${esc(tip.subs)}</b></div>`
                : ""),
            est("main") || est("subs"),
          )
        : "");
    const from = [
      ...[
        ...(tip.src || []),
        ...(lv ? [TALENTS.src] : []),
        ...(is ? ROLES.src : []),
      ].map(
        ([n, url, v]) =>
          `<a href="${url}" target="_blank" rel="noopener">${n}</a>${v ? " " + v : ""}`,
      ),
      sim &&
        `<a href="https://gcsim.app" target="_blank" rel="noopener">gcsim</a> (<a href="https://github.com/Kaiooleo/GIfarm/tree/main/tools/gcsim" target="_blank" rel="noopener">código</a>) com ${sim.teams.map((t) => t.map((id) => esc(CH[id].n)).join(", ")).join("; ")}`,
    ].filter(Boolean);
    return `<div class="tips">${way}<div class="side">${main}${sim && guides ? `<div class="side guides">${guides}</div>` : ""}</div><div class="side">${(sim ? tested : guides) || '<p class="dim">Ainda sem guia para este jeito.</p>'}</div><p class="dim from">${from.join(" · ")}</p></div>`;
  }

  function partSum(p) {
    const lv = levelOf(p);
    const pieces = piecesOf(p);
    const cons = (acc().have[p.id] || {}).cons || 0;
    const w = p.wp && p.wp.id && L.weaponOf(DB, p.wp);
    const { total: t, base } = sheetOf(p);
    const mine = elOf(p.id).toLowerCase() + "_dmg_";
    const keys = [
      "hp",
      "atk",
      "def",
      "eleMas",
      "critRate_",
      "critDMG_",
      "enerRech_",
      mine,
    ];
    for (const k in STAT)
      if (!keys.includes(k) && /_dmg_$|^heal_$/.test(k) && t[k]) keys.push(k);
    const rows = keys
      .map((k) => {
        const v = t[k] || 0;
        const split =
          k in base
            ? `<small>${num(base[k])} + ${num(v - base[k])}</small>`
            : "";
        return `<div><span>${STAT[k]}</span>${split}<b>${statText(k, v)}</b></div>`;
      })
      .join("");
    const n = Object.keys(pieces).length;
    const at = w && L.weaponAt(ST, p.wp);
    const sub = at && Object.keys(at).find((k) => k !== "atk");
    // C3 e C5 dão +3 a um talento cada
    const up35 = (CH[p.id].vars ? CH[p.id].vars[elOf(p.id)] : CH[p.id]).plus;
    const plus = up35.filter((x, i) => cons >= (i ? 5 : 3));
    const file = `img/cons/${p.id}${CH[p.id].vars ? elOf(p.id) : ""}.webp`;
    const stars6 = [1, 2, 3, 4, 5, 6]
      .map(
        (n) =>
          `<button type="button" class="${n <= cons ? "lit" : ""}" data-do="cons" data-v="${p.id}:${n}" aria-pressed="${n <= cons}" aria-label="Constelação ${n}" title="C${n}"><i style="background-image:url(${file});background-position:${(n - 1) * 20}% 0"></i></button>`,
      )
      .join("");
    const tal = TAL.map((name, k) => {
      const h = acc().have[p.id] || {};
      const v = (p.tal && p.tal[k] && p.tal[k][0]) || (h.tal && h.tal[k]);
      return `<div${v === 10 ? ' class="top10"' : ""}>${skillPic(p.id, k)}<b>${v || "–"}${v && plus.includes(k) ? "<small>+3</small>" : ""}</b><span>${name}</span></div>`;
    }).join("");
    // efeitos dos sets equipados; sem nenhum, os do set escolhido para farmar
    const on = L.setsOn(pieces);
    const plan = L.setsOf(p);
    const list = on.length ? on : plan.map((id) => [id, p.art.mix ? 2 : 4]);
    const sets = list
      .map(([id, c]) => {
        const s = setById(id);
        return `<div class="active">${setPic(s)}<div><h3>${esc(s.n)}</h3><p class="dim">${c >= 4 ? "4 peças" : "2 peças"}${on.length ? "" : " · ainda não equipado"}</p></div></div><div class="fx"><p><b>2 peças</b>${esc(s.p2)}</p>${c >= 4 ? `<p><b>4 peças</b>${esc(s.p4)}</p>` : ""}</div>`;
      })
      .join("");
    return `<div class="sum"><div class="side">
      <article class="gear">${
        w
          ? `<div class="top">${weaponPic(w)}<div><h3>${esc(w.n)}</h3>${stars(w.r)}<p class="dim">R${p.wp.ref || 1} · ${lvText(p.wp.from, p.wp.up)}</p></div></div>
        <div class="attrs"><div><span>ATQ</span><b>${num(at.atk)}</b></div>${sub ? `<div><span>${STAT[sub]}</span><b>${statText(sub, at[sub])}</b></div>` : ""}</div><div class="fx"><p><b>${esc(w.pn)}</b>${passive(w, p.wp.ref || 1)}</p></div>`
          : `<button type="button" class="btn" data-do="weapons" data-v="${p.id}">Escolher arma</button>`
      }</article>
      <div class="tals3">${tal}</div><div class="cons" role="group" aria-label="Constelações">${stars6}</div></div>
      <div class="side"><article class="sheet"><div class="row"><h2>Status</h2><span class="dim push">${[lv.guess && "Nível 90/90", n < 5 && `${n} de 5 artefatos`].filter(Boolean).join(" · ")}</span></div>${rows}</article>${sets ? `<article class="gear">${sets}</article>` : ""}</div></div>`;
  }

  // ---------- Peças de artefato ----------
  function pieceCards(p) {
    const pieces = piecesOf(p);
    const sum = {};
    const cards = Object.keys(SLOT)
      .map((slot) => {
        const x = pieces[slot];
        const v = `${p.id}:${slot}`;
        const [name, n] = SLOT[slot];
        const want = setById(L.farmSet(p));
        if (!x)
          return `<button type="button" class="piece none" data-do="piece" data-v="${v}">${want && piecesIn(want).includes(n) ? setPic(want, n) : ""}<span>${name}</span><b aria-hidden="true">+</b></button>`;
        for (const [k, q] of x.subs) sum[k] = (sum[k] || 0) + q;
        const s = setById(x.set);
        const r = L.rollsOf(ST, x);
        const rv = r && Math.round(r.reduce((q, y) => q + y.rv, 0) * 100);
        return `<button type="button" class="piece" data-do="piece" data-v="${v}" aria-label="Editar ${name}"><span class="head">${setPic(s, n, x.r)}<span><small>${STAT[x.main].replace("Bônus de ", "")}</small><b>${statText(x.main, L.mainValue(ST, x))}</b><small>+${x.lv}</small></span></span>
          <span class="subs">${x.subs.map(([k, q], i) => `<span><small>${STAT[k]}${r ? `<i class="dots" title="${plural(r[i].n, "roll", "rolls")}" aria-label="${plural(r[i].n, "roll", "rolls")}">${"•".repeat(r[i].n)}</i>` : ""}</small><b>${subText(k, q)}</b></span>`).join("")}</span><small class="of">${esc(s.n)}${r ? `<span>RV ${rv}%</span>` : ""}</small></button>`;
      })
      .join("");
    const total = L.SUBS.filter((k) => sum[k])
      .map((k) => `<span>${STAT[k]} <b>${subText(k, sum[k])}</b></span>`)
      .join("");
    return `<div class="pieces">${cards}</div>${total ? `<h3 class="sub">Soma dos subatributos</h3><div class="chips">${total}</div>` : ""}`;
  }
  let draft = null; // { id, slot, x } — peça em edição
  /** Muda a raridade da peça; a de 4 estrelas vai só até +16. */
  function setRarity(x, r) {
    delete x.r;
    if (r === 4) x.r = 4;
    x.lv = Math.min(x.lv, L.topLevel(x.r));
  }
  function openPiece() {
    const { id, slot, x } = draft;
    const p = acc().plans[idx(id)];
    const [name, n] = SLOT[slot];
    const s = x.set && setById(x.set);
    const mains = L.SLOTS[slot];
    const opt = (k, now, label) =>
      `<option value="${k}" ${k === now ? "selected" : ""}>${label || STAT[k]}</option>`;
    const flat = (k) =>
      STAT[k] + (["hp_", "atk_", "def_"].includes(k) ? " %" : "");
    open(`<form id="piece" class="${elOf(id)}" novalidate><div class="row"><h2>${name}</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      <button type="button" class="pickset" data-do="pieceset">${s ? setPic(s, n, x.r) : ""}<span>${s ? esc(s.n) : "Escolher set"}</span><small>${s ? "Trocar" : ""}</small></button>
      <fieldset><label>Atributo principal<select name="main" ${mains.length < 2 ? "disabled" : ""}>${mains.map((k) => opt(k, x.main, flat(k))).join("")}</select></label><label>Nível<select name="lv">${Array.from(
        { length: L.topLevel(x.r) + 1 },
        (_, i) => L.topLevel(x.r) - i,
      )
        .map((i) => opt(i, x.lv, "+" + i))
        .join(
          "",
        )}</select></label><label>Raridade<select name="r" ${s && s.r === 4 ? "disabled" : ""}>${[5, 4].map((r) => opt(r, x.r || 5, r + " estrelas")).join("")}</select></label></fieldset>
      <fieldset class="subs4"><legend>Subatributos</legend>${[0, 1, 2, 3]
        .map((i) => {
          const [k, q] = x.subs[i] || [];
          return `<select name="k${i}" aria-label="Subatributo ${i + 1}"><option value="">–</option>${L.SUBS.map((o) => opt(o, k, flat(o))).join("")}</select><input name="v${i}" inputmode="decimal" autocomplete="off" placeholder="Valor" aria-label="Valor do subatributo ${i + 1}" value="${q ? String(q).replace(".", ",") : ""}" />`;
        })
        .join("")}</fieldset>
      <p class="hot" id="err" role="alert" hidden></p>
      <div class="row"><button class="btn main">Salvar</button>${piecesOf(p)[slot] ? `<button type="button" class="btn push" data-do="droppiece">Tirar a peça</button>` : ""}</div></form>`);
    fitSubs();
  }
  /** Passa o que está na tela para o rascunho; `strict` confere os valores. */
  function readPiece(strict) {
    const f = $("piece").elements;
    const x = draft.x;
    delete x.real; // editada à mão: os rolls passam a ser calculados
    x.main = f.main.value;
    x.lv = +f.lv.value;
    x.subs = [];
    for (let i = 0; i < 4; i++) {
      const k = f["k" + i].value;
      const q = parseFloat(f["v" + i].value.replace("%", "").replace(",", "."));
      if (!k && !(q > 0)) continue;
      if (strict) {
        if (!k) throw `Escolha o atributo do valor ${f["v" + i].value}.`;
        if (!(q > 0)) throw `${STAT[k]}: falta o valor.`;
      }
      if (k) x.subs.push([k, q > 0 ? q : 0]);
    }
    if (!strict) return;
    if (!x.set) throw "Escolha o set da peça.";
    const e = L.pieceError(ST, x);
    if (!e) return;
    const v = e.k && x.subs.find((y) => y[0] === e.k)[1];
    throw {
      main: () => `${STAT[e.k]} já é o atributo principal.`,
      twice: () => `${STAT[e.k]} está repetido.`,
      value: () =>
        `${STAT[e.k]} ${subText(e.k, v)} não existe no jogo. Tente ${L.nearSubs(
          ST,
          e.k,
          v,
          x.lv,
          x.r,
        )
          .map((n) => subText(e.k, n))
          .join(" ou ")}.`,
      high: () =>
        `${STAT[e.k]} ${subText(e.k, v)}: no +${x.lv}, o máximo é ${subText(e.k, e.max)}.`,
      total: () =>
        `Os quatro valores juntos são altos demais para uma peça +${x.lv}.`,
      few: () =>
        `Os quatro valores juntos são baixos demais para uma peça +${x.lv}.`,
    }[e.t]();
  }
  /** Tira das listas o principal e o que já foi usado; mostra os limites. */
  function fitSubs() {
    const f = $("piece").elements;
    const boxes = [0, 1, 2, 3].map((i) => [f["k" + i], f["v" + i]]);
    for (const [k, v] of boxes)
      if (k.value === f.main.value) k.value = v.value = "";
    for (const [k, v] of boxes) {
      const used = boxes.map((b) => b[0]).filter((b) => b !== k);
      k.querySelectorAll("option[value]").forEach((o) => {
        const off =
          !!o.value &&
          (o.value === f.main.value || used.some((b) => b.value === o.value));
        o.hidden = o.disabled = off;
      });
      v.disabled = !k.value;
      if (!k.value) v.value = "";
      v.placeholder = k.value
        ? L.subRange(ST, k.value, +f.lv.value, draft.x.r)
            .map((n) => String(n).replace(".", ","))
            .join(" a ")
        : "";
    }
  }

  // ---------- Escolha de arma e set ----------
  // Lista de ícones de um lado e, do outro, os detalhes de quem está marcado.
  // Arma que a pessoa tem entra com o número negativo dela em `arms`.
  let choice = null; // { kind, id, now, at, lv, ref }
  const armOf = (i) => acc().arms.find((m) => m.i === i);
  const weaponBy = (id) => DB.weapons.find((w) => w.id === id);
  /** Quem usa a arma, menos `but`. */
  const holders = (i, but) =>
    acc().plans.filter((p) => p.wp && p.wp.i === i && p.id !== but);
  const armText = (m) => `Nv. ${lvText(m.n, m.up)} · R${m.ref}`;
  /** A arma como no inventário do jogo: refinamento e quem usa nos cantos. */
  const armPic = (m) => {
    const who = holders(m.i);
    return `<div class="armpic">${weaponPic(weaponBy(m.id))}<b class="rf${m.ref === 5 ? " max" : ""}" role="img" aria-label="Refinamento ${m.ref}">${m.ref}</b>${
      who.length
        ? `<div class="who">${who
            .slice(0, 2)
            .map((p) => face(p.id))
            .join("")}</div>`
        : ""
    }</div>`;
  };
  const withWho = (i, but) => {
    const list = holders(i, but).map((p) => esc(CH[p.id].n));
    return list.length ? `com ${list.join(", ")}` : "";
  };
  const byArm = (x, y) => {
    const [v, w] = [weaponBy(x.id), weaponBy(y.id)];
    return w.r - v.r || y.n - x.n || v.n.localeCompare(w.n, "pt");
  };
  function openChoice(kind, id) {
    const p = acc().plans[idx(id)] || {};
    const now =
      kind === "arm"
        ? 0
        : kind === "piece"
          ? draft.x.set
          : kind === "set" || kind === "set2"
            ? p.art && p.art[kind]
            : p.wp && (p.wp.i ? -p.wp.i : p.wp.id);
    const arms = kind === "weapon" || kind === "arm";
    choice = {
      kind,
      id,
      now,
      at: now,
      lv: kind === "arm" ? "90" : "1",
      ref: 1,
    };
    const c = CH[id];
    const tile = (x, pic, words, v = x.id, sub = "") =>
      `<button type="button" data-do="look" data-v="${v}" data-n="${esc(plain(words))}" data-st="${esc(x.st || "")}" aria-pressed="${v === choice.at}">${pic}<span>${esc(x.n)}${sub ? `<small>${sub}</small>` : ""}${!arms && x.r !== 4 ? `<small>${x.v} · ${dayMonth(DB.versions[x.v]).split(" ")[1]}</small>` : ""}</span></button>`;
    const group = (name, html) =>
      `<div class="group">${name ? `<h3>${name}</h3>` : ""}<div class="tiles">${html}</div></div>`;
    let list;
    let filter = "";
    if (!arms) {
      const byYear = {};
      for (const s of [...DB.sets].sort(newest)) {
        if (kind === "piece" && !piecesIn(s).includes(SLOT[draft.slot][1]))
          continue;
        // os de 4 estrelas ficam juntos, no fim
        const y = s.r === 4 ? "0" : DB.versions[s.v].slice(0, 4);
        byYear[y] =
          (byYear[y] || "") +
          tile(
            s,
            setPic(s),
            [s.n, s.en, s.p1, s.p2, s.p4].filter(Boolean).join(" "),
          );
      }
      list = Object.keys(byYear)
        .sort((x, y) => y - x)
        .map((y) => group(+y ? y : stars(4), byYear[y]))
        .join("");
    } else {
      const mine = DB.weapons.filter((w) => !c || w.w === c.w).sort(newest);
      const have = c
        ? acc()
            .arms.filter((m) => weaponBy(m.id).w === c.w)
            .sort(byArm)
        : [];
      const owned = have.map((m) => {
        const w = weaponBy(m.id);
        return tile(
          w,
          armPic(m),
          w.n + " " + w.k,
          -m.i,
          "Nv. " + lvText(m.n, m.up),
        );
      });
      list = [5, 4, 3]
        .map((r) =>
          group(
            stars(r),
            mine
              .filter((w) => w.r === r)
              .map((w) => tile(w, weaponPic(w), w.n + " " + w.k))
              .join(""),
          ),
        )
        .join("");
      if (owned.length) list = group("Minhas armas", owned.join("")) + list;
      const stats = [...new Set(mine.map((w) => w.st))].sort((x, y) =>
        x.localeCompare(y, "pt"),
      );
      filter = `<select id="fst" aria-label="Atributo secundário"><option value="">Atributo</option>${stats.map((t) => `<option>${esc(t)}</option>`).join("")}</select>`;
    }
    open(`<div class="choice ${c ? elOf(id) : ""}"><div class="row"><h2>${c ? `${kind === "weapon" ? WEAPON[c.w] : "Set"} de ${esc(c.n)}` : "Adicionar arma"}</h2><button type="button" class="btn push" data-do="${kind === "piece" ? "backpiece" : "close"}">${kind === "piece" ? "Voltar" : "Fechar"}</button></div>
      <div class="find"><input id="findw" type="search" placeholder="${arms ? "Buscar em português ou inglês" : "Buscar por nome ou efeito"}" aria-label="Buscar" />${filter}</div>
      <div class="list">${list}<p class="dim" id="nofind" hidden>Nada com esse filtro.</p></div>
      <div class="look" id="look"></div></div>`);
    dlg.classList.add("wide");
    // sem nada escolhido, já mostra os detalhes do primeiro
    if (!dlg.querySelector('.tiles [aria-pressed="true"]'))
      choice.at = +dlg.querySelector(".tiles button").dataset.v;
    look();
    const on = dlg.querySelector('.tiles [aria-pressed="true"]');
    if (on) on.scrollIntoView({ block: "center" });
  }
  /** Uma arma do estoque: nível, refinamento e quem usa. */
  function openArm(i) {
    const m = armOf(i);
    const w = weaponBy(m.id);
    const who = withWho(i);
    open(`<div class="stack"><div class="row"><h2>${esc(w.n)}</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      <div class="row">${armPic(m)}<div>${stars(w.r)}${who ? `<p class="dim">${who}</p>` : ""}</div></div>
      <fieldset><label>Nível<select data-mine="${i}:lv">${levelOptions({ from: m.n, up: m.up, to: 90 })}</select></label><label>Refinamento<select data-mine="${i}:ref">${[1, 2, 3, 4, 5].map((n) => option(n, "R" + n, m.ref)).join("")}</select></label></fieldset>
      ${who ? "" : `<div class="row"><button type="button" class="btn" data-do="droparm" data-v="${i}">Remover</button></div>`}</div>`);
  }
  // ---------- Leitor: armas e materiais pelos prints do inventário ----------
  let scan = {}; // { msg } · { at, of } lendo · { list, ... } lido
  let readers = null;
  function setScan(next) {
    scan = next;
    const box = $("scanbox");
    if (box) box.outerHTML = viewScan();
  }
  const pixels = (img) => {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    return { c, im: g.getImageData(0, 0, c.width, c.height) };
  };
  const loadImage = (src) =>
    new Promise((ok, no) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = no;
      img.src = src;
    });
  async function getReaders() {
    if (readers) return readers;
    const [ref, arms, mats] = await Promise.all([
      fetch("scan/ref.json").then((r) => r.json()),
      loadImage("scan/sheet.webp"),
      loadImage(`img/mats-${IC.mats.h}.webp`),
    ]);
    const sheet = (img) => {
      const { im } = pixels(img);
      return { data: im.data, w: im.width, h: im.height };
    };
    const base = {
      ref,
      sheet: sheet(arms),
      weapons: DB.weapons.map(({ id, r }) => ({ id, r })),
      mats: {
        sheet: sheet(mats),
        pos: IC.mats.pos,
        cols: IC.mats.cols,
        list: Object.keys(DB.mats).map((id) => {
          const { r, f, t } = DB.mats[id];
          return { id: +id, r, f, star: t !== "local" && t !== "ore" };
        }),
      },
    };
    // vários prints ao mesmo tempo, sem tomar o computador todo
    const n = Math.max(
      1,
      Math.min(3, (navigator.hardwareConcurrency || 2) - 1),
    );
    readers = Array.from({ length: n }, () => {
      const w = new Worker("scan/scan.js");
      w.postMessage(base);
      return w;
    });
    return readers;
  }
  function stopReaders() {
    (readers || []).forEach((w) => w.terminate());
    readers = null;
  }
  async function readShots(files) {
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    const me = { at: 0, of: list.length };
    setScan(me);
    const shots = [];
    const part = list.map(() => 0);
    const step = (i, v) => {
      part[i] = v;
      me.at = part.reduce((a, b) => a + b, 0) / list.length;
      const bar = scan === me && document.querySelector("#scanbox .meter i");
      if (bar) bar.style.width = me.at * 100 + "%";
    };
    const readOne = async (w, i) => {
      const url = URL.createObjectURL(list[i]);
      const { c, im } = pixels(await loadImage(url));
      URL.revokeObjectURL(url);
      const got = await new Promise((ok, no) => {
        w.onerror = no;
        w.onmessage = ({ data }) =>
          data.list ? ok(data) : step(i, data.at * 0.98);
        w.postMessage({ im: { data: im.data, w: im.width, h: im.height } });
      });
      for (const x of got.list) {
        // a carta recortada, para conferir
        const t = document.createElement("canvas");
        t.width = 72;
        t.height = 88;
        const s = x.w * got.k;
        t.getContext("2d").drawImage(
          c,
          ...[x.x * got.k, x.y * got.k, s, s * 1.22, 0, 0, 72, 88],
        );
        x.pic = t.toDataURL("image/jpeg", 0.85);
      }
      shots[i] = got.list;
      step(i, 1);
    };
    try {
      let next = 0;
      await Promise.all(
        (await getReaders()).map(async (w) => {
          while (next < list.length && scan === me) await readOne(w, next++);
        }),
      );
    } catch {
      stopReaders();
      if (scan === me) setScan({ msg: "Não consegui ler. Tente de novo." });
      return;
    }
    if (scan !== me) return;
    const arms = L.joinShots(shots.map((l) => l.filter((x) => !x.mat))).filter(
      (x) => x.id,
    );
    const cards = shots.flat().filter((x) => x.mat);
    const mats = L.joinMats(cards.filter((x) => x.id));
    const all = [...mats, ...arms];
    if (!all.length)
      return setScan({
        msg: "Não achei armas nem materiais. Mande a tela inteira, sem cortar e sem reduzir.",
      });
    for (const x of all) {
      // igual ao que já estava guardado: o número não é dúvida
      if (x.mat && x.n === acc().stock[x.id])
        x.why = x.why.filter((w) => w !== "quantidade");
      // só entra sozinho o que foi lido com certeza
      x.take = !x.why.length && (x.mat || weaponBy(x.id).r > 3 || x.n > 1);
    }
    setScan({
      list: all,
      empty: shots.filter((l) => !l.length).length,
      out: shots.flat().filter((x) => !x.id),
    });
  }
  const itemOf = (x) => (x.mat ? DB.mats[x.id] : weaponBy(x.id));
  /** Escolhe o item certo de uma carta: `at` é "list:3" ou "out:0". */
  let fixing = null; // { at, mat }
  function openFix(at) {
    const [k, i] = at.split(":");
    const x = scan[k][i];
    fixing = { at, mat: x.mat };
    const tile = (mat, id, m, pic) =>
      `<button type="button" data-do="setfix" data-v="${mat ? "m" : "w"}${id}" data-kind="${mat ? "m" : "w"}" data-n="${esc(plain(m.n) + " " + m.k)}">${pic}<span>${esc(m.n)}</span></button>`;
    const matPic = (id) =>
      `<div class="ic r${DB.mats[id].r}">${sprite("mats", id, DB.mats[id].n)}</div>`;
    const near = [x.id, x.next].filter(Boolean);
    const sort = (ids, get) =>
      ids.sort(
        (a, b) =>
          near.includes(b) - near.includes(a) ||
          get(a).n.localeCompare(get(b).n, "pt"),
      );
    const mats = sort(Object.keys(DB.mats).map(Number), (id) => DB.mats[id])
      .map((id) => tile(true, id, DB.mats[id], matPic(id)))
      .join("");
    const arms = sort(
      DB.weapons.map((w) => w.id),
      weaponBy,
    )
      .map((id) => tile(false, id, weaponBy(id), weaponPic(weaponBy(id))))
      .join("");
    open(`<div class="stack fixbox"><div class="row"><img src="${x.pic}" alt="Carta no print" width="60" height="73" /><h2>Qual é este item?</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      <div class="seg">${[
        ["m", "Materiais"],
        ["w", "Armas"],
      ]
        .map(
          ([v, n]) =>
            `<button type="button" data-do="fixkind" data-v="${v}">${n}</button>`,
        )
        .join("")}</div>
      <input id="findfix" type="search" placeholder="Buscar em português ou inglês" aria-label="Buscar" />
      <div class="tiles">${mats}${arms}</div><p class="dim" id="nofix" hidden>Nada com esse nome.</p></div>`);
    dlg.classList.add("wide");
    filterFix();
    $("findfix").focus();
  }
  function filterFix() {
    const q = plain($("findfix").value.trim());
    const key = q.replace(/[^a-z0-9]/g, "");
    const kind = fixing.mat ? "m" : "w";
    let n = 0;
    dlg.querySelectorAll(".tiles button").forEach((b) => {
      const hit =
        b.dataset.kind === kind &&
        (b.dataset.n.includes(q) || (key && b.dataset.n.includes(key)));
      b.hidden = !hit;
      n += !!hit;
    });
    $("nofix").hidden = n > 0;
    dlg
      .querySelectorAll("[data-do=fixkind]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === kind));
  }
  function setFix(v) {
    const [k, i] = fixing.at.split(":");
    const x = scan[k][i];
    const mat = v[0] === "m";
    if (!mat) {
      x.n = x.mat ? 1 : Math.min(90, Math.max(1, x.n));
      x.ref = (!x.mat && x.ref) || 1;
    }
    Object.assign(x, {
      mat,
      id: +v.slice(1),
      take: true,
      // o nome está certo; a quantidade ou o nível em dúvida continua
      why: x.why.filter(
        (w) => mat === !!x.mat && w !== "material" && w !== "arma",
      ),
      fixed: true,
    });
    if (k === "out") {
      scan.out.splice(i, 1);
      scan.list.push(x);
    }
    dlg.close();
    setScan(scan);
  }
  const SCAN_PARTS = {
    doubt: ["Confira", (x) => x.why.length || x.fixed],
    mats: [
      "Materiais que mudaram",
      (x) => x.mat && !x.why.length && !x.fixed && !sameMat(x),
    ],
    arms: ["Armas", (x) => !x.mat && !x.why.length && !x.fixed],
  };
  function scanRow(x, i) {
    const bad = (k) => (x.why.includes(k) ? 'class="doubt"' : "");
    const item = itemOf(x);
    const name = `<button type="button" data-do="fix" data-v="list:${i}" ${bad(x.mat ? "material" : "arma")}>${esc(item.n)}</button>`;
    const more = x.mat
      ? `<input data-scan="${i}:n" type="number" min="0" inputmode="numeric" aria-label="Quantidade" value="${x.n}" ${bad("quantidade")} /><span class="dim">Era ${num(acc().stock[x.id] || 0)}</span>`
      : `<select data-scan="${i}:n" aria-label="Nível" ${bad("nível")}>${Array.from({ length: 90 }, (_, n) => option(n + 1, "Nv. " + (n + 1), x.n)).join("")}</select>
        <select data-scan="${i}:ref" aria-label="Refinamento" ${bad("refinamento")}>${[1, 2, 3, 4, 5].map((n) => option(n, "R" + n, x.ref)).join("")}</select>`;
    return `<div class="scanrow"><input type="checkbox" data-take="${i}" aria-label="Guardar ${esc(item.n)}" ${x.take ? "checked" : ""} /><img src="${x.pic}" alt="Carta no print" width="48" height="59" /><div>${name}${more}</div></div>`;
  }
  const sameMat = (x) =>
    x.mat && !x.why.length && !x.fixed && (acc().stock[x.id] || 0) === x.n;
  function viewScan() {
    const wrap = (html) =>
      `<section id="scanbox" class="stack">${html}</section>`;
    if (scan.of)
      return wrap(
        `<p role="status">Lendo ${plural(scan.of, "print", "prints")}</p>${meter(scan.at)}<div class="row"><button type="button" class="btn" data-do="stopscan">Cancelar</button></div>`,
      );
    const pick = (main) =>
      `<button type="button" class="btn ${main ? "main" : ""}" data-do="shots">${main ? "Escolher prints" : "Ler outros"}</button><input type="file" id="shots" accept="image/*" multiple hidden />`;
    if (!scan.list)
      return wrap(
        `${scan.msg ? `<p class="hot" role="alert">${esc(scan.msg)}</p>` : ""}<p>Prints do inventário, de armas ou de materiais. Escolha um ou mais, ou cole com Ctrl+V.</p><div class="row">${pick(true)}</div>`,
      );
    const { list, empty, out } = scan;
    const same = list.filter(sameMat).length;
    const part = (key) => {
      const [name, test] = SCAN_PARTS[key];
      const some = list.filter(test);
      const on = some.some((x) => x.take);
      const html = list.map((x, i) => (test(x) ? scanRow(x, i) : "")).join("");
      return (
        html &&
        `<div class="row"><h3>${name}</h3><button type="button" class="btn push" data-do="takeall" data-v="${key}:${on ? 0 : 1}">${on ? "Recusar todos" : "Marcar todos"}</button></div><div class="scans">${html}</div>`
      );
    };
    const mats = list.filter((x) => x.mat).length;
    const arms = list.length - mats;
    return wrap(`<div class="row"><h2>${[mats && plural(mats, "material lido", "materiais lidos"), arms && plural(arms, "arma lida", "armas lidas")].filter(Boolean).join(" e ")}</h2></div>
      ${same ? `<p class="dim">${plural(same, "material já estava certo", "materiais já estavam certos")}.</p>` : ""}
      ${empty ? `<p class="hot">${plural(empty, "print", "prints")} sem armas nem materiais.</p>` : ""}
      <div class="row"><button type="button" class="btn main" data-do="takescan">Guardar</button>${pick()}<button type="button" class="btn" data-do="dropscan">Descartar leitura</button></div>
      ${Object.keys(SCAN_PARTS).map(part).join("")}
      ${restHtml()}
      ${out.length ? `<h3>Não reconheci ou o site não usa</h3><div class="outs">${out.map((x, i) => `<button type="button" data-do="fix" data-v="out:${i}" aria-label="Escolher o item desta carta"><img src="${x.pic}" alt="" width="48" height="59" /></button>`).join("")}</div>` : ""}`);
  }
  /** As armas do site que não apareceram nos prints. */
  function restHtml() {
    const arms = scan.list.filter((x) => !x.mat);
    if (!arms.length) return "";
    const { rest } = L.takeArms(DB, clone(acc()), arms);
    if (!rest.length) return "";
    const drop = (scan.drop = scan.drop || new Set());
    const on = rest.some((i) => drop.has(i));
    const row = (m) =>
      `<label class="restrow"><input type="checkbox" data-drop="${m.i}" ${drop.has(m.i) ? "checked" : ""} />${armPic(m)}<span>${esc(weaponBy(m.id).n)}<small>Nv. ${lvText(m.n, m.up)}</small></span></label>`;
    return `<div class="row"><h3>No site, mas não nos prints: ${num(rest.length)}</h3><button type="button" class="btn push" data-do="dropall" data-v="${on ? 0 : 1}">${on ? "Desmarcar todas" : "Marcar todas"}</button></div><p class="dim">As marcadas saem do site ao guardar. Só marque se os prints mostram todas as suas armas.</p><div class="scans">${rest.map(armOf).sort(byArm).map(row).join("")}</div>`;
  }
  function takeScan() {
    const gone = scan.drop || new Set();
    const list = scan.list.filter((x) => x.take);
    const arms = list.filter((x) => !x.mat);
    const mats = list.filter((x) => x.mat);
    scan = {};
    if (!list.length && !gone.size) return draw();
    const put = (a) => {
      const m = mats.length && L.takeMats(a, mats, today());
      const w = (arms.length || gone.size) && L.takeArms(DB, a, arms);
      // só sai a que continua sem par depois das correções
      const out = w ? w.rest.filter((i) => gone.has(i)) : [];
      L.dropArms(a, out);
      return { m, w, out };
    };
    const { m, w, out } = put(clone(acc()));
    sub = "itens";
    change(
      put,
      [
        m && plural(m.changed, "material atualizado", "materiais atualizados"),
        w && w.added && plural(w.added, "arma nova", "armas novas"),
        w &&
          w.changed &&
          plural(w.changed, "arma atualizada", "armas atualizadas"),
        w &&
          w.same &&
          plural(w.same, "arma já estava certa", "armas já estavam certas"),
        out.length && plural(out.length, "arma removida", "armas removidas"),
      ]
        .filter(Boolean)
        .join(", ") + ".",
    );
  }
  document.addEventListener("paste", (e) => {
    if (dlg.open || !$("scanbox") || scan.of) return;
    const files = [...e.clipboardData.files];
    if (!files.length) return;
    e.preventDefault();
    readShots(files);
  });
  function armRows() {
    const list = [...acc().arms].sort(byArm).map((m) => {
      const w = weaponBy(m.id);
      return `<button type="button" data-do="arm" data-v="${m.i}">${armPic(m)}<span>${esc(w.n)}<small>Nv. ${lvText(m.n, m.up)}</small></span></button>`;
    });
    return `<section><div class="row"><h2>${plural(list.length, "arma", "armas")}</h2><button type="button" class="btn push" data-do="addarm">Adicionar arma</button></div><div class="tiles">${list.join("")}</div></section>`;
  }
  /** Detalhes do item marcado, com o botão de usar. */
  function look() {
    const { kind, id, now, at } = choice;
    const arms = kind === "weapon" || kind === "arm";
    const own = arms && at < 0 && armOf(-at);
    const x = (arms ? DB.weapons : DB.sets).find(
      (y) => y.id === (own ? own.id : at),
    );
    dlg
      .querySelectorAll(".tiles button")
      .forEach((b) => b.setAttribute("aria-pressed", +b.dataset.v === at));
    $("look").hidden = !x;
    if (!x) return;
    const mine = at === now && arms && acc().plans[idx(id)].wp;
    const ref = own ? own.ref : (mine && mine.ref) || choice.ref;
    const o = readLv(choice.lv);
    // a arma está com outro: os dois trocam
    const other =
      kind === "weapon" && at !== now && own && holders(own.i, id)[0];
    const old = other && acc().plans[idx(id)].wp;
    const swap = other
      ? `com ${esc(CH[other.id].n)}, que ${old && old.i ? `fica com ${esc(weaponBy(old.id).n)}` : "fica sem arma"}`
      : "";
    // nível e refinamento de uma arma que ainda não está guardada
    const level =
      own || mine
        ? own
          ? `<p class="dim">${[armText(own), swap || withWho(own.i, id)].filter(Boolean).join(" · ")}</p>`
          : ""
        : `<fieldset><label>Nível atual<select data-arm="lv">${levelOptions({ from: o.n, up: o.up, to: 90 })}</select></label><label>Refinamento<select data-arm="ref">${[1, 2, 3, 4, 5].map((n) => option(n, "R" + n, ref)).join("")}</select></label></fieldset>`;
    const body = !arms
      ? `<div><h3>${esc(x.n)}</h3>${setPlace(x)}${since(x)}</div><div class="ics five">${piecesIn(
          x,
        )
          .map((n) => setPic(x, n))
          .join("")}</div>${setText(x)}`
      : `<div class="top">${own ? armPic(own) : weaponPic(x)}<div><h3>${esc(x.n)}</h3>${stars(x.r)}${since(x)}</div></div>${level}${weaponStats(x)}<div class="fx"><p><b>${esc(x.pn)} · R${ref}</b>${passive(x, ref)}</p></div>`;
    $("look").innerHTML =
      `<div class="body">${body}</div>` +
      (kind === "piece" && at === now
        ? `<button type="button" class="btn" data-do="backpiece">Manter este set</button>`
        : at === now
          ? `<button type="button" class="btn" data-do="use" data-v="0">${kind === "weapon" ? "Tirar a arma" : "Tirar o set"}</button>`
          : `<button type="button" class="btn main" data-do="use" data-v="${at}">${kind === "arm" ? "Adicionar" : other ? `Trocar com ${esc(CH[other.id].n)}` : kind === "weapon" ? "Usar esta arma" : "Usar este set"}</button>`);
    $("look").firstChild.scrollTop = 0;
  }
  function filterChoice() {
    const q = plain($("findw").value.trim());
    const k = q.replace(/[^a-z0-9]/g, "");
    const st = $("fst") ? $("fst").value : "";
    let total = 0;
    dlg.querySelectorAll(".group").forEach((g) => {
      let n = 0;
      g.querySelectorAll("button").forEach((b) => {
        const t = b.dataset.n;
        b.hidden = !(
          (t.includes(q) || (k && t.includes(k))) &&
          (!st || b.dataset.st === st)
        );
        n += !b.hidden;
      });
      g.hidden = !n;
      total += n;
    });
    $("nofind").hidden = !!total;
    // o marcado saiu da lista: passa para o primeiro que ficou
    const left = [...dlg.querySelectorAll(".tiles button")].filter(
      (b) => !b.hidden,
    );
    if (left.length && !left.some((b) => +b.dataset.v === choice.at)) {
      choice.at = +left[0].dataset.v;
      look();
    }
  }
  function openConfig() {
    const o = acc().opt;
    const sel = (list, v) =>
      list
        .map(
          ([k, n]) =>
            `<option value="${k}" ${String(k) === String(v) ? "selected" : ""}>${n}</option>`,
        )
        .join("");
    open(`<div class="stack"><div class="row"><h2>Ajustes</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      <fieldset><legend>Conta</legend>
        <label class="full">Nome<input id="cname" maxlength="40" value="${esc(acc().name)}" /></label>
        <label class="full">UID<input id="cuid" inputmode="numeric" autocomplete="off" maxlength="10" value="${esc(o.uid || "")}" /></label>
        <p class="hot full" id="uiderr" role="alert" hidden>O UID tem 9 ou 10 números.</p>
        <label>Servidor<select id="cserver">${sel(
          [
            ["america", "América"],
            ["europe", "Europa"],
            ["asia", "Ásia"],
          ],
          o.server,
        )}</select></label>
        <label>Nível de Mundo<select id="cwl">${sel(
          [
            [8, "8"],
            [9, "9"],
          ],
          o.wl,
        )}</select></label>
        <label class="full">Endereço da busca automática<input id="crelay" type="url" autocomplete="off" placeholder="https://" value="${esc(o.relay || "")}" /></label></fieldset>
      <div class="row"><button type="button" class="btn main" data-do="import">Importar arquivo</button><button type="button" class="btn" data-do="backup">Baixar backup</button></div>
      <div class="row"><button type="button" class="btn" data-do="uid">Buscar personagens</button></div>
      <p class="legal">Site de fã, não oficial. Imagens e nomes do jogo: © HoYoverse.</p></div>`);
  }

  // ---------- Importar e backup ----------
  let incoming = null;
  function importText(text) {
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      return toast("Não consegui ler: o conteúdo não é um JSON válido.");
    }
    if (json && json.app === "genshin-farm" && valid(json)) {
      const before = clone(S);
      S = tidy({ v: 1, cur: json.cur || 0, accounts: clone(json.accounts) });
      mark();
      save();
      if (dlg.open) dlg.close();
      draw();
      return toast(`Backup de ${acc().name} carregado.`, () => {
        S = before;
        save();
        draw();
      });
    }
    const enka = L.readEnka(DB, EK, json);
    if (enka) return openShowcase(enka);
    const good = L.readGood(DB, json);
    if (!good || (!good.count && !good.chars.length))
      return toast(
        "Não reconheci esses dados. Use o arquivo do GI Helper ou um backup daqui.",
      );
    incoming = good;
    const chars = good.chars.length
      ? `<p>${plural(good.chars.length, "personagem lido", "personagens lidos")}, ${good.talents ? "com nível e talentos." : "com nível. Os talentos não vieram no arquivo e ficam como estão."}</p>`
      : "";
    const mats = good.count
      ? `<p>${plural(good.count, "material lido", "materiais lidos")}${good.ignored ? `, ${num(good.ignored)} sem uso no site` : ""}.${good.stock[L.MORA] === undefined ? " A Mora não veio no arquivo e fica como está." : ""}</p>`
      : "";
    open(`<div class="stack"><h2>Importar arquivo</h2>${chars}${mats}
      <div class="row">${
        good.count
          ? '<button type="button" class="btn main" data-do="replace">Substituir o estoque</button><button type="button" class="btn" data-do="mergein">Atualizar só os que vieram</button>'
          : '<button type="button" class="btn main" data-do="mergein">Atualizar personagens</button>'
      }<button type="button" class="btn" data-do="close">Cancelar</button></div></div>`);
  }
  function applyImport(all) {
    const g = incoming;
    if (dlg.open) dlg.close();
    change(
      (a) => {
        if (g.count) {
          // o que o arquivo não traz fica como está
          const keep = [L.MORA, L.SOLVENT_ID].filter(
            (id) => g.stock[id] === undefined && a.stock[id],
          );
          const old = a.stock;
          a.stock = Object.assign(all ? {} : clone(old), g.stock);
          keep.forEach((id) => (a.stock[id] = old[id]));
          a.log = L.snapshot(a.log, old, a.stock, today());
          // o estoque novo já veio sem o que foi gasto
          for (const p of a.plans) delete p.owe;
        }
        for (const c of g.chars) {
          const h = (a.have[c.id] = a.have[c.id] || {});
          // quem não lê talentos também não lê a ascensão: pergunta, a não ser
          // que ela já fosse conhecida neste mesmo nível
          const known = c.tal || !L.CAPS.includes(c.lv);
          const same = h.lv === c.lv && !h.ask;
          const up = known ? c.up && L.CAPS.includes(c.lv) : same && !!h.up;
          const ask = !known && !same;
          Object.assign(h, { lv: c.lv, up, ask });
          if (c.tal) h.tal = c.tal;
          // 0 pode ser só falta de leitura: não apaga o que já foi marcado
          if (c.cons) h.cons = c.cons;
          if (c.el) a.have[c.id].el = c.el;
          const p = a.plans.find((x) => x.id === c.id);
          if (!p || (c.el && c.el !== p.el)) continue;
          if (p.lv) {
            p.lv = levels({ n: c.lv, up, ask }, { n: p.lv.to, up: p.lv.toUp });
          }
          (p.tal || []).forEach((t, k) => {
            if (t && c.tal) p.tal[k] = [c.tal[k], Math.max(t[1], c.tal[k])];
          });
        }
      },
      [g.count && "Estoque", g.chars.length && "personagens"]
        .filter(Boolean)
        .join(" e ")
        .replace(/^p/, "P") + " em dia.",
    );
    if (g.count && acc().log.length > 1) openChanges(null, null, true);
  }
  // ---------- Busca pelo UID (Enka.Network) ----------
  // O Enka não deixa outros sites lerem a resposta: ela abre em outra aba, e a
  // pessoa copia e cola.
  const enkaUrl = () => `https://enka.network/api/uid/${acc().opt.uid}/`;
  const validUid = (v) => /^\d{9,10}$/.test(v);
  function setUid(v) {
    const ok = v === "" || validUid(v);
    $("uiderr").hidden = ok;
    if (ok) {
      acc().opt.uid = v;
      save();
    }
  }
  function searchUid() {
    const v = $("cuid").value.trim();
    setUid(v);
    if (!validUid(v)) {
      $("uiderr").hidden = false;
      return $("cuid").focus();
    }
    const relay = acc().opt.relay;
    if (relay) return fetchUid(relay, v);
    window.open(enkaUrl(), "_blank", "noopener,noreferrer");
    openEnka();
  }
  /** Busca pelo serviço da pessoa; se falhar, sobra copiar e colar. */
  async function fetchUid(relay, uid) {
    open(
      `<div class="stack"><div class="row"><h2>Buscar</h2><button type="button" class="btn push" data-do="close">Fechar</button></div><p role="status">Buscando no Enka…</p></div>`,
    );
    let msg = "A busca automática não respondeu.";
    try {
      const res = await fetch(`${relay}/${uid}`);
      if (res.ok) {
        const text = await res.text();
        return dlg.open ? importText(text) : undefined;
      }
      msg =
        {
          404: "O Enka não achou esse UID.",
          424: "O jogo está em manutenção ou acabou de atualizar.",
          429: "Muitas buscas seguidas. Espere um minuto.",
        }[res.status] || msg;
    } catch {
      // sem rede ou endereço errado
    }
    if (dlg.open) openEnka(msg);
  }
  function openEnka(msg) {
    open(`<div class="stack"><div class="row"><h2>Buscar</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      ${msg ? `<p class="hot" role="alert">${esc(msg)}</p>` : ""}
      <ol><li>Copie tudo da <a href="${enkaUrl()}" target="_blank" rel="noopener noreferrer">aba do Enka</a></li><li>Cole aqui</li></ol>
      <textarea id="paste" class="auto" rows="5" aria-label="Cole os dados do Enka aqui"></textarea></div>`);
    $("paste").focus();
  }
  let show = null;
  function openShowcase(e) {
    if (!e.chars.length)
      return openEnka(
        "A vitrine está vazia ou fechada. No jogo, ponha os personagens nela e ligue Mostrar detalhes dos personagens.",
      );
    show = e;
    const rows = e.chars
      .map((c, i) => {
        const w = c.wp && DB.weapons.find((x) => x.id === c.wp.id);
        const n = Object.keys(c.pieces).length;
        const diff = L.panelDiff(DB, ST, c);
        return `<label class="pickrow"><input type="checkbox" data-pick="${i}" checked />${face(c.id)}<span><strong>${esc(CH[c.id].n)}</strong><small>${lvText(c.lv, c.up)} · C${c.cons} · ${c.tal.join("/")}</small><small>${w ? `${esc(w.n)} R${c.wp.ref} · ` : c.noWp ? "Arma fora do site · " : ""}${n} de 5 artefatos${c.odd ? ` (${c.odd} fora: menos de 4 estrelas)` : ""}</small>${
          diff.length
            ? `<small class="hot">Diferente do jogo: ${diff.map(([k, a, b]) => `${STAT[k]} ${statText(k, a)} (jogo ${statText(k, b)})`).join(", ")}</small>`
            : c.panel
              ? '<small class="ok">Status iguais aos do jogo</small>'
              : ""
        }</span></label>`;
      })
      .join("");
    open(`<div class="stack"><div class="row"><h2>${plural(e.chars.length, "personagem", "personagens")}</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      <div class="picks">${rows}</div>
      <div class="row"><button type="button" class="btn main" data-do="takeshow">Importar</button></div></div>`);
  }
  function takeShowcase() {
    const list = show.chars.filter(
      (c, i) => dlg.querySelector(`[data-pick="${i}"]`).checked,
    );
    dlg.close();
    if (!list.length) return;
    change(
      (a) => {
        if (show.wl === 8 || show.wl === 9) a.opt.wl = show.wl;
        for (const c of list) {
          const h = (a.have[c.id] = a.have[c.id] || {});
          Object.assign(h, { lv: c.lv, up: c.up, ask: false, cons: c.cons });
          h.tal = c.tal;
          if (c.el) h.el = c.el;
          if (c.twin) a.opt.twin = c.twin;
          let p = a.plans.find((x) => x.id === c.id);
          if (!p) {
            // sem metas ainda: entra com a meta igual ao que já tem
            p = {
              id: c.id,
              off: true,
              lv: levels({ n: c.lv, up: c.up }, { n: c.lv, up: c.up }),
              tal: c.tal.map((t) => t && [t, t]),
            };
            a.plans.push(p);
          } else {
            if (p.lv)
              p.lv = levels(
                { n: c.lv, up: c.up },
                { n: p.lv.to, up: p.lv.toUp },
              );
            // talentos de outro elemento do Viajante não se misturam
            if (p.tal)
              p.tal = p.tal.map((t, k) =>
                t && c.tal[k] ? [c.tal[k], Math.max(t[1], c.tal[k])] : t,
              );
          }
          if (c.el) p.el = c.el;
          delete p.paid;
          delete p.owe;
          if (c.wp) {
            const goal =
              p.wp && p.wp.id === c.wp.id
                ? { n: p.wp.to, up: p.wp.toUp }
                : { n: 90 };
            p.wp = Object.assign(
              { id: c.wp.id, ref: c.wp.ref },
              levels(
                { n: c.wp.n, up: c.wp.up },
                p.off &&
                  !(p.wp && p.wp.id === c.wp.id) &&
                  p.lv &&
                  p.lv.from === p.lv.to
                  ? { n: c.wp.n, up: c.wp.up }
                  : goal,
              ),
            );
          }
          if (Object.keys(c.pieces).length) {
            p.art = Object.assign({ s: "farm" }, p.art, { p: clone(c.pieces) });
            if (p.art.s === "no") p.art.s = "farm";
            if (!p.art.pin) useDetected(p);
          }
        }
      },
      plural(list.length, "personagem importado.", "personagens importados."),
    );
  }
  const dump = () => JSON.stringify(Object.assign({ app: "genshin-farm" }, S));
  function backup() {
    const blob = new Blob([dump()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "gifarm.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setSaved({ at: Date.now() });
    if (!dlg.open) draw();
  }

  // ---------- Desenho ----------
  const VIEWS = {
    inicio: viewHome,
    farm: viewFarm,
    progresso: viewProgress,
    falta: viewMissing,
    estoque: viewStock,
  };
  function route() {
    const h = location.hash.slice(1);
    const id = h.startsWith("p-") ? +h.slice(2) : 0;
    if (id && idx(id) >= 0) return { v: "inicio", html: () => viewChar(id) };
    const v = VIEWS[h] ? h : "inicio";
    return { v, html: VIEWS[v] };
  }
  function compute() {
    sum = L.summary(DB, acc());
    each = L.byChar(DB, acc());
    when = L.forecast(DB, acc(), each);
    // "algum dia": como se fosse o único upando
    acc().plans.forEach((p, i) => {
      if (p.off) when[i] = L.forecastAlone(DB, acc(), each, i);
    });
  }
  function draw() {
    compute();
    const { v, html } = route();
    document
      .querySelectorAll("#nav a")
      .forEach((a) =>
        a.hash === "#" + v
          ? a.setAttribute("aria-current", "page")
          : a.removeAttribute("aria-current"),
      );
    $("main").innerHTML =
      !acc().plans.some((p) => !p.off) && (v === "farm" || v === "falta")
        ? '<div class="empty"><h2>Ninguém upando ainda</h2><a class="btn aslink" href="#inicio">Escolher personagem</a></div>'
        : html();
    $("back").hidden = !location.hash.startsWith("#p-") || v !== "inicio";
  }

  /** Ainda falta subir nesta meta? */
  const left = (p, k) =>
    (k[0] === "t" ? p.tal && p.tal[+k[1]] : p[k]) && L.nextStep(p, k);
  /** Metas prontas: a próxima fase é a dos artefatos. */
  function toArt(p) {
    delete p.off;
    if (!p.art || p.art.s === "no")
      p.art = Object.assign({}, p.art, { s: "farm" });
  }
  let fresh = null; // página aberta com metas sugeridas, ainda sem mudança
  let firstPart = "sum";
  /** Metas sugeridas para quem não tem; se nada mudar, elas somem ao sair. */
  function suggest(id) {
    const a = acc();
    const h = a.have[id] || {};
    const t = (k) => {
      const n = (h.tal && h.tal[k]) || 1;
      return [n, k ? Math.max(n, 9) : n];
    };
    const p = {
      id,
      off: true,
      lv: levels({ n: h.lv || 1, up: h.up, ask: h.ask }, { n: 90 }),
      tal: [t(0), t(1), t(2)],
    };
    if (h.el) p.el = h.el;
    a.plans.push(p);
    fresh = { id, was: JSON.stringify(p) };
  }
  /** Saiu da página sem mexer nas metas sugeridas: não ficam guardadas. */
  function dropFresh() {
    if (!fresh || location.hash === "#p-" + fresh.id) return;
    const i = idx(fresh.id);
    if (i >= 0 && JSON.stringify(acc().plans[i]) === fresh.was) {
      acc().plans.splice(i, 1);
      save();
    }
    fresh = null;
  }
  /** Nível atual ou meta escolhidos na lista. */
  function setLevel(v, val) {
    const [id, k, side] = v.split(":");
    const now = side === "from";
    change(
      (a) => {
        const p = a.plans[idx(+id)];
        if (k[0] === "t") {
          const t = p.tal[+k[1]];
          t[now ? 0 : 1] = +val;
          t[1] = Math.max(...t);
        } else {
          const { from, up, ask, to, toUp, ...rest } = p[k];
          p[k] = Object.assign(
            rest,
            now
              ? levels(readLv(val), { n: to, up: toUp })
              : levels({ n: from, up, ask }, readLv(val)),
          );
        }
        if (now && p.paid) delete p.paid[k];
        if (now && p.owe) delete p.owe[k];
        note(a, p);
      },
      now
        ? `${goalName(k)} ${k[0] === "t" ? val : lvText(...Object.values(readLv(val)))}. O estoque não mudou.`
        : "",
    );
  }
  /** Leva uma meta ao máximo: nível 90 ou talento 10. */
  function toMax(p, k) {
    if (k[0] === "t") p.tal[+k[1]][1] = 10;
    else {
      p[k].to = 90;
      delete p[k].toUp;
    }
  }
  /** Muda a categoria do personagem, a qualquer distância das metas. */
  function setCategory(id, k) {
    change(
      (a) => {
        const p = a.plans[idx(id)];
        delete p.off;
        if (k === "later") p.off = true;
        // entra no fim da ordem
        if (k === "up") a.plans = [...a.plans.filter((x) => x !== p), p];
        if (k === "art" || k === "done")
          p.art = Object.assign({}, p.art, { s: k === "art" ? "farm" : "ok" });
      },
      `${CH[id].n} em ${GROUPS.find((g) => g[0] === k)[1]}.`,
    );
  }
  const ACTIONS = {
    day: (v) => ((day = +v), draw()),
    config: openConfig,
    close: () => dlg.close(),
    new: (v) => {
      walk = walkList(+v);
      suggest(+v);
      firstPart = "farm";
      location.hash = "p-" + v;
    },
    // troca de personagem sem encher o histórico: o Voltar vai direto ao Início
    walk: (v) => {
      const { from } = history.state || {};
      history.replaceState({ i: ++navN, from }, "", "#p-" + v);
      dropFresh();
      if (idx(+v) < 0) suggest(+v);
      moved();
    },
    got: (v) =>
      change((a) => (a.have[+v] = {}), `${CH[+v].n} entrou na sua lista.`),
    drop: (v) => {
      goUp();
      change((a) => {
        a.plans = a.plans.filter((p) => p.id !== +v);
        delete a.have[+v];
      }, `${CH[+v].n} saiu da sua lista.`);
    },
    pick: openPick,
    calc: (v) => calculate(+v),
    mine: (v) => {
      const [m, id] = v.split(":");
      const c = calcs[slotOf(acc().plans[idx(+id)])];
      const asked = JSON.stringify(goalsNow(acc().plans[idx(+id)]));
      if (m === "goal" && !(c.goal && c.goal.asked === asked))
        return calculate(+id, true);
      mode = m;
      draw();
    },
    role: (v) => {
      const [id, r] = v.split(":");
      change((a) => {
        const p = a.plans[idx(+id)];
        if (r === L.roleOf(ROLES, simKey(p.id))) delete p.role;
        else p.role = r;
      });
    },
    weigh: () => weigh(),
    editgoal: (v) => {
      goalEdit = +v;
      draw();
    },
    resetgoal: (v) => change((a) => delete a.plans[idx(+v)].goal),
    newteam: (v) =>
      change((a) => {
        a.teams = [[+v], ...(a.teams || [])];
      }),
    useteam: (v) => {
      const [n, id] = v.split(":").map(Number);
      change((a) => {
        const p = a.plans[idx(id)];
        const key = keyOf(a.teams[n]);
        if (p.use === key) delete p.use;
        else p.use = key;
      });
    },
    addteam: (v) =>
      change((a) => {
        const [me, rest] = v.split(":");
        const ids = rest.split(",").map(Number);
        const list = a.teams || [];
        const at = list.findIndex(
          (t) =>
            t.length < 4 &&
            t.includes(+me) &&
            t.every((id) => ids.includes(id)),
        );
        if (at >= 0)
          list[at] = [
            ...list[at],
            ...ids.filter((id) => !list[at].includes(id)),
          ];
        else list.unshift(ids);
        a.teams = list;
        // o primeiro time escolhido já vale para as metas
        const p = a.plans[idx(+me)];
        if (!teamFor(p)) p.use = keyOf(ids);
      }),
    dropteam: (v) => change((a) => a.teams.splice(+v, 1), "Time removido"),
    simteam: (v) => simTeam(+v),
    rankteams: (v) => rankTeams(v),
    slot: (v) => openSlot(v),
    putslot: (v) => {
      const [n, i, id] = v.split(":").map(Number);
      dlg.close();
      change((a) => {
        const t = a.teams[n];
        const old = keyOf(t);
        if (id) t[Math.min(i, t.length)] = id;
        else t.splice(i, 1);
        // quem usava este time nas metas continua com ele
        for (const p of a.plans) if (p.use === old) p.use = keyOf(t);
        if (!t.length) a.teams.splice(n, 1);
      });
    },
    later7: () => {
      setSaved({ ...saved(), wait: Date.now() + 7 * 864e5 });
      draw();
    },
    part: (v) => {
      part = v;
      draw();
    },
    more: (v) => openMore(+v),
    // muda a meta na própria linha
    goal: (v) => {
      const [id, k, d] = v.split(":");
      change((a) => {
        const p = a.plans[idx(+id)];
        if (d === "max") return toMax(p, k);
        if (k[0] === "t") {
          const t = p.tal[+k[1]];
          t[1] = Math.min(10, Math.max(t[0], t[1] + +d));
          return;
        }
        const n = L.moveGoal(p[k], +d);
        p[k].to = n.n;
        delete p[k].toUp;
        if (n.up) p[k].toUp = true;
      });
    },
    allmax: (v) => {
      dlg.close();
      change((a) => {
        const p = a.plans[idx(+v)];
        ["lv", "t0", "t1", "t2", p.wp && "wp"]
          .filter(Boolean)
          .forEach((k) => toMax(p, k));
      }, "Metas no máximo.");
    },
    // sobe um nível e pergunta se desconta do estoque; ao voltar, devolve o que
    // foi descontado
    level: (v) => {
      const [id, k, d] = v.split(":");
      const i = idx(+id);
      const p = clone(acc().plans[i]);
      const stock = clone(acc().stock);
      const was = k[0] === "t" ? [p.tal[+k[1]][0]] : [p[k].from, !!p[k].up];
      const set = (n, up) => {
        if (k[0] === "t") return (p.tal[+k[1]][0] = n);
        p[k].from = n;
        delete p[k].up;
        if (up) p[k].up = true;
      };
      let text = "";
      const rise = d === "max" || +d > 0;
      if (rise) {
        for (let s; (s = L.nextStep(p, k)); ) {
          if (k[0] === "t") set(s.tal[+k[1]][1]);
          else set(s[k].to, s[k].toUp);
          if (d !== "max") break;
        }
        // desde que nível ainda não foi respondido se gastou do estoque
        p.owe = Object.assign({ [k]: was }, p.owe);
      } else {
        const owe = p.owe && p.owe[k];
        const paid = (p.paid && p.paid[k]) || [];
        const last = !owe && paid.pop();
        const mine = last && last[0] === readAt(p, k);
        if (mine) {
          for (const m in last[1])
            stock[m] = Math.max(0, (stock[m] || 0) + last[1][m]);
          text = " Materiais devolvidos ao estoque.";
        } else if (!owe) paid.length = 0;
        if (k[0] === "t") set(Math.max(1, was[0] - 1));
        else {
          const n = L.prevLevel(p[k]);
          if (!n) return;
          set(n.n, n.up);
        }
        if (owe) {
          const now = k[0] === "t" ? p.tal[+k[1]][0] : p[k].from;
          const up = k[0] !== "t" && !!p[k].up;
          if (now < owe[0] || (now === owe[0] && up === !!owe[1]))
            delete p.owe[k];
        }
      }
      change(
        (a) => {
          a.stock = stock;
          a.plans[i] = p;
          note(a, p);
          if (rise && ["lv", "t0", "t1", "t2", "wp"].every((x) => !left(p, x)))
            toArt(p);
        },
        `${goalName(k)} ${readAt(p, k)}.${text}`,
      );
    },
    pay: (v) => {
      const [id, k, yes] = v.split(":");
      change(
        (a) => {
          const p = a.plans[idx(+id)];
          if (+yes) L.settle(DB, a.stock, p, k, (q) => readAt(q, k));
          else {
            delete p.owe[k];
            if (p.paid) delete p.paid[k];
          }
        },
        +yes ? "Materiais descontados do estoque." : "",
      );
    },
    asc: (v) => {
      const [id, up] = v.split(":").map(Number);
      change((a) => {
        const p = a.plans[idx(id)];
        const { from, to, toUp } = p.lv;
        p.lv = levels({ n: from, up: !!up }, { n: to, up: toUp });
        note(a, p);
      });
    },
    piece: (v) => {
      const [id, slot] = v.split(":");
      const p = acc().plans[idx(+id)];
      const old = piecesOf(p)[slot];
      const el = elOf(p.id).toLowerCase() + "_dmg_";
      draft = {
        id: +id,
        slot,
        x: old
          ? clone(old)
          : {
              set: L.farmSet(p),
              lv: 20,
              main: slot === "goblet" ? el : L.SLOTS[slot][0],
              subs: [],
            },
      };
      if (!old && draft.x.set) setRarity(draft.x, setById(draft.x.set).r);
      openPiece();
    },
    pieceset: () => {
      readPiece();
      openChoice("piece", draft.id);
    },
    backpiece: () => openPiece(),
    droppiece: () => {
      dlg.close();
      change((a) => {
        const p = a.plans[idx(draft.id)];
        delete p.art.p[draft.slot];
        if (!p.art.pin) useDetected(p);
      }, `${SLOT[draft.slot][0]} saiu.`);
    },
    weapons: (v) => openChoice("weapon", +v),
    addarm: () => openChoice("arm", 0),
    sub: (v) => {
      sub = v;
      draw();
    },
    fix: openFix,
    setfix: setFix,
    fixkind: (v) => {
      fixing.mat = v === "m";
      filterFix();
    },
    takeall: (v) => {
      const [key, on] = v.split(":");
      scan.list.filter(SCAN_PARTS[key][1]).forEach((x) => (x.take = !!+on));
      setScan(scan);
    },
    dropall: (v) => {
      scan.drop = new Set(
        +v
          ? [...document.querySelectorAll("#scanbox [data-drop]")].map(
              (b) => +b.dataset.drop,
            )
          : [],
      );
      setScan(scan);
    },
    dropscan: () => setScan({}),
    stopscan: () => {
      stopReaders();
      setScan({});
    },
    shots: () => $("shots").click(),
    takescan: takeScan,
    arm: (v) => openArm(+v),
    droparm: (v) => {
      dlg.close();
      change((a) => {
        a.arms = a.arms.filter((m) => m.i !== +v);
      }, "Arma removida.");
    },
    sets: (v) => openChoice("set", +v),
    sets2: (v) => openChoice("set2", +v),
    detect: (v) =>
      change((a) => {
        const p = a.plans[idx(+v)];
        delete p.art.pin;
        useDetected(p);
      }),
    mix: (v) => {
      const [id, on] = v.split(":").map(Number);
      change((a) => {
        const art = a.plans[idx(id)].art;
        if (on) art.mix = true;
        else delete art.mix;
        art.pin = true;
      });
      if (on && !acc().plans[idx(id)].art.set2) openChoice("set2", id);
    },
    look: (v) => {
      choice.at = +v;
      choice.lv = choice.kind === "arm" ? "90" : "1";
      choice.ref = 1;
      look();
    },
    use: (v) => {
      const { kind, id } = choice;
      const x = +v;
      if (kind === "piece") {
        if (x) {
          // set de 4 estrelas manda na raridade; saindo dele, volta a 5
          const was = draft.x.set && setById(draft.x.set).r ? 5 : draft.x.r;
          draft.x.set = x;
          setRarity(draft.x, setById(x).r || was);
        }
        return openPiece();
      }
      dlg.close();
      const { n, up } = readLv(choice.lv);
      if (kind === "arm")
        return change((a) => {
          const i = Math.max(0, ...a.arms.map((m) => m.i)) + 1;
          const m = { i, id: x, ref: choice.ref, n };
          if (up) m.up = true;
          a.arms.push(m);
        }, "Arma adicionada.");
      const other = kind === "weapon" && x < 0 && holders(-x, id)[0];
      if (other) {
        const old = acc().plans[idx(id)].wp;
        return change(
          (a) => L.swapArm(a, id, -x),
          `${CH[id].n} ficou com ${weaponBy(armOf(-x).id).n}, e ${CH[other.id].n}, ${old && old.i ? `com ${weaponBy(old.id).n}` : "sem arma"}.`,
        );
      }
      change((a) => {
        const p = a.plans[idx(id)];
        if (kind === "set" || kind === "set2") {
          p.art = Object.assign({ s: "no" }, p.art);
          if (!x) {
            delete p.art[kind];
            // sem o primeiro, o segundo sobe
            if (kind === "set" && p.art.mix && p.art.set2)
              p.art.set = p.art.set2;
            if (!p.art.set || p.art.set === p.art.set2) delete p.art.set2;
            return;
          }
          p.art[kind] = x;
          p.art.pin = true;
          if (p.art.set === p.art.set2) delete p.art.set2;
          if (p.art.s === "no") p.art.s = "farm";
          return;
        }
        if (p.paid) delete p.paid.wp;
        if (p.owe) delete p.owe.wp;
        const m = x < 0 && armOf(-x);
        if (m) {
          // quem já usa é que sobe a arma: aqui não conta de novo
          const goal = holders(m.i, id).length
            ? { n: m.n, up: m.up }
            : { n: 90 };
          p.wp = { id: m.id, i: m.i, ref: m.ref, ...levels(m, goal) };
        } else if (x)
          p.wp = { id: x, ref: choice.ref, ...levels({ n, up }, { n: 90 }) };
        else delete p.wp;
      });
    },
    // toca na constelação para marcar até ela; na última marcada, tira
    cons: (v) => {
      const [id, n] = v.split(":").map(Number);
      change((a) => {
        const h = (a.have[id] = a.have[id] || {});
        h.cons = h.cons === n ? n - 1 : n;
      });
    },
    refine: (v) => {
      const [id, n] = v.split(":").map(Number);
      change((a) => (a.plans[idx(id)].wp.ref = n));
    },
    focus: (v) => {
      if (dlg.open) dlg.close();
      const { open } = each[idx(+v)];
      change((a) => {
        const p = a.plans[idx(+v)];
        delete p.off;
        delete a.artFocus;
        // sem meta para cumprir, o que falta são os artefatos
        if (!open) {
          toArt(p);
          a.artFocus = p.id;
          return;
        }
        a.plans = [p, ...a.plans.filter((x) => x !== p)];
      });
    },
    span: (v) => change((a) => (a.opt.span = +v)),
    unfocus: () => change((a) => delete a.artFocus),
    group: (v) => {
      group = v;
      $("roster").innerHTML = roster();
    },
    start: (v) => setCategory(+v, "up"),
    later: (v) => {
      if (dlg.open) dlg.close();
      setCategory(+v, "later");
    },
    move: (v) => {
      const [id, d] = v.split(":").map(Number);
      const ids = queue();
      const i = ids.indexOf(id);
      [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
      change((a) => setQueue(a, ids));
      // o teclado continua na mesma seta
      const b = document.querySelector(`[data-do="move"][data-v="${v}"]`);
      if (b) b.focus();
    },
    sortup: openOrder,
    art: (v) => {
      const [id, s] = v.split(":");
      const i = idx(+id);
      const done = s === "ok" && !each[i].open;
      change(
        (a) => {
          a.plans[i].art = Object.assign({}, a.plans[i].art, { s });
          if (done) delete a.plans[i].off;
        },
        done ? `${CH[id].n} está completo.` : "",
      );
    },
    tab: (v) => {
      tab = v;
      find = "";
      draw();
    },
    done: (v) => {
      const p = acc().plans[+v];
      const next = focusId() === p.id && queue()[1];
      change(
        (a) => {
          // gasta na ordem de prioridade: usa só o que sobra dos que vêm antes
          L.takePlan(DB, a.stock, p);
          if (p.lv)
            p.lv = Object.assign(
              { from: p.lv.to, to: p.lv.to },
              p.lv.toUp && { up: true, toUp: true },
            );
          if (p.tal) p.tal = p.tal.map((t) => t && [t[1], t[1]]);
          if (p.wp) {
            p.wp.from = p.wp.to;
            if (p.wp.toUp) p.wp.up = true;
            else delete p.wp.up;
          }
          toArt(p);
          note(a, p);
        },
        `${CH[p.id].n} chegou à meta. Materiais descontados do estoque.${next ? ` Foco agora: ${CH[next].n}.` : ""}`,
      );
    },
    remove: (v) => {
      const n = CH[+v].n;
      goUp();
      change((a) => {
        a.plans.splice(idx(+v), 1);
      }, `${n} ficou sem metas.`);
    },
    import: () => $("file").click(),
    changes: () => openChanges(),
    replace: () => applyImport(true),
    mergein: () => applyImport(false),
    backup,
    uid: searchUid,
    takeshow: takeShowcase,
    undo: () => {
      $("toast").hidden = true;
      if (dlg.open) dlg.close();
      if (undo) undo();
    },
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]");
    if (!b) return;
    if (b.closest(".menu")) dlg.close();
    ACTIONS[b.dataset.do](b.dataset.v);
  });
  dlg.addEventListener("mousedown", (e) => {
    if (e.target === dlg && dlg.classList.contains("wide")) dlg.close();
  });
  // na busca, colar já basta: não precisa de botão
  document.addEventListener("input", (e) => {
    if (e.target.id === "cuid") $("uiderr").hidden = true;
    if (e.target.matches("#paste.auto") && e.target.value.trim())
      importText(e.target.value);
  });
  document.addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.target.id === "piece") {
      try {
        readPiece(true);
      } catch (msg) {
        $("err").textContent = msg;
        $("err").hidden = false;
        return;
      }
      dlg.close();
      return change((a) => {
        const p = a.plans[idx(draft.id)];
        p.art = Object.assign({ s: "farm" }, p.art);
        if (p.art.s === "no") p.art.s = "farm";
        p.art.p = Object.assign({}, p.art.p, { [draft.slot]: draft.x });
        // set escolhido à mão é meta: as peças não trocam
        if (!p.art.pin) useDetected(p);
      });
    }
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "find") {
      find = t.value;
      $("rows").innerHTML = stockRows();
      document
        .querySelectorAll(".tabs button")
        .forEach((b) =>
          b.setAttribute("aria-pressed", b.dataset.v === tab && !find.trim()),
        );
    } else if (t.id === "seekslot") {
      const q = plain(t.value.trim());
      dlg
        .querySelectorAll("[data-n]")
        .forEach((b) => (b.hidden = !b.dataset.n.includes(q)));
    } else if (t.id === "findfix") {
      filterFix();
    } else if (t.id === "findw") {
      filterChoice();
    } else if (t.id === "seek") {
      seek = t.value;
      $("roster").innerHTML = roster();
    }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.form && t.form.id === "piece") {
      if (t.name !== "r") return fitSubs();
      readPiece();
      setRarity(draft.x, +t.value);
      return openPiece();
    }
    if (t.dataset.log) {
      const [a, b] = [...dlg.querySelectorAll("[data-log]")].map(
        (x) => +x.value,
      );
      return openChanges(a, Math.max(b, a + 1));
    }
    if (t.dataset.goal || t.dataset.addgoal) {
      const [id, k] = (
        t.dataset.goal || t.dataset.addgoal + ":" + t.value
      ).split(":");
      const first = { enerRech_: 100, critRate_: 60, critDMG_: 120 };
      const n = t.dataset.goal ? Math.round(+t.value) : first[k] || 1000;
      return change((a) => {
        const p = a.plans[idx(+id)];
        const now = { ...p.goal };
        if (n > 0) now[k] = n;
        else delete now[k];
        if (Object.keys(now).length) p.goal = now;
        else delete p.goal;
      });
    }
    if (t.dataset.cat) return setCategory(+t.dataset.cat, t.value);
    if (t.dataset.set) return setLevel(t.dataset.set, t.value);
    if (t.id === "shots") return readShots(t.files);
    if (t.dataset.scan) {
      const [i, k] = t.dataset.scan.split(":");
      const x = scan.list[i];
      x[k] = Math.max(0, Math.floor(+t.value || 0));
      t.classList.remove("doubt");
      x.take = true;
      t.closest(".scanrow").querySelector("[data-take]").checked = true;
      return;
    }
    if (t.dataset.drop)
      return void scan.drop[t.checked ? "add" : "delete"](+t.dataset.drop);
    if (t.dataset.take) return (scan.list[t.dataset.take].take = t.checked);
    if (t.dataset.arm) {
      const k = t.dataset.arm;
      choice[k] = k === "ref" ? +t.value : t.value;
      if (k === "ref") {
        look();
        dlg.querySelector('[data-arm="ref"]').focus();
      }
      return;
    }
    if (t.dataset.mine) {
      const [i, k] = t.dataset.mine.split(":");
      change((a) => {
        const m = a.arms.find((y) => y.i === +i);
        if (k === "ref") return (m.ref = +t.value);
        const { n, up } = readLv(t.value);
        m.n = n;
        delete m.up;
        if (up) m.up = true;
      });
      return openArm(+i);
    }
    if (t.dataset.el)
      return change((a) => {
        const p = a.plans[idx(+t.dataset.el)];
        p.el = t.value;
        note(a, p);
      });
    if (t.dataset.twin) return change((a) => (a.opt.twin = t.value));
    if (t.dataset.mat) {
      const n = Math.max(0, Math.floor(+t.value || 0));
      t.value = n;
      acc().stock[t.dataset.mat] = n;
      save();
      compute();
    } else if (t.dataset.task) {
      const key = L.gameDate(acc().opt.server);
      const done = doneToday().filter((k) => k !== t.dataset.task);
      if (t.checked) done.push(t.dataset.task);
      const was = (acc().day && acc().day.key === key && acc().day.resin) || 0;
      const resin = was + (t.checked ? 1 : -1) * +t.dataset.resin;
      acc().day = { key, done, resin: Math.max(0, resin) };
      if (t.dataset.boss) {
        const w = L.weekOf(key);
        if (!acc().week || acc().week.key !== w)
          acc().week = { key: w, done: {} };
        if (t.checked) acc().week.done[t.dataset.boss] = key;
        else delete acc().week.done[t.dataset.boss];
      }
      save();
    } else if (t.id === "sort") {
      sort = t.value;
      $("roster").innerHTML = roster();
    } else if (t.id === "element") {
      element = t.value;
      $("roster").innerHTML = roster();
    } else if (t.id === "fst") {
      filterChoice();
    } else if (t.id === "onlyfocus") {
      onlyFocus = t.checked;
      $("rows").innerHTML = stockRows();
    } else if (t.id === "showall") {
      showAll = t.checked;
      draw();
    } else if (t.id === "file") {
      if (t.files[0]) t.files[0].text().then(importText);
      t.value = "";
    } else if (t.id === "cuid") setUid(t.value.trim());
    else if (t.id === "cname")
      change((a) => (a.name = t.value.trim() || "Minha conta"));
    else if (t.id === "cserver") {
      day = null;
      change((a) => (a.opt.server = t.value));
    } else if (t.id === "cwl") change((a) => (a.opt.wl = +t.value));
    else if (t.id === "crelay") {
      const at = t.value.trim();
      let url = "";
      try {
        const u = new URL(at);
        if (u.protocol === "https:") url = u.origin;
      } catch {
        // vazio ou não é endereço: fica sem busca automática
      }
      if (at && !url) toast("O endereço precisa começar com https://");
      t.value = url;
      change((a) => (a.opt.relay = url));
    }
  });

  // ---------- Voltar ----------
  // Igual ao CMcomps: o botão sobe um nível (ficha → Início). Voltar, por ele ou
  // pelo navegador, recupera a rolagem; abrir uma tela por link começa no topo.
  function goUp() {
    const up = "#inicio";
    const from = history.state && history.state.from;
    if (from === up || from === "") history.back();
    else location.hash = up;
  }
  $("back").addEventListener("click", goUp);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const scrollMem = new Map();
  // cada entrada do histórico tem um número: sem número = link aberto agora
  let navN = Date.now();
  if (!(history.state && history.state.i))
    history.replaceState({ i: navN }, "", location.href);
  let entry = history.state.i;
  let prevHash = location.hash;
  addEventListener("scroll", () => scrollMem.set(entry, scrollY), {
    passive: true,
  });
  // app instalável; dentro de outra página (prévia) não registra
  if ("serviceWorker" in navigator && self === top)
    navigator.serviceWorker.register("sw.js").catch(() => {});
  function moved() {
    if (dlg.open) dlg.close();
    const known = !!(history.state && history.state.i);
    if (!known)
      history.replaceState({ i: ++navN, from: prevHash }, "", location.href);
    entry = history.state.i;
    prevHash = location.hash;
    const y = known ? scrollMem.get(entry) || 0 : 0;
    if (!known) part = firstPart;
    firstPart = "sum";
    dropFresh();
    if (!location.hash.startsWith("#p-")) walk = null;
    draw();
    scrollTo(0, y);
  }
  addEventListener("hashchange", moved);
  // virada do dia no servidor com a página aberta (6h de Brasília na América)
  let onDay = L.gameDate(acc().opt.server);
  /** O retrato do começo do dia, para o Progresso. */
  function mark() {
    if (L.markDay(acc(), L.gameDate(acc().opt.server))) save();
  }
  function newDay() {
    const now = L.gameDate(acc().opt.server);
    if (now === onDay) return;
    // no meio de uma digitação ou de uma janela, espera a próxima checagem
    const at = document.activeElement;
    if (
      dlg.open ||
      (at && at.matches("input:not([type=checkbox]), select, textarea"))
    )
      return;
    if (day === new Date(onDay + "T00:00Z").getUTCDay()) day = null;
    onDay = now;
    mark();
    draw();
  }
  setInterval(newDay, 20000);
  mark();
  addEventListener("focus", newDay);
  document.addEventListener("visibilitychange", newDay);
  draw();
})();
