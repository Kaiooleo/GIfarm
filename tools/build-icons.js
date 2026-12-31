/*
 * Junta os ícones em duas folhas (img/mats.webp e img/chars.webp) e grava as
 * posições em icons.js. Os ícones vêm do repositório do paimon.moe:
 *   git clone --depth 1 https://github.com/MadeBaruna/paimon-moe ../paimon-moe
 *   npm run build:icons -- ../paimon-moe
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const DB = require("../data.js");

const src = path.join(process.argv[2] || "../paimon-moe", "static/images");
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const COLS = 24;

async function sheet(dir, list, size, out) {
  const files = {};
  for (const f of fs.readdirSync(path.join(src, dir)))
    files[norm(f.replace(/\.png$/, ""))] = f;
  const pos = {};
  const parts = [];
  const missing = [];
  for (const [id, key] of list) {
    if (!files[key]) {
      missing.push(key);
      continue;
    }
    const i = parts.length;
    pos[id] = i;
    parts.push({
      input: await sharp(path.join(src, dir, files[key]))
        .resize(size, size, { fit: "contain", background: "#0000" })
        .png()
        .toBuffer(),
      left: (i % COLS) * size,
      top: Math.floor(i / COLS) * size,
    });
  }
  const rows = Math.ceil(parts.length / COLS);
  await sharp({
    create: {
      width: COLS * size,
      height: rows * size,
      channels: 4,
      background: "#0000",
    },
  })
    .composite(parts)
    .webp({ quality: 76 })
    .toFile(path.join(__dirname, "../img", out));
  console.log(
    out,
    parts.length,
    "ícones; sem ícone:",
    missing.join(", ") || "nenhum",
  );
  return { pos, rows };
}

(async () => {
  const mats = await sheet(
    "items",
    Object.entries(DB.mats).map(([id, m]) => [id, m.k]),
    80,
    "mats.webp",
  );
  const chars = await sheet(
    "characters",
    DB.chars.map((c) => [c.id, c.k]),
    80,
    "chars.webp",
  );
  fs.writeFileSync(
    path.join(__dirname, "../icons.js"),
    "/* Gerado por tools/build-icons.js. */\nwindow.ICONS = " +
      JSON.stringify({ cols: COLS, mats, chars }) +
      ";\n",
  );
})();
