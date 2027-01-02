/*
 * Gera scan/sheet.webp e scan/ref.json, que scan/scan.js usa para ler prints:
 *   o desenho normal de cada arma (img/weapons.webp) e o de depois da segunda
 *   ascensão (genshin-optimizer). Este vem recortado de outro jeito: cada um é
 *   alinhado com o normal da mesma arma, que está no enquadramento do jogo.
 *   tools/scan-model.json  algarismos de exemplo e cor de fundo por raridade
 *   tools/icones/scan-<id>.png  outra cor da mesma arma, no enquadramento do jogo
 * Uso: node tools/build-scan.js <pasta do genshin-optimizer>
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const DB = require("../data.js");
global.window = {};
require("../icons.js");

const root = path.join(__dirname, "..");
const art = path.join(process.argv[2], "libs/gi/assets/src/gen/weapons");
const IC = window.ICONS.weapons;
const S = 48;
const CW = 96;
const COLS = 25;
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** O desenho `A` (192 × 192) no lugar e no tamanho do `B` (96 × 96). */
function align(A, B) {
  const at = (x, y, z) =>
    x < 0 || y < 0 || x >= 192 || y >= 192
      ? 0
      : A[((y | 0) * 192 + (x | 0)) * 4 + z];
  let best;
  const look = (k, dx, dy, step) => {
    const s = 2 / k;
    let e = 0;
    let n = 0;
    for (let y = step / 2; y < CW; y += step)
      for (let x = step / 2; x < CW; x += step) {
        const p = ((y | 0) * CW + (x | 0)) * 4;
        const [ax, ay] = [(x - 48 - dx) * s + 96, (y - 48 - dy) * s + 96];
        const [a, b] = [at(ax, ay, 3) / 255, B[p + 3] / 255];
        e += 3 * (a - b) ** 2;
        for (let z = 0; z < 3; z++)
          e += 0.5 * ((at(ax, ay, z) * a - B[p + z] * b) / 255) ** 2;
        n++;
      }
    if (!best || e / n < best[0]) best = [e / n, k, dx, dy];
  };
  for (let k = 0.7; k <= 1.5; k += 0.04)
    for (let dx = -24; dx <= 24; dx += 3)
      for (let dy = -24; dy <= 24; dy += 3) look(k, dx, dy, 4);
  for (const [a, b, step] of [
    [0.04, 3, 3],
    [0.015, 1, 2],
    [0.006, 0.5, 2],
  ]) {
    const [, k, x, y] = best;
    best = null;
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        for (let q = -3; q <= 3; q++)
          look(k + (i * a) / 2, x + (j * b) / 2, y + (q * b) / 2, step);
  }
  const [, k, dx, dy] = best;
  const s = 2 / k;
  const out = Buffer.alloc(CW * CW * 4);
  for (let y = 0; y < CW; y++)
    for (let x = 0; x < CW; x++)
      for (let z = 0; z < 4; z++) {
        let t = 0;
        for (const a of [-0.5, 0.5])
          for (const b of [-0.5, 0.5])
            t += at(
              (x + 0.5 - 48 - dx) * s + 96 + (a / k) * 1,
              (y + 0.5 - 48 - dy) * s + 96 + (b / k) * 1,
              z,
            );
        out[(y * CW + x) * 4 + z] = t / 4;
      }
  return out;
}

(async () => {
  const dirs = Object.fromEntries(
    fs.readdirSync(art).map((d) => [norm(d), path.join(art, d)]),
  );
  const sheet = sharp(path.join(root, `img/weapons-${IC.h}.webp`));
  const raw = { width: CW, height: CW, channels: 4 };
  const small = (b, o) => sharp(b, o).resize(S, S).png().toBuffer();
  const tiles = [];
  const ids = [];
  for (const w of DB.weapons) {
    const i = IC.pos[w.id];
    const B = await sheet
      .clone()
      .extract({
        left: (i % IC.cols) * CW,
        top: Math.floor(i / IC.cols) * CW,
        width: CW,
        height: CW,
      })
      .ensureAlpha()
      .raw()
      .toBuffer();
    ids.push(w.id);
    tiles.push(await small(B, { raw }));
    const dir = dirs[w.k];
    const f =
      dir && fs.readdirSync(dir).find((x) => /EquipIcon.*Awaken/.test(x));
    const extra = path.join(__dirname, `icones/scan-${w.id}.png`);
    if (f) {
      const A = await sharp(path.join(dir, f))
        .resize(192, 192)
        .ensureAlpha()
        .raw()
        .toBuffer();
      ids.push(-w.id);
      tiles.push(await small(align(A, B), { raw }));
    } else console.log("sem desenho ascendido:", w.n);
    if (fs.existsSync(extra)) {
      ids.push(-w.id);
      tiles.push(await small(extra));
    }
  }
  await sharp({
    create: {
      width: COLS * S,
      height: Math.ceil(tiles.length / COLS) * S,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(
      tiles.map((input, i) => ({
        input,
        left: (i % COLS) * S,
        top: Math.floor(i / COLS) * S,
      })),
    )
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(path.join(root, "scan/sheet.webp"));
  const model = JSON.parse(
    fs.readFileSync(path.join(__dirname, "scan-model.json")),
  );
  fs.writeFileSync(
    path.join(root, "scan/ref.json"),
    JSON.stringify({ ids, cols: COLS, ...model }),
  );
  console.log(ids.length, "desenhos");
})();
