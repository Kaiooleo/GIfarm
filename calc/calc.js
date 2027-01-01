/*
 * A conta das Dicas com os artefatos da pessoa: monta as tarefas que o gcsim
 * (gcsim.wasm.gz) roda e junta os resultados. Os times são os mesmos de sim.js
 * (teams.json); mudam a constelação, a arma e os artefatos do personagem.
 */
(function (root, make) {
  const d = make();
  if (typeof module === "object" && module.exports) module.exports = d;
  else root.CALC = d;
})(typeof self !== "undefined" ? self : this, function () {
  // acúmulos que o jogador mantém em combate e o gcsim deixa em zero
  const PARAMS = {
    serpentspine: "stacks=5",
    lostprayertothesacredwinds: "stacks=4",
    alleyhunter: "stacks=10",
  };
  const NAME = {
    hp: "hp",
    atk: "atk",
    def: "def",
    hp_: "hp%",
    atk_: "atk%",
    def_: "def%",
    eleMas: "em",
    enerRech_: "er",
    critRate_: "cr",
    critDMG_: "cd",
    heal_: "heal",
    physical_dmg_: "phys%",
  };
  const good = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

  /** Troca todas as linhas "nome add o-quê" por `text`. */
  function line(cfg, name, what, text) {
    let k = 0;
    return cfg.replace(
      new RegExp(`^${name}\\s+add\\s+${what}\\b[^\\n]*\\n?`, "gm"),
      () => (k++ ? "" : text + "\n"),
    );
  }
  /** Os atributos somados das peças, no formato do gcsim. */
  const statsText = (stats) =>
    Object.entries(stats)
      .map(([k, v]) => `${NAME[k] || k.replace("_dmg_", "%")}=${+v.toFixed(5)}`)
      .join(" ");

  /** Um time com o personagem do jeito da pessoa. `sets`: [[nome, peças]] */
  function build(cfg, name, o) {
    const { cons, tal, weapon, ref, sets, stats, lv, wlv } = o;
    const params = PARAMS[weapon] ? ` +params=[${PARAMS[weapon]}]` : "";
    // sem peças completas, só constelação e talentos mudam
    if (weapon)
      cfg = line(
        cfg,
        name,
        "weapon",
        `${name} add weapon="${weapon}" refine=${ref} lvl=${wlv || "90/90"}${params};`,
      );
    if (sets)
      cfg = line(
        cfg,
        name,
        "set",
        sets.map(([s, n]) => `${name} add set="${s}" count=${n};`).join("\n"),
      );
    if (stats)
      cfg = line(cfg, name, "stats", `${name} add stats ${statsText(stats)};`);
    return cfg.replace(new RegExp(`^${name}\\s+char[^;\\n]*;`, "m"), (l) =>
      l
        .replace(/lvl=\d+\/\d+/, `lvl=${lv || "90/90"}`)
        .replace(/cons=\d/, `cons=${cons}`)
        .replace(/talent=[\d, ]+\d/, `talent=${tal.join(",")}`),
    );
  }

  /**
   * As tarefas de um personagem: cada opção em cada time.
   * `by`: { metric, teams: [[arquivo, nome, posição]] } · `me`: { cons, tal, stats }
   * `options`: [{ id, weapon, ref, sets }]
   */
  const jobsFor = (all, by, me, options, n) =>
    options.flatMap((o) =>
      by.teams.map(([f, name, char]) => ({
        id: f + "|" + o.id,
        cfg: build(all[f], name, { ...me, ...o }),
        char,
        n,
      })),
    );
  /** Os resultados de `jobsFor`, um { opção: dano } por time. */
  const rowsOf = (by, out) =>
    by.teams.map(([f]) => {
      const o = {};
      for (const id in out)
        if (id.startsWith(f + "|") && !out[id].err)
          o[id.slice(f.length + 1)] = out[id][by.metric];
      return o;
    });

  const median = (a) => {
    const b = [...a].sort((x, y) => x - y);
    const m = b.length >> 1;
    return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
  };
  /**
   * `rows`: um { opção: dano } por time. Cada time é medido em relação à opção
   * `ref`; vale a mediana. Devolve [[opção, 100 a 0]], do melhor ao pior.
   */
  function rank(rows, ref) {
    const ids = Object.keys(rows[0] || {}).filter((id) =>
      rows.every((r) => r[id] > 0),
    );
    if (!ids.includes(ref)) return [];
    const v = ids.map((id) => [id, median(rows.map((r) => r[id] / r[ref]))]);
    v.sort((a, b) => b[1] - a[1]);
    return v.map(([id, x]) => [id, Math.round((x / v[0][1]) * 1000) / 10]);
  }

  /** Quanto cada opção rende a mais que `ref`, em % (mediana dos times). */
  const gains = (rows, ref) =>
    Object.fromEntries(
      Object.keys(rows[0] || {})
        .filter((id) => rows.every((r) => r[id] > 0 && r[ref] > 0))
        .map((id) => [id, (median(rows.map((r) => r[id] / r[ref])) - 1) * 100]),
    );
  const plus = (a, b, q = 1) => {
    const t = { ...a };
    for (const k in b) t[k] = Math.max(0, (t[k] || 0) + q * b[k]);
    return t;
  };

  // ---------- qual peça trocar ----------
  const USEFUL = [
    "critRate_",
    "critDMG_",
    "atk_",
    "enerRech_",
    "eleMas",
    "hp_",
    "def_",
  ];
  /** Primeiro: dois aumentos médios de cada subatributo. `avg`: { k: valor } */
  const rollOptions = (stats, avg) => [
    { id: "base", stats },
    ...USEFUL.map((k) => ({ id: k, stats: plus(stats, { [k]: avg[k] * 2 }) })),
  ];
  /**
   * Depois: cada peça trocada por uma boa, do mesmo set, no nível máximo: seis
   * aumentos úteis (3, 2 e 1) nos subatributos que mais rendem, com o mesmo
   * atributo principal ou com o melhor dos outros.
   * `parts`: { slot: { main, value, subs: { k: valor } } } · `worth`: { k: % }
   * `mains`: { slot: [[k, valor no máximo]] } · `el`: bônus do elemento
   */
  function pieceOptions(stats, parts, worth, mains, avg, el) {
    const order = [...USEFUL].sort((a, b) => worth[b] - worth[a]);
    const out = [];
    for (const slot in parts) {
      const x = parts[slot];
      const rest = plus(plus(stats, { [x.main]: x.value }, -1), x.subs, -1);
      const others = mains[slot]
        .filter(([k]) => k !== x.main && (k in worth || k === el))
        .sort(
          ([a, va], [b, vb]) =>
            (b === el) - (a === el) ||
            (worth[b] * vb) / avg[b] - (worth[a] * va) / avg[a],
        );
      const same = mains[slot].find(([k]) => k === x.main);
      for (const [k, v] of [same, others[0]].filter(Boolean)) {
        const t = plus(rest, { [k]: v });
        order
          .filter((s) => s !== k)
          .slice(0, 3)
          .forEach((s, i) => (t[s] = (t[s] || 0) + avg[s] * (3 - i)));
        out.push({ id: slot + ":" + k, stats: t });
      }
    }
    return out;
  }

  // ---------- navegador ----------
  let ready = null;
  /** Baixa o simulador (uma vez) e abre os trabalhadores. */
  function start(at, onLoad) {
    const load = async () => {
      const res = await fetch(at + "gcsim.wasm.gz");
      if (!res.ok) throw new Error("download " + res.status);
      const size = +res.headers.get("content-length") || 7.96e6;
      let got = 0;
      const parts = [];
      const from = res.body.getReader();
      for (let c; !(c = await from.read()).done; ) {
        parts.push(c.value);
        got += c.value.length;
        onLoad(Math.min(1, got / size));
      }
      // alguns servidores já entregam descompactado
      const file = new Blob(parts);
      const raw =
        parts[0][0] === 0x1f
          ? file.stream().pipeThrough(new DecompressionStream("gzip"))
          : file;
      const module = await WebAssembly.compile(
        await new Response(raw).arrayBuffer(),
      );
      const teams = await (await fetch(at + "teams.json")).json();
      const n = Math.max(
        1,
        Math.min(4, (navigator.hardwareConcurrency || 2) - 1),
      );
      const pool = Array.from({ length: n }, () => {
        const w = new Worker(at + "worker.js");
        w.postMessage({ module });
        return w;
      });
      return { teams, pool };
    };
    if (!ready)
      ready = load().catch((e) => {
        ready = null;
        throw e;
      });
    return ready;
  }
  /** Roda as tarefas nos trabalhadores e devolve { id: resultado }. */
  function run(pool, jobs, onStep) {
    const out = {};
    let next = 0;
    let done = 0;
    return new Promise((ok, no) => {
      if (!jobs.length) return ok(out);
      const feed = (w) => {
        if (next < jobs.length) w.postMessage({ job: jobs[next++] });
      };
      for (const w of pool) {
        w.onerror = (e) => no(new Error(e.message));
        w.onmessage = ({ data }) => {
          out[data.id] = data;
          done++;
          onStep(done / jobs.length);
          if (done === jobs.length) ok(out);
          else feed(w);
        };
        feed(w);
      }
    });
  }

  return {
    PARAMS,
    USEFUL,
    good,
    line,
    build,
    jobsFor,
    rowsOf,
    rank,
    gains,
    plus,
    rollOptions,
    pieceOptions,
    start,
    run,
  };
});
