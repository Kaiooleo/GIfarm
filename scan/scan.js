/*
 * Lê as armas ou os materiais de um print do inventário do jogo, sem enviar nada: acha as cartas
 * pela faixa clara do nível, compara o desenho com os de sheet.webp e lê os
 * números comparando com os algarismos de exemplo de ref.json. Também é o próprio
 * worker: recebe { sheet, mats, ref, weapons } uma vez e um { im } por print.
 */
(function (root, f) {
  if (typeof module === "object" && module.exports) module.exports = f();
  else root.SCAN = f();
})(typeof self !== "undefined" ? self : this, function () {
  const N = 48; // lado do desenho comparado
  const [GW, GH] = [10, 16]; // algarismo normalizado
  // a grade do inventário, em relação à largura da carta e ao passo das colunas
  const GRID = { px: 1.182, q: 1.19658, w: 0.85, dx: 0, dy: -0.01 };
  const median = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
  const lum = (d, p) => 0.3 * d[p] + 0.59 * d[p + 1] + 0.11 * d[p + 2];

  /**
   * As cartas inteiras: canto, largura e brilho (1 = o do jogo, pela faixa
   * clara). Fica a largura de faixa que forma a maior grade.
   */
  function cards({ data: d, w, h }) {
    const cream = (x, y) => {
      const i = (y * w + x) * 4;
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
      return r > 186 && b > 166 && r - b > -2 && r - b < 36 && r - g < 14;
    };
    const runs = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!cream(x, y)) continue;
        // pula falhas de até 3 pontos, da compressão
        let e = x;
        for (let k = x; k < w && k - e <= 3; k++) if (cream(k, y)) e = k;
        if (e - x >= 40) runs.push([x, e - x + 1, y]);
        x = e;
      }
    const near = (a, b) => Math.abs(a - b) <= Math.max(2, b * 0.025);
    const count = {};
    for (const [, n] of runs) count[n] = (count[n] || 0) + 1;
    // as larguras mais presentes, das que se repetem de carta em carta
    const top = Object.keys(count)
      .map((n) => {
        let s = count[n] / 100;
        for (const k in count) if (near(+k, +n)) s += count[k];
        return [+n, s * n * n];
      })
      .sort((a, b) => b[1] - a[1]);
    const tries = [];
    for (const [n] of top)
      if (tries.length < 8 && !tries.some((t) => near(n, t))) tries.push(n);
    let best = [];
    for (const W of tries) {
      const got = grid(W);
      if (got.length > best.length) best = got;
    }
    return best;

    function grid(W) {
      const found = [];
      for (const [x, n, y] of runs) {
        if (!near(n, W)) continue;
        const c = found.find(
          (o) => Math.abs(o.x - x) <= W * 0.05 && y - o.b < W * 0.3,
        );
        if (c) {
          c.b = y;
          c.xs.push(x + n / 2);
        } else found.push({ x, b: y, t: y, xs: [x + n / 2] });
      }
      const list = found
        .filter((c) => c.xs.length > 1 && c.b - c.t < W * 0.32)
        .map((c) => ({ x: median(c.xs), b: c.b }));
      if (!list.length) return [];
      // o inventário é uma grade: o passo sai de todas as cartas juntas
      const fit = (v, step) => {
        const at = v[v.length >> 1];
        const k = v.map((x) => Math.round((x - at) / step));
        const n = v.length;
        const [mk, mv] = [k, v].map((l) => l.reduce((a, b) => a + b, 0) / n);
        const q = k.reduce((a, b) => a + (b - mk) ** 2, 0);
        const p = q && k.reduce((a, b, i) => a + (b - mk) * (v[i] - mv), 0) / q;
        // longe do esperado: cartas de grades diferentes ou uma coluna só
        const ok = p && Math.abs(p / step - 1) < 0.04;
        return [ok ? p : step, k, ok];
      };
      const sort = (key) => list.map((c) => c[key]).sort((a, b) => a - b);
      const [P, ks, ok] = fit(sort("x"), W * GRID.px);
      if (!ok && ks[0] !== ks[ks.length - 1]) return [];
      const Q = P * GRID.q;
      const size = P * GRID.w;
      const x0 = median(sort("x").map((x, i) => x - ks[i] * P));
      const ys = sort("b");
      const ay = ys[ys.length >> 1];
      const ms = ys.map((y) => Math.round((y - ay) / Q));
      const y0 = median(ys.map((y, i) => y - ms[i] * Q));
      const out = [];
      for (let m = ms[0]; m <= ms[ms.length - 1]; m++)
        for (let k = ks[0]; k <= ks[ks.length - 1]; k++) {
          const x = x0 + k * P - size / 2 + GRID.dx * size;
          const y = y0 + m * Q - size * 1.2 + GRID.dy * size;
          if (y < -size * 0.03 || x < -2 || x + size > w + 2) continue;
          if (y + size * 1.2 > h + 2) continue;
          // a faixa clara tem de estar lá; o brilho sai dela, longe do texto
          const v = [];
          let light = 0;
          for (let b = Math.round(y + size * 1.05); b < y + size * 1.17; b++)
            for (
              let a = Math.round(x + size * 0.05);
              a < x + size * 0.15;
              a++
            ) {
              if (a < 0 || b >= h || a >= w) continue;
              v.push(d[(b * w + a) * 4]);
              light += cream(a, b);
            }
          if (light < v.length * 0.7) continue;
          // e ir de ponta a ponta da carta, sem passar dela
          let whole = false;
          for (let b = Math.round(y + size * 1.12); b <= y + size * 1.25; b++) {
            if (b >= h) break;
            let full = 0;
            for (let a = 0.06; a < 0.95; a += 0.02)
              full += cream(Math.round(x + a * size), b);
            const past = [-0.08, 1.08].some((a) => {
              const t = Math.round(x + a * size);
              return t >= 0 && t < w && cream(t, b);
            });
            if (full >= 42 && !past) whole = true;
          }
          if (!whole) continue;
          out.push({ x, y, w: size, row: m, gain: 233 / median(v) });
        }
      return out;
    }
  }

  /** Um quadrado da imagem reduzido a n × n, com a média de cada parte. */
  function shrink({ data: d, w, h }, x0, y0, s, n) {
    const o = new Float32Array(n * n * 4);
    const k = s / n;
    const q = Math.max(2, Math.ceil(k));
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const t = [0, 0, 0, 0];
        for (let b = 0; b < q; b++)
          for (let a = 0; a < q; a++) {
            const x = Math.floor(x0 + (i + (a + 0.5) / q) * k);
            const y = Math.floor(y0 + (j + (b + 0.5) / q) * k);
            const p =
              (Math.min(h - 1, Math.max(0, y)) * w +
                Math.min(w - 1, Math.max(0, x))) *
              4;
            const al = d[p + 3] / 255;
            for (let z = 0; z < 3; z++) t[z] += d[p + z] * al;
            t[3] += al;
          }
        for (let z = 0; z < 4; z++) o[(j * n + i) * 4 + z] = t[z] / q / q;
      }
    return o;
  }

  /** Print grande fica com as cartas do tamanho das de uma tela de 1080p. */
  function fit1080(im) {
    const [one] = cards(im);
    const k = one ? one.w / 99.5 : 1;
    if (!(k > 1.12)) return im;
    const [w, h] = [Math.round(im.w / k), Math.round(im.h / k)];
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const [x0, x1] = [Math.floor(x * k), Math.ceil((x + 1) * k)];
        const [y0, y1] = [Math.floor(y * k), Math.ceil((y + 1) * k)];
        const t = [0, 0, 0];
        let n = 0;
        for (let b = y0; b < Math.min(y1, im.h); b++)
          for (let a = x0; a < Math.min(x1, im.w); a++) {
            const q =
              (Math.min(a + 1, (x + 1) * k) - Math.max(a, x * k)) *
              (Math.min(b + 1, (y + 1) * k) - Math.max(b, y * k));
            const p = (b * im.w + a) * 4;
            for (let z = 0; z < 3; z++) t[z] += im.data[p + z] * q;
            n += q;
          }
        const p = (y * w + x) * 4;
        for (let z = 0; z < 3; z++) data[p + z] = t[z] / n;
        data[p + 3] = 255;
      }
    return { data, w, h, k };
  }

  // o que fica por cima do desenho: refinamento e cadeado, rosto, estrelas
  const MASK = [];
  for (let j = 1; j < N - 1; j++)
    for (let i = 1; i < N - 1; i++) {
      const x = (i + 0.5) / N;
      const y = (j + 0.5) / N;
      if (x < 0.3 && y < 0.42) continue;
      if (x > 0.66 && y < 0.3) continue;
      if (y > 0.84 || (x > 0.85 && y > 0.7)) continue;
      MASK.push([i, j]);
    }

  /** Separa os traços de uma região: claros ou escuros, um por algarismo. */
  function glyphs({ data: d, w, h }, x0, y0, rw, rh, light) {
    // dobra o tamanho de regiões pequenas, para o corte não depender da escala
    const z = Math.max(1, Math.ceil(48 / rh));
    const W = Math.round(rw * z);
    const H = Math.round(rh * z);
    const v = new Float32Array(W * H);
    const at = (x, y) =>
      lum(
        d,
        (Math.min(h - 1, Math.max(0, y)) * w +
          Math.min(w - 1, Math.max(0, x))) *
          4,
      );
    let lo = 255;
    let hi = 0;
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const fx = x0 + (i + 0.5) / z - 0.5;
        const fy = y0 + (j + 0.5) / z - 0.5;
        const [a, b] = [Math.floor(fx), Math.floor(fy)];
        const [p, q] = [fx - a, fy - b];
        const t =
          (at(a, b) * (1 - p) + at(a + 1, b) * p) * (1 - q) +
          (at(a, b + 1) * (1 - p) + at(a + 1, b + 1) * p) * q;
        v[j * W + i] = t;
        lo = Math.min(lo, t);
        hi = Math.max(hi, t);
      }
    const cut = (lo + hi) / 2;
    const on = (i, j) => (light ? v[j * W + i] > cut : v[j * W + i] < cut);
    const seen = new Uint8Array(W * H);
    const out = [];
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        if (seen[j * W + i] || !on(i, j)) continue;
        const box = [i, j, i, j];
        const todo = [[i, j]];
        const own = [];
        seen[j * W + i] = 1;
        while (todo.length) {
          const [a, b] = todo.pop();
          own.push(b * W + a);
          box[0] = Math.min(box[0], a);
          box[1] = Math.min(box[1], b);
          box[2] = Math.max(box[2], a);
          box[3] = Math.max(box[3], b);
          for (const [x, y] of [
            [a + 1, b],
            [a - 1, b],
            [a, b + 1],
            [a, b - 1],
          ]) {
            if (x < 0 || y < 0 || x >= W || y >= H) continue;
            if (seen[y * W + x] || !on(x, y)) continue;
            seen[y * W + x] = 1;
            todo.push([x, y]);
          }
        }
        out.push({ box, own: new Set(own), h: box[3] - box[1] + 1, W, H });
      }
    return out.sort((a, b) => a.box[0] - b.box[0]);
  }
  /** O traço numa grade fixa, mais a proporção dele. */
  function norm(g) {
    const [x0, y0, x1, y1] = g.box;
    const [w, h] = [x1 - x0 + 1, y1 - y0 + 1];
    const o = [];
    for (let j = 0; j < GH; j++)
      for (let i = 0; i < GW; i++) {
        let s = 0;
        for (let b = 0; b < 3; b++)
          for (let a = 0; a < 3; a++) {
            const x = x0 + Math.floor(((i + (a + 0.5) / 3) / GW) * w);
            const y = y0 + Math.floor(((j + (b + 0.5) / 3) / GH) * h);
            s += g.own.has(y * g.W + x);
          }
        o.push(s / 9);
      }
    return { o, r: w / h };
  }
  /** O algarismo mais parecido e quanto ele ganha do segundo. */
  function digit(g, digits) {
    const t = norm(g);
    const best = {};
    for (const [n, r, o] of digits) {
      let s = 0;
      for (let i = 0; i < o.length; i++) s += (o[i] / 9 - t.o[i]) ** 2;
      s = s / o.length + 0.5 * (r - t.r) ** 2;
      if (!(best[n] <= s)) best[n] = s;
    }
    const [a, b] = Object.entries(best).sort((x, y) => x[1] - y[1]);
    return { n: +a[0], s: a[1], gap: b ? b[1] - a[1] : 1 };
  }
  const levelGlyphs = (im, c) => {
    const all = glyphs(
      im,
      c.x + c.w * 0.15,
      c.y + c.w * 1.01,
      c.w * 0.7,
      c.w * 0.19,
      false,
    );
    const tall = Math.max(0, ...all.map((g) => g.h));
    // "N", "v" e o ponto: os algarismos vêm depois do ponto
    const dot = all.findIndex(
      (g, i) => i && g.h < tall * 0.45 && g.box[1] > g.H * 0.35,
    );
    return dot < 0 ? [] : all.slice(dot + 1).filter((g) => g.h > tall * 0.6);
  };
  const refGlyph = (im, c) =>
    glyphs(im, c.x + c.w * 0.04, c.y + c.w * 0.03, c.w * 0.14, c.w * 0.15, true)
      .filter(
        (g) =>
          g.h > g.H * 0.4 && g.box[0] > 0 && g.box[2] < g.W - 1 && g.h < g.H,
      )
      .sort((a, b) => b.own.size - a.own.size)[0];

  /**
   * Os desenhos da folha: um por posição, com a raridade. O número negativo é o
   * da arma ascendida.
   */
  function prepare(sheet, { ids, cols }, weapons) {
    const rar = Object.fromEntries(weapons.map((w) => [w.id, w.r]));
    return ids.map((id, i) => ({
      id: Math.abs(id),
      up: id < 0,
      r: rar[Math.abs(id)],
      t: shrink(sheet, (i % cols) * N, Math.floor(i / cols) * N, N, N),
    }));
  }

  const vague = (one, two) => one[1].s > 30 || two[1].s / one[1].s < 1.25;
  const COARSE = MASK.filter(([i, j]) => i % 3 === 1 && j % 3 === 1);
  /** A menor diferença para um desenho, testando tamanhos e posições. */
  function stretch(a, p, bg, near) {
    const cost = (list, z, dx, dy) => {
      let s = 0;
      for (const [i, j] of list) {
        const x = Math.round((i - N / 2 + 0.5) * z + N / 2 - 0.5 + dx);
        const y = Math.round((j - N / 2 + 0.5) * z + N / 2 - 0.5 + dy);
        const out = x < 0 || y < 0 || x >= N || y >= N;
        const q = (y * N + x) * 4;
        const rest = out ? 1 : 1 - a.t[q + 3];
        const k = (j * N + i) * 4;
        for (let c = 0; c < 3; c++) {
          const b = bg[c][0] + bg[c][1] * i + bg[c][2] * j;
          s += ((out ? 0 : a.t[q + c]) + b * rest - p[k + c]) ** 2;
        }
      }
      return Math.sqrt(s / list.length / 3);
    };
    let best = [Infinity];
    const look = (list, z, dx, dy) => {
      const s = cost(list, z, dx, dy);
      if (s < best[0]) best = [s, z, dx, dy];
    };
    if (!near)
      for (let z = 0.55; z < 1.35; z *= 1.07)
        for (let dx = -9; dx <= 9; dx += 3)
          for (let dy = -9; dy <= 9; dy += 3) look(COARSE, z, dx, dy);
    else {
      look(MASK, ...near.slice(1));
      for (const [dz, d] of [
        [0.03, 1.5],
        [0.015, 0.7],
      ]) {
        const [, z, x, y] = best;
        for (let a = -1; a <= 1; a++)
          for (let b = -1; b <= 1; b++)
            for (let c = -1; c <= 1; c++)
              look(MASK, z + a * dz, x + b * d, y + c * d);
      }
    }
    return best;
  }

  /** A raridade (1 a 5), pela cor do fundo da carta. */
  function rarity(p) {
    const [R, G, B] = [0, 1, 2].map((z) =>
      median(
        [
          [3, 20],
          [3, 30],
          [6, 40],
          [3, 10],
          [20, 2],
          [28, 2],
        ].map(([x, y]) => p[(y * N + x) * 4 + z]),
      ),
    );
    return Math.max(R, G, B) - Math.min(R, G, B) < 22
      ? 1
      : R > G && G > B
        ? 5
        : G > R && G > B - 4
          ? 2
          : B > R && R > G
            ? 4
            : 3;
  }

  /** Cada carta do print: { id, n, ref, sure }. */
  function read(im, list, art, ref, tell) {
    return list.map((c, at, all) => {
      if (tell) tell(at / all.length);
      const p = shrink(im, c.x, c.y, c.w, N);
      for (let i = 0; i < p.length; i++) if (i % 4 < 3) p[i] *= c.gain;
      const m = [0, 0, 0];
      for (const [i, j] of [
        [16, 2],
        [18, 2],
        [20, 3],
        [24, 2],
      ])
        for (let z = 0; z < 3; z++) m[z] += p[(j * N + i) * 4 + z] / 4;
      const r = m[2] <= m[0] ? 5 : m[1] > m[0] ? 3 : 4;
      // as de 1 e 2 estrelas não estão no site
      if (rarity(p) < 3)
        return { ...c, id: 0, n: 1, ref: 1, next: [0], why: [] };
      const bg = ref.bg[r];
      const best = {};
      for (const a of art) {
        if (a.r !== r) continue;
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          let s = 0;
          for (const [i, j] of MASK) {
            const q = ((j + dy) * N + i + dx) * 4;
            const k = (j * N + i) * 4;
            const rest = 1 - a.t[q + 3];
            for (let z = 0; z < 3; z++) {
              const b = bg[z][0] + bg[z][1] * i + bg[z][2] * j;
              s += (a.t[q + z] + b * rest - p[k + z]) ** 2;
            }
          }
          s = Math.sqrt(s / MASK.length / 3);
          if (!(best[a.id] && best[a.id].s <= s)) best[a.id] = { s, up: a.up };
        }
      }
      const rank = () => Object.entries(best).sort((x, y) => x[1].s - y[1].s);
      let [one, two] = rank();
      if (vague(one, two)) {
        // alguns desenhos vêm noutro tamanho: procura também nele
        const rough = art
          .filter((a) => a.r === r)
          .map((a) => [a, stretch(a, p, bg)])
          .sort((x, y) => x[1][0] - y[1][0])
          .slice(0, 16);
        for (const [a, at] of rough) {
          const s = stretch(a, p, bg, at)[0];
          if (s < best[a.id].s) best[a.id] = { s, up: a.up };
        }
        [one, two] = rank();
      }
      const ds = numbers(levelGlyphs(im, c), c.w < 80 ? ref.small : ref.digits);
      const g = refGlyph(im, c);
      const d =
        g &&
        digit(
          g,
          ref.digits.filter((x) => x[0] >= 1 && x[0] <= 5),
        );
      const n = +ds.map((x) => x.n).join("") || 0;
      const why = [];
      if (vague(one, two)) why.push("arma");
      if (!(n >= 1 && n <= 90) || ds.some((x) => x.s > 0.09 || x.gap < 0.015))
        why.push("nível");
      if (!d || d.s > 0.09 || d.gap < 0.015) why.push("refinamento");
      return {
        ...c,
        id: +one[0],
        awake: one[1].up,
        score: one[1].s,
        next: [+two[0], two[1].s],
        n,
        ref: d ? d.n : 1,
        ds,
        d,
        why,
      };
    });
  }
  // ---------- materiais ----------
  // por cima do desenho: o aviso "Novo", as estrelas e o canto dobrado
  const MASK2 = [];
  for (let j = 1; j < N - 1; j++)
    for (let i = 1; i < N - 1; i++) {
      const x = (i + 0.5) / N;
      const y = (j + 0.5) / N;
      if ((x > 0.44 && y < 0.22) || y > 0.8 || (x > 0.8 && y > 0.7)) continue;
      MASK2.push([i, j]);
    }
  const COARSE2 = MASK2.filter(([i, j]) => i % 3 === 1 && j % 3 === 1);

  /** Os desenhos dos materiais: `pos` é o lugar na folha e `list` traz id, r e f. */
  function prepareMats(sheet, { pos, cols }, list) {
    const T = sheet.w / cols;
    return list
      .filter((m) => pos[m.id] !== undefined)
      .map((m) => {
        const [x0, y0] = [
          (pos[m.id] % cols) * T,
          Math.floor(pos[m.id] / cols) * T,
        ];
        const data = new Uint8ClampedArray(T * T * 4);
        for (let y = 0; y < T; y++) {
          const at = ((y0 + y) * sheet.w + x0) * 4;
          data.set(sheet.data.subarray(at, at + T * 4), y * T * 4);
        }
        return { ...m, t: shrink({ data, w: T, h: T }, 0, 0, T, N) };
      });
  }
  /** Diferença entre a carta e o desenho num tamanho e numa posição. */
  function gapTo(a, p, bg, list, z, dx, dy) {
    let s = 0;
    for (const [i, j] of list) {
      const x = Math.round((i - 23.5) * z + 23.5 + dx);
      const y = Math.round((j - 23.5) * z + 23.5 + dy);
      const out = x < 0 || y < 0 || x >= N || y >= N;
      const q = (y * N + x) * 4;
      const rest = out ? 1 : 1 - a.t[q + 3];
      const k = (j * N + i) * 4;
      for (let c = 0; c < 3; c++) {
        const b = bg[c][0] + bg[c][1] * i + bg[c][2] * j;
        s += ((out ? 0 : a.t[q + c]) + b * rest - p[k + c]) ** 2;
      }
    }
    return Math.sqrt(s / list.length / 3);
  }
  function refine(a, p, bg, from) {
    let best = [gapTo(a, p, bg, MASK2, ...from), ...from];
    for (const [dz, d] of [
      [0.03, 1.5],
      [0.015, 0.7],
    ]) {
      const [, z, x, y] = best;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (let k = -1; k <= 1; k++) {
            const at = [z + i * dz, x + j * d, y + k * d];
            const s = gapTo(a, p, bg, MASK2, ...at);
            if (s < best[0]) best = [s, ...at];
          }
    }
    return best;
  }
  /** Procura o desenho em todos os tamanhos do jogo. */
  function seek(a, p, bg) {
    let best = [Infinity];
    for (let z = 0.8; z < 2.6; z *= 1.06)
      for (let dx = -3; dx <= 3; dx += 3)
        for (let dy = -6; dy <= 3; dy += 3) {
          const s = gapTo(a, p, bg, COARSE2, z, dx, dy);
          if (s < best[0]) best = [s, z, dx, dy];
        }
    return best;
  }
  /** O pedaço de um traço entre duas colunas. */
  function slice(g, from, to) {
    const own = new Set();
    const box = [Infinity, Infinity, -1, -1];
    for (const q of g.own) {
      const x = q % g.W;
      if (x < from || x >= to) continue;
      const y = Math.floor(q / g.W);
      own.add(q);
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
    }
    return own.size ? { ...g, own, box } : null;
  }
  /**
   * Lê os traços. Um largo pode ser mais de um algarismo grudado: testa os cortes
   * e fica com os que mais se parecem com algarismos.
   */
  function numbers(list, digits) {
    return list.flatMap((g) => {
      const [x0, y0, x1, y1] = g.box;
      const tall = y1 - y0 + 1;
      const whole = digit(g, digits);
      const ratio = (x1 - x0 + 1) / tall;
      if (ratio < 0.95) return [whole];
      // best[c]: melhor leitura até o corte c
      const M = Math.min(28, x1 - x0 + 1);
      const cut = (c) => Math.round(x0 + ((x1 - x0 + 1) * c) / M);
      const best = [{ cost: 0, ds: [] }];
      for (let c = 1; c <= M; c++)
        for (let b = 0; b < c; b++) {
          if (!best[b]) continue;
          const wide = (cut(c) - cut(b)) / tall;
          if (wide < 0.3 || wide > 1) continue;
          const part = slice(g, cut(b), cut(c));
          if (!part || part.box[3] - part.box[1] + 1 < tall * 0.8) continue;
          const d = digit(part, digits);
          const cost = best[b].cost + d.s + 0.02;
          if (!best[c] || cost < best[c].cost)
            best[c] = { cost, ds: [...best[b].ds, d] };
        }
      const split = best[M];
      if (!split) return [whole];
      const mean = split.cost / split.ds.length;
      return ratio > 1.15 || mean < whole.s ? split.ds : [whole];
    });
  }

  /** Os algarismos da quantidade. */
  function amount(im, c, digits) {
    const all = glyphs(
      im,
      c.x + c.w * 0.08,
      c.y + c.w * 1.01,
      c.w * 0.84,
      c.w * 0.19,
      false,
    );
    const tall = Math.max(0, ...all.map((g) => g.h));
    const list = all.filter((g) => g.h > tall * 0.6);
    const ds = numbers(list, digits);
    // fora do centro ou com um buraco no meio: sumiu um algarismo
    if (list.length) {
      const { W } = list[0];
      const end = Math.max(...list.map((g) => g.box[2]));
      ds.odd =
        Math.abs((list[0].box[0] + end) / 2 - W / 2) > tall * 0.25 ||
        list.some((g, i) => i && g.box[0] - list[i - 1].box[2] > tall * 0.45);
    }
    return ds;
  }

  /** Cada carta de um print de materiais: { id, n, why }; id 0 = sem uso. */
  function readMats(im, list, art, ref, tell) {
    const got = list.map((c, at) => {
      if (tell) tell(at / list.length);
      const p = shrink(im, c.x, c.y, c.w, N);
      for (let i = 0; i < p.length; i++) if (i % 4 < 3) p[i] *= c.gain;
      const r = rarity(p);
      const bg = ref.bg[r];
      // no cinza, drop e minério de refinamento têm uma estrela; o resto, nenhuma
      let star = 0;
      for (let y = 0.86; y < 1.02; y += 0.01)
        for (let x = 0.42; x < 0.58; x += 0.01) {
          const q =
            (Math.min(im.h - 1, Math.round(c.y + y * c.w)) * im.w +
              Math.round(c.x + x * c.w)) *
            4;
          const [R, G, B] = im.data.subarray(q, q + 3);
          star += R * c.gain > 200 && G * c.gain > 140 && R - B > 90;
        }
      const starred = star > 25;
      const same = art.filter(
        (a) => a.r === r && (r > 1 || a.star === starred),
      );
      const sort = (v) => v.sort((a, b) => a.s - b.s);
      // primeiro no tamanho já medido de cada um; sem acerto claro, em todos
      let rank = sort(
        same.map((a) => {
          const f = (ref.frames[a.id] || [100, 0, 0]).map((v, i) =>
            i ? v / 10 : v / 100,
          );
          return { a, s: gapTo(a, p, bg, MASK2, ...f), f };
        }),
      );
      for (const o of rank.slice(0, 8)) o.s = refine(o.a, p, bg, o.f)[0];
      // o que ainda não tem tamanho medido é procurado sempre
      for (const o of rank) {
        if (ref.frames[o.a.id]) continue;
        const best = refine(o.a, p, bg, seek(o.a, p, bg).slice(1));
        if (best[0] < o.s) Object.assign(o, { s: best[0], f: best.slice(1) });
      }
      sort(rank);
      if (rank[0].s > 21 || rank[1].s / rank[0].s < 1.15) {
        const wide = same
          .map((a) => ({ a, at: seek(a, p, bg) }))
          .sort((x, y) => x.at[0] - y.at[0])
          .slice(0, 14);
        for (const { a, at: w } of wide) {
          const best = refine(a, p, bg, w.slice(1));
          const o = rank.find((x) => x.a === a);
          if (best[0] < o.s) Object.assign(o, { s: best[0], f: best.slice(1) });
        }
        sort(rank);
      }
      const ds = amount(im, c, c.w < 80 ? ref.small : ref.digits);
      return { c, rank, ds, n: +ds.map((d) => d.n).join("") || 0 };
    });
    // livros e materiais de arma vêm juntos: na dúvida, vale o da mesma família
    const clear = (g) =>
      g && g.rank[0].s < 26 && g.rank[1].s / g.rank[0].s > 1.2;
    return got.map(({ c, rank, ds, n }, i) => {
      let one = rank[0];
      const ratio = rank[1].s / one.s;
      const sure = ratio > 1.1;
      // longe de todos, ou meio longe de vários: é algo que o site não usa
      const none =
        one.s > 30 ||
        (one.s > 25 && ratio < 1.25) ||
        (one.s > 19 && ratio < 1.12);
      if (!sure && one.s < 30) {
        const near = [-2, -1, 1, 2]
          .map((d) => got[i + d])
          .filter(clear)
          .map((g) => g.rank[0].a.f);
        const kin = rank.filter(
          (o) =>
            o.s < one.s * 1.12 && o.a.f !== undefined && near.includes(o.a.f),
        );
        if (kin.length === 1) one = kin[0];
      }
      const why = [];
      if (!sure || one.s > 25) why.push("material");
      if (!n || ds.odd || ds.some((x) => x.s > 0.09 || x.gap < 0.015))
        why.push("quantidade");
      return {
        ...c,
        mat: true,
        id: none ? 0 : one.a.id,
        next: (rank.find((o) => o !== one) || one).a.id,
        score: one.s,
        margin: rank[1].s / rank[0].s,
        frame: one.f,
        n,
        ds,
        why,
      };
    });
  }
  /**
   * Cada carta é de arma ("Nv. 90") ou de material (só o número). A aba de armas
   * termina com os minérios de refinamento, então o tipo é visto carta por carta;
   * a que foge do resto do print só vale se o desenho confirmar.
   */
  function readAny(big, art, mats, ref, tell) {
    const im = fit1080(big);
    const list = cards(im);
    const isArm = list.map((c) => levelGlyphs(im, c).length > 0);
    const most = isArm.filter(Boolean).length > list.length / 2;
    const out = [];
    let done = 0;
    const go = (arm, at) => {
      const some = at.map((i) => list[i]);
      const step = (v) =>
        tell && tell((done + v * at.length) / (list.length || 1));
      const got = arm
        ? read(im, some, art, ref, step)
        : readMats(im, some, mats, ref, step);
      done += at.length;
      at.forEach((i, k) => (out[i] = got[k]));
    };
    const all = list.map((c, i) => i);
    go(
      !most,
      all.filter((i) => isArm[i] !== most),
    );
    const again = all.filter((i) => {
      const x = out[i];
      if (!x) return true;
      return most ? !x.id : x.id ? x.why.includes("arma") : false;
    });
    done = list.length - again.length;
    go(most, again);
    return out;
  }
  return {
    N,
    GRID,
    prepareMats,
    readMats,
    readAny,
    fit1080,
    cards,
    shrink,
    glyphs,
    norm,
    digit,
    amount,
    levelGlyphs,
    refGlyph,
    prepare,
    read,
  };
});

if (typeof importScripts === "function") {
  let art;
  let mats;
  let ref;
  self.onmessage = ({ data: m }) => {
    const { SCAN } = self;
    if (m.sheet) {
      ref = m.ref;
      art = SCAN.prepare(m.sheet, ref, m.weapons);
      mats = SCAN.prepareMats(m.mats.sheet, m.mats, m.mats.list);
      return;
    }
    const list = SCAN.readAny(m.im, art, mats, ref, (at) =>
      self.postMessage({ at }),
    );
    self.postMessage({
      list: list.map(({ x, y, w, row, mat, id, n, ref: r, next, why }) => ({
        x,
        y,
        w,
        row,
        mat,
        id,
        n,
        ref: r,
        next: mat ? next : next[0],
        why,
      })),
      k: SCAN.fit1080(m.im).k || 1,
    });
  };
}
