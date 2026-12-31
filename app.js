/* Telas e interação. Os cálculos ficam em logic.js e os dados do jogo em data.js. */
(() => {
  const DB = window.GENSHIN;
  const IC = window.ICONS;
  const L = window.Farm;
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
  const TYPES = [
    ["base", "Mora e EXP"],
    ["book", "Livros de talento"],
    ["week", "Chefes semanais"],
    ["boss", "Chefes normais"],
    ["gem", "Pedras"],
    ["common", "Drops comuns"],
    ["elite", "Drops de elite"],
    ["wmat", "Materiais de arma"],
    ["local", "Especialidades locais"],
  ];
  const typeOf = (id) => {
    const m = DB.mats[id];
    if (m.f !== undefined) return DB.fams[m.f].t;
    if (m.t === "crown") return "week";
    return ["mora", "cexp", "wexp"].includes(m.t) ? "base" : m.t;
  };

  // ---------- Dados salvos ----------
  // Já guarda uma lista de contas; por enquanto a tela usa só a atual (cur).
  const blank = () => ({
    v: 1,
    cur: 0,
    accounts: [
      {
        name: "Minha conta",
        plans: [],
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
  function tidy(d) {
    for (const a of d.accounts) {
      a.plans = a.plans.filter((p) => CH[p.id]);
      for (const id in a.stock)
        if (!DB.mats[id] || !(a.stock[id] >= 0)) delete a.stock[id];
        else a.stock[id] = Math.floor(a.stock[id]);
      a.opt = Object.assign({ wl: 8, server: "america" }, a.opt);
    }
    d.cur = d.accounts[d.cur] ? d.cur : 0;
    return d;
  }
  let S = blank();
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
    const x = ((i % IC.cols) / (IC.cols - 1)) * 100;
    const y = s.rows > 1 ? (Math.floor(i / IC.cols) / (s.rows - 1)) * 100 : 0;
    return `<i style="background-image:url(img/${set}.webp);background-size:${IC.cols * 100}% ${s.rows * 100}%;background-position:${x}% ${y}%"></i>`;
  }
  const icon = (id, label) => {
    const m = DB.mats[id];
    return `<div class="ic r${m.r}" title="${esc(m.n)}" role="img" aria-label="${esc(m.n + (label === undefined ? "" : ": " + label))}">${sprite("mats", id, m.n)}${label === undefined ? "" : `<b>${esc(label)}</b>`}</div>`;
  };
  const face = (id) =>
    `<div class="av r${CH[id].r}" title="${esc(CH[id].n)}" role="img" aria-label="${esc(CH[id].n)}">${sprite("chars", id, CH[id].n)}</div>`;
  const faces = (ids) =>
    `<div class="avs">${ids.slice(0, 7).map(face).join("")}${ids.length > 7 ? `<span class="more">+${ids.length - 7}</span>` : ""}</div>`;
  const short = (n) =>
    n >= 1e6
      ? (n / 1e6).toFixed(1).replace(".", ",") + "M"
      : n >= 1e4
        ? Math.round(n / 1e3) + "k"
        : num(n);

  // ---------- Hoje ----------
  let day = null;
  let sum = null;
  let each = null;
  /** Personagens (na ordem de prioridade) a quem ainda falta algum desses itens. */
  const who = (ids) =>
    acc()
      .plans.filter((p, i) => each[i] && ids.some((id) => each[i].miss[id]))
      .map((p) => p.id);
  const rank = (ids) => {
    const i = acc().plans.findIndex(
      (p, n) => each[n] && ids.some((id) => each[n].miss[id]),
    );
    return i < 0 ? 999 : i;
  };
  const cost = (j) =>
    `<div class="cost">${num(j.resin)}<small>${plural(j.runs, "vez", "vezes")}</small></div>`;
  const lackIcons = (ids) =>
    `<div class="ics">${ids
      .filter((id) => sum.miss[id])
      .map((id) => icon(id, short(sum.miss[id])))
      .join("")}</div>`;
  const card = (title, sub, j, ids) =>
    `<article class="card"><div class="head"><div><h3>${esc(title)}</h3><p class="dim">${esc(sub)}</p></div>${cost(j)}</div>${lackIcons(ids)}${faces(who(ids))}</article>`;

  function viewToday() {
    const today = L.gameDay(acc().opt.server);
    if (day === null) day = today;
    const doms = sum.jobs
      .filter(
        (j) =>
          (j.t === "book" || j.t === "wmat") &&
          DB.fams[j.fam].days.includes(day),
      )
      .sort((a, b) => rank(DB.fams[a.fam].ids) - rank(DB.fams[b.fam].ids));
    const list = (t) =>
      doms
        .filter((j) => j.t === t)
        .map((j) => {
          const f = DB.fams[j.fam];
          return card(f.dom, f.place + ", " + f.reg, j, f.ids);
        })
        .join("");
    const bosses = sum.jobs
      .filter((j) => j.t === "boss" || j.t === "gem")
      .map((j) => ({ j, ids: j.t === "boss" ? [j.mat] : DB.fams[j.fam].ids }))
      .sort((a, b) => rank(a.ids) - rank(b.ids))
      .map(({ j, ids }) =>
        j.t === "boss"
          ? card(DB.mats[j.mat].boss, DB.mats[j.mat].n, j, ids)
          : card(
              "Pedras que ainda faltam",
              "Qualquer chefe do elemento",
              j,
              ids,
            ),
      )
      .join("");
    const weekly = sum.jobs
      .filter((j) => j.t === "week")
      .sort((a, b) => rank(a.mats) - rank(b.mats))
      .map((j) => card(j.boss, plural(j.runs, "semana", "semanas"), j, j.mats))
      .join("");
    const ley = sum.jobs
      .filter((j) => j.t === "mora" || j.t === "cexp")
      .map((j) =>
        j.t === "mora"
          ? `<article class="card"><div class="head"><div><h3>Linha Ley de Mora</h3><p class="dim">Faltam ${num(sum.miss[L.MORA])}</p></div>${cost(j)}</div></article>`
          : `<article class="card"><div class="head"><div><h3>Linha Ley de EXP</h3><p class="dim">Faltam ${num(Math.ceil(sum.exp.missC / 20000))} livros roxos</p></div>${cost(j)}</div></article>`,
      )
      .join("");
    const sec = (h, html, none) =>
      html || none
        ? `<section><div class="row"><h2>${h}</h2></div>${html ? `<div class="cards">${html}</div>` : `<p class="dim">${none}</p>`}</section>`
        : "";
    return (
      `<div class="days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" data-do="day" data-v="${d}" aria-pressed="${d === day}">${DAYS[d].slice(0, 3)}${d === today ? "<small>hoje</small>" : ""}</button>`).join("")}</div>` +
      sec(
        "Livros de talento",
        list("book"),
        "Nada que você precise neste dia.",
      ) +
      sec(
        "Materiais de arma",
        list("wmat"),
        "Nada que você precise neste dia.",
      ) +
      sec("Chefes semanais", weekly) +
      sec("Chefes normais", bosses) +
      sec("Linhas Ley", ley)
    );
  }

  // ---------- Personagens ----------
  const arrow = (a, up, b, bup) =>
    `<b>${a}${up ? "✦" : ""} → ${b}${bup ? "✦" : ""}</b>`;
  function viewChars() {
    const rows = acc().plans.map((p, i) => {
      const c = CH[p.id];
      const r = each[i];
      const w = p.wp && L.weaponOf(DB, p.wp);
      const goals = [];
      if (p.lv)
        goals.push(
          `<div><span>Nível</span> ${arrow(p.lv.from, p.lv.up, p.lv.to, p.lv.toUp)}</div>`,
        );
      (p.tal || []).forEach(
        (t, k) =>
          t &&
          goals.push(
            `<div><span>${TAL[k]}</span> ${arrow(t[0], 0, t[1], 0)}</div>`,
          ),
      );
      if (w)
        goals.push(
          `<div><span>${esc(w.n || "Arma a definir")}</span> ${arrow(p.wp.from, p.wp.up, p.wp.to, p.wp.toUp)}</div>`,
        );
      const ready = L.isReady(r) && goals.length;
      const ids = r ? Object.keys(r.miss) : [];
      const extra = r
        ? (r.cexp ? icon(104003, short(Math.ceil(r.cexp / 20000))) : "") +
          (r.wexp ? icon(104013, short(Math.ceil(r.wexp / 10000))) : "")
        : "";
      const n = ids.length + (r && r.cexp ? 1 : 0) + (r && r.wexp ? 1 : 0);
      return `<article class="plan${p.off ? " off" : ""}">${face(p.id)}
        <div><h3>${esc(c.n)}</h3><div class="goals">${goals.join("") || "<span>Sem meta</span>"}</div></div>
        <div class="acts">${ready ? `<button type="button" class="btn main" data-do="done" data-v="${i}">Upei</button>` : ""}
          <button type="button" class="btn sq" data-do="up" data-v="${i}" aria-label="Subir ${esc(c.n)} na prioridade" ${i ? "" : "disabled"}>↑</button>
          <button type="button" class="btn sq" data-do="down" data-v="${i}" aria-label="Descer ${esc(c.n)} na prioridade" ${i < acc().plans.length - 1 ? "" : "disabled"}>↓</button>
          <button type="button" class="btn" data-do="edit" data-v="${i}">Editar</button></div>
        <div class="miss">${p.off ? '<span class="dim">Pausado</span>' : ready ? '<b class="ok">Você já tem tudo</b>' : n ? `<details><summary>${plural(n, "material faltando", "materiais faltando")}</summary><div class="ics">${extra}${ids.map((id) => icon(id, short(r.miss[id]))).join("")}</div></details>` : ""}</div>
      </article>`;
    });
    return `<section><div class="row"><h2>Personagens</h2><button type="button" class="btn main push" data-do="add">Adicionar</button></div>${rows.join("")}</section>`;
  }

  // ---------- O que falta ----------
  let showAll = false;
  function viewMissing() {
    const by = {};
    sum.jobs.forEach((j) => {
      const t = j.t === "mora" || j.t === "cexp" ? j.t : j.t;
      by[t] = (by[t] || 0) + j.resin;
    });
    const names = Object.assign(Object.fromEntries(TYPES), {
      mora: "Mora",
      cexp: "EXP de personagem",
    });
    const bars = Object.entries(by).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...bars.map((b) => b[1]));
    const groups = TYPES.map(([t, name]) => {
      let rows = "";
      if (t === "base") {
        const e = sum.exp;
        rows =
          needRow(
            L.MORA,
            sum.need[L.MORA] || 0,
            acc().stock[L.MORA] || 0,
            sum.miss[L.MORA] || 0,
          ) +
          needRow(
            104003,
            Math.ceil(e.cexp / 20000),
            Math.floor(e.haveC / 20000),
            Math.ceil(e.missC / 20000),
          ) +
          needRow(
            104013,
            Math.ceil(e.wexp / 10000),
            Math.floor(e.haveW / 10000),
            Math.ceil(e.missW / 10000),
          );
      } else
        rows = Object.keys(DB.mats)
          .filter((id) => typeOf(id) === t && sum.need[id])
          .sort((a, b) => (DB.mats[a].f ?? 0) - (DB.mats[b].f ?? 0) || a - b)
          .map((id) =>
            needRow(id, sum.need[id], acc().stock[id] || 0, sum.miss[id] || 0),
          )
          .join("");
      return (
        rows &&
        `<section><div class="row"><h2>${name}</h2></div><div class="grid">${rows}</div></section>`
      );
    }).join("");
    return (
      (bars.length
        ? `<section><div class="row"><h2>Para onde vai a resina</h2></div><div class="bars">${bars.map(([t, n]) => `<div><span>${names[t]}</span><i style="width:${(n / max) * 100}%"></i><b>${num(n)}</b></div>`).join("")}</div></section>`
        : "") +
      `<section><label class="row"><input type="checkbox" id="showall" ${showAll ? "checked" : ""} /> Mostrar também o que já tenho</label></section>` +
      groups
    );
  }
  function needRow(id, need, have, miss) {
    if (!need || (!miss && !showAll)) return "";
    return `<div class="line">${icon(id)}<div>${esc(DB.mats[id].n)}<br /><span class="dim">${short(have)} de ${short(need)}</span></div><b class="${miss ? "hot" : "ok"}">${miss ? short(miss) : "ok"}</b></div>`;
  }

  // ---------- Estoque ----------
  let find = "";
  const plain = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  function stockRows() {
    const q = plain(find.trim());
    return (
      TYPES.map(([t, name]) => {
        const rows = Object.keys(DB.mats)
          .filter(
            (id) =>
              typeOf(id) === t &&
              (!q ||
                plain(DB.mats[id].n).includes(q) ||
                DB.mats[id].k.includes(q.replace(/[^a-z0-9]/g, ""))),
          )
          .sort((a, b) => (DB.mats[a].f ?? 0) - (DB.mats[b].f ?? 0) || a - b)
          .map(
            (id) =>
              `<div class="line">${icon(id)}<div><label for="s${id}">${esc(DB.mats[id].n)}</label></div><input id="s${id}" data-mat="${id}" type="number" min="0" inputmode="numeric" value="${acc().stock[id] || 0}" /></div>`,
          )
          .join("");
        return (
          rows &&
          `<section><div class="row"><h2>${name}</h2></div><div class="grid">${rows}</div></section>`
        );
      }).join("") || '<p class="dim">Nenhum material com esse nome.</p>'
    );
  }
  const viewStock = () =>
    `<section><div class="row"><h2>Estoque</h2><button type="button" class="btn main push" data-do="import">Importar arquivo</button></div>
    <input id="find" type="search" placeholder="Buscar em português ou inglês" aria-label="Buscar material" value="${esc(find)}" /></section><div id="rows">${stockRows()}</div>`;

  // ---------- Janelas ----------
  const dlg = $("dlg");
  const open = (html) => {
    dlg.innerHTML = html;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  };
  function openAdd() {
    const used = new Set(acc().plans.map((p) => p.id));
    open(`<div class="stack"><div class="row"><h2>Adicionar personagem</h2><button type="button" class="btn push" data-do="close">Fechar</button></div>
      <input id="findch" type="search" placeholder="Buscar" aria-label="Buscar personagem" />
      <div class="pick">${DB.chars
        .filter((c) => !used.has(c.id))
        .map(
          (c) =>
            `<button type="button" data-do="new" data-v="${c.id}" data-n="${esc(plain(c.n + " " + c.en))}">${face(c.id)}${esc(c.n)}</button>`,
        )
        .join("")}</div></div>`);
  }
  let editing = null; // { i, p } — i = -1 para um novo
  function openEdit(i, p) {
    editing = { i, p };
    const c = CH[p.id];
    const lv = p.lv || {};
    const wp = p.wp || {};
    const opts = (from, to, v) =>
      `<option value="">–</option>` +
      Array.from({ length: to - from + 1 }, (_, k) => from + k)
        .map((n) => `<option ${n === v ? "selected" : ""}>${n}</option>`)
        .join("");
    const level = (pre, o) => `
      <label>Atual<input name="${pre}from" type="number" min="1" max="90" value="${o.from || ""}" /></label>
      <label>Meta<input name="${pre}to" type="number" min="1" max="90" value="${o.to || ""}" /></label>
      <label class="chk"><input name="${pre}up" type="checkbox" ${o.up ? "checked" : ""} /> Já elevei neste nível</label>
      <label class="chk"><input name="${pre}toUp" type="checkbox" ${o.toUp ? "checked" : ""} /> Elevar ao chegar</label>`;
    open(`<form id="edit" novalidate>
      <div class="row">${face(c.id)}<h2>${esc(c.n)}</h2></div>
      <fieldset><legend>Nível</legend>${level("l", lv)}</fieldset>
      ${TAL.map((n, k) => {
        const t = (p.tal && p.tal[k]) || [];
        return `<fieldset><legend>${n}</legend><label>Atual<select name="t${k}a">${opts(1, 10, t[0])}</select></label><label>Meta<select name="t${k}b">${opts(1, 10, t[1])}</select></label></fieldset>`;
      }).join("")}
      <fieldset><legend>Arma</legend><label class="full">Qual<select name="wid"><option value="">Sem meta de arma</option>${wp.gen ? '<option value="gen" selected>A definir</option>' : ""}${[
        5, 4, 3,
      ]
        .map(
          (r) =>
            `<optgroup label="${r} estrelas">${DB.weapons
              .filter((w) => w.w === c.w && w.r === r)
              .map(
                (w) =>
                  `<option value="${w.id}" ${w.id === wp.id ? "selected" : ""}>${esc(w.n)}</option>`,
              )
              .join("")}</optgroup>`,
        )
        .join("")}</select></label>${level("w", wp)}</fieldset>
      <p class="hot" id="err" role="alert" hidden></p>
      <div class="row"><button class="btn main">Salvar</button><button type="button" class="btn" data-do="close">Cancelar</button>
      ${i >= 0 ? `<button type="button" class="btn push" data-do="pause">${p.off ? "Retomar" : "Pausar"}</button><button type="button" class="btn" data-do="remove">Remover</button>` : ""}</div>
    </form>`);
  }
  function readEdit(form) {
    const f = new FormData(form);
    const range = (pre, what) => {
      const a = f.get(pre + "from");
      const b = f.get(pre + "to");
      if (!a && !b) return null;
      const o = { from: +a, to: +b };
      if (
        ![o.from, o.to].every((n) => Number.isInteger(n) && n >= 1 && n <= 90)
      )
        throw what + ": preencha atual e meta entre 1 e 90.";
      if (o.to < o.from) throw what + ": a meta está abaixo do nível atual.";
      if (f.get(pre + "up") && L.CAPS.includes(o.from)) o.up = true;
      if (f.get(pre + "toUp") && L.CAPS.includes(o.to)) o.toUp = true;
      if (o.up && o.to === o.from && L.CAPS.includes(o.to)) o.toUp = true;
      return o;
    };
    const p = { id: editing.p.id };
    if (editing.p.off) p.off = true;
    const lv = range("l", "Nível");
    if (lv) p.lv = lv;
    const tal = TAL.map((n, k) => {
      const a = +f.get(`t${k}a`);
      const b = +f.get(`t${k}b`);
      if (!a && !b) return null;
      if (!a || !b) throw n + ": escolha o atual e a meta.";
      if (b < a) throw n + ": a meta está abaixo do nível atual.";
      return [a, b];
    });
    if (tal.some(Boolean)) p.tal = tal;
    const wid = f.get("wid");
    if (wid) {
      const w = range("w", "Arma");
      if (!w) throw "Arma: preencha atual e meta.";
      if (wid === "gen") w.gen = editing.p.wp.gen;
      else w.id = +wid;
      p.wp = w;
    }
    return p;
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
        )}</select></label></fieldset>
      <div class="row"><button type="button" class="btn main" data-do="import">Importar arquivo</button><button type="button" class="btn" data-do="backup">Baixar backup</button></div></div>`);
  }

  // ---------- Importar e backup ----------
  let incoming = null;
  async function importFile(file) {
    let json;
    try {
      json = JSON.parse(await file.text());
    } catch {
      return toast("Esse arquivo não é um JSON válido.");
    }
    if (json && json.app === "genshin-farm" && valid(json)) {
      const before = clone(S);
      S = tidy({ v: 1, cur: json.cur || 0, accounts: clone(json.accounts) });
      save();
      if (dlg.open) dlg.close();
      draw();
      return toast(`Backup de ${acc().name} carregado.`, () => {
        S = before;
        save();
        draw();
      });
    }
    const good = L.readGood(DB, json);
    if (!good || (!good.count && !good.chars.length))
      return toast(
        "Não reconheci esse arquivo. Use o do GI Helper ou um backup daqui.",
      );
    incoming = good;
    open(`<div class="stack"><h2>Importar inventário</h2>
      <p>${plural(good.count, "material lido", "materiais lidos")}${good.ignored ? `, ${num(good.ignored)} sem uso no site` : ""}.${good.stock[L.MORA] === undefined ? " A Mora não veio no arquivo e fica como está." : ""}</p>
      <div class="row"><button type="button" class="btn main" data-do="replace">Substituir o estoque</button><button type="button" class="btn" data-do="mergein">Atualizar só os que vieram</button><button type="button" class="btn" data-do="close">Cancelar</button></div></div>`);
  }
  function applyImport(all) {
    const g = incoming;
    if (dlg.open) dlg.close();
    change((a) => {
      if (g.count) {
        const mora = a.stock[L.MORA];
        a.stock = Object.assign(all ? {} : a.stock, g.stock);
        if (g.stock[L.MORA] === undefined && mora) a.stock[L.MORA] = mora;
      }
      for (const c of g.chars) {
        const p = a.plans.find((x) => x.id === c.id);
        if (!p) continue;
        if (p.lv) {
          p.lv.from = c.lv;
          p.lv.to = Math.max(p.lv.to, c.lv);
          delete p.lv.up;
          if (c.up && L.CAPS.includes(c.lv)) p.lv.up = true;
        }
        (p.tal || []).forEach((t, k) => {
          if (t) p.tal[k] = [c.tal[k], Math.max(t[1], c.tal[k])];
        });
      }
    }, "Estoque atualizado.");
  }
  function backup() {
    const blob = new Blob(
      [JSON.stringify(Object.assign({ app: "genshin-farm" }, S))],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const d = new Date();
    a.download = `genshin-farm-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- Desenho ----------
  const VIEWS = {
    hoje: viewToday,
    personagens: viewChars,
    falta: viewMissing,
    estoque: viewStock,
  };
  const view = () =>
    VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : "hoje";
  function drawHero() {
    $("hero").innerHTML = acc().plans.length
      ? `<div class="figs"><div><b>${num(sum.resin)}</b><span>de resina para todas as metas</span></div><div><b>${num(Math.ceil(sum.days))}</b><span>dias, a ${L.DAY} por dia</span></div>${sum.weeks ? `<div><b>${num(sum.weeks)}</b><span>semanas de chefes semanais</span></div>` : ""}</div>`
      : "";
  }
  function compute() {
    sum = L.summary(DB, acc());
    each = L.byChar(DB, acc());
  }
  function draw() {
    compute();
    drawHero();
    const v = view();
    document
      .querySelectorAll("#nav a")
      .forEach((a) =>
        a.hash === "#" + v
          ? a.setAttribute("aria-current", "page")
          : a.removeAttribute("aria-current"),
      );
    $("main").innerHTML =
      !acc().plans.length && v !== "estoque"
        ? `<div class="empty"><h2>Comece pelos seus personagens</h2><p>Adicione um personagem e a meta dele, ou carregue um arquivo.</p><div class="row"><button type="button" class="btn main" data-do="add">Adicionar personagem</button><button type="button" class="btn" data-do="import">Importar arquivo</button></div></div>`
        : VIEWS[v]();
  }

  const move = (i, d) =>
    change((a) => a.plans.splice(i + d, 0, a.plans.splice(i, 1)[0]));
  const ACTIONS = {
    day: (v) => ((day = +v), draw()),
    config: openConfig,
    close: () => dlg.close(),
    add: openAdd,
    new: (v) =>
      openEdit(-1, {
        id: +v,
        lv: { from: 1, to: 90 },
        tal: [
          [1, 9],
          [1, 9],
          [1, 9],
        ],
      }),
    edit: (v) => openEdit(+v, clone(acc().plans[+v])),
    up: (v) => move(+v, -1),
    down: (v) => move(+v, 1),
    done: (v) => {
      const p = acc().plans[+v];
      change((a) => {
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
      }, `${CH[p.id].n} chegou à meta. Materiais descontados do estoque.`);
    },
    pause: () => {
      dlg.close();
      change((a) => {
        const p = a.plans[editing.i];
        if (p.off) delete p.off;
        else p.off = true;
      });
    },
    remove: () => {
      dlg.close();
      change(
        (a) => a.plans.splice(editing.i, 1),
        `${CH[editing.p.id].n} saiu da lista.`,
      );
    },
    import: () => $("file").click(),
    replace: () => applyImport(true),
    mergein: () => applyImport(false),
    backup,
    undo: () => {
      $("toast").hidden = true;
      if (undo) undo();
    },
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]");
    if (b) ACTIONS[b.dataset.do](b.dataset.v);
  });
  document.addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.target.id !== "edit") return;
    let p;
    try {
      p = readEdit(e.target);
    } catch (msg) {
      $("err").textContent = msg;
      $("err").hidden = false;
      return;
    }
    dlg.close();
    change((a) => (editing.i < 0 ? a.plans.push(p) : (a.plans[editing.i] = p)));
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "find") {
      find = t.value;
      $("rows").innerHTML = stockRows();
    } else if (t.id === "findch") {
      const q = plain(t.value.trim());
      dlg
        .querySelectorAll(".pick button")
        .forEach((b) => (b.hidden = !b.dataset.n.includes(q)));
    }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.mat) {
      const n = Math.max(0, Math.floor(+t.value || 0));
      t.value = n;
      acc().stock[t.dataset.mat] = n;
      save();
      compute();
      drawHero();
    } else if (t.id === "showall") {
      showAll = t.checked;
      draw();
    } else if (t.id === "file") {
      if (t.files[0]) importFile(t.files[0]);
      t.value = "";
    } else if (t.id === "cname")
      change((a) => (a.name = t.value.trim() || "Minha conta"));
    else if (t.id === "cserver") {
      day = null;
      change((a) => (a.opt.server = t.value));
    } else if (t.id === "cwl") change((a) => (a.opt.wl = +t.value));
  });
  addEventListener("hashchange", () => {
    draw();
    scrollTo(0, 0);
  });
  draw();
})();
