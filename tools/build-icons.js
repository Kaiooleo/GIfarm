/*
 * Prepara as imagens do site e grava as posições em icons.js:
 * As folhas levam a versão no nome (img/mats-1a2b3c4d.webp).
 *   img/mats.webp   ícones dos materiais (paimon.moe)
 *   img/weapons.webp  armas (paimon.moe)
 *   img/sets.webp  as cinco peças de cada set (Genshin Optimizer)
 *   img/skills.webp  Habilidade e Supremo (Genshin Optimizer) e o ataque
 *     normal de cada tipo de arma (paimon.moe)
 *   img/chars.webp  retratos dos personagens (Genshin Optimizer)
 *   img/cons/ID.webp  as seis constelações de cada personagem, em linha
 *     (paimon.moe); um arquivo por personagem, para baixar só o que se abre
 *   img/card/ID.webp  cartão de visita, usado de fundo
 *   tools/icones/  imagens avulsas dos materiais que o paimon.moe não tem
 *
 *   git clone --depth 1 https://github.com/MadeBaruna/paimon-moe ../paimon-moe
 *   git clone --depth 1 https://github.com/frzyc/genshin-optimizer ../genshin-optimizer
 *   npm run build:icons -- ../paimon-moe ../genshin-optimizer
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const DB = require("../data.js");

const items = path.join(
  process.argv[2] || "../paimon-moe",
  "static/images/items",
);
const chars = path.join(
  process.argv[3] || "../genshin-optimizer",
  "libs/gi/assets/src/gen/chars",
);
const img = path.join(__dirname, "../img");
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

async function sheet(files, cols, size, out) {
  const pos = {};
  const parts = [];
  const missing = [];
  for (const [id, key, file] of files) {
    if (!file) {
      missing.push(key);
      continue;
    }
    const i = parts.length;
    pos[id] = i;
    parts.push({
      input: await sharp(file)
        .resize(size, size, { fit: "contain", background: "#0000" })
        .png()
        .toBuffer(),
      left: (i % cols) * size,
      top: Math.floor(i / cols) * size,
    });
  }
  const rows = Math.ceil(parts.length / cols);
  await sharp({
    create: {
      width: cols * size,
      height: rows * size,
      channels: 4,
      background: "#0000",
    },
  })
    .composite(parts)
    // a transparência sem perda é o que mais pesa; em 60 não se nota
    .webp({ quality: 76, alphaQuality: 60, effort: 6 })
    .toFile(path.join(img, out));
  console.log(
    out,
    parts.length,
    "- sem imagem:",
    missing.join(", ") || "nenhuma",
  );
  // a versão vai no nome do arquivo: assim uma lista de posições antiga nunca
  // encontra uma folha nova (o `?h` no endereço não impedia)
  const h = crypto
    .createHash("md5")
    .update(fs.readFileSync(path.join(img, out)))
    .digest("hex")
    .slice(0, 8);
  const base = out.replace(".webp", "");
  for (const f of fs.readdirSync(img))
    if (f.startsWith(base + "-")) fs.unlinkSync(path.join(img, f));
  fs.renameSync(path.join(img, out), path.join(img, `${base}-${h}.webp`));
  return { pos, rows, cols, h };
}

(async () => {
  fs.mkdirSync(path.join(img, "card"), { recursive: true });
  const itemFiles = {};
  for (const f of fs.readdirSync(items))
    itemFiles[norm(f.replace(/\.png$/, ""))] = path.join(items, f);
  const extra = path.join(__dirname, "icones");
  for (const f of fs.readdirSync(extra))
    itemFiles[f.replace(/\.png$/, "")] = path.join(extra, f);
  const wdir = path.join(items, "../weapons");
  const weaponFiles = {};
  for (const f of fs.readdirSync(wdir))
    weaponFiles[norm(f.replace(/\.png$/, ""))] = path.join(wdir, f);
  const dirs = {};
  for (const d of fs.readdirSync(chars)) dirs[norm(d)] = path.join(chars, d);
  const find = (k, re) => {
    const f = dirs[k] && fs.readdirSync(dirs[k]).find((x) => re.test(x));
    return f && path.join(dirs[k], f);
  };
  const mats = await sheet(
    Object.entries(DB.mats).map(([id, m]) => [id, m.k, itemFiles[m.k]]),
    24,
    80,
    "mats.webp",
  );
  const weapons = await sheet(
    DB.weapons.map((w) => [w.id, w.k, weaponFiles[w.k]]),
    20,
    96,
    "weapons.webp",
  );
  // SO=itens: só as folhas de materiais e de armas, sem mexer nas outras
  if (process.env.SO === "itens") {
    const file = path.join(__dirname, "../icons.js");
    global.window = {};
    require(file);
    fs.writeFileSync(
      file,
      "/* Gerado por tools/build-icons.js. */\nwindow.ICONS = " +
        JSON.stringify({ ...window.ICONS, mats, weapons }) +
        ";\n",
    );
    return;
  }
  const faces = await sheet(
    [
      ...DB.chars.map((c) => [
        c.id,
        c.k,
        find(c.vars ? "travelerm" : c.k, /^UI_AvatarIcon_(?!Side)/),
      ]),
      [10000007, "travelerf", find("travelerf", /^UI_AvatarIcon_(?!Side)/)],
    ],
    12,
    192,
    "chars.webp",
  );
  // peças: 4 flor, 2 pluma, 5 areia, 1 cálice, 3 tiara; posição = id do set e peça
  const adir = path.join(chars, "../artifacts");
  const pieces = {};
  for (const d of fs.readdirSync(adir)) {
    if (!fs.statSync(path.join(adir, d)).isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(adir, d))) {
      const m = f.match(/^UI_RelicIcon_(\d+)_(\d)\.png$/);
      if (m) pieces[m[1] + m[2]] = path.join(adir, d, f);
    }
  }
  const sets = await sheet(
    DB.sets.flatMap((s) =>
      (s.p1 ? [3] : [4, 2, 5, 1, 3]).map((n) => [
        `${s.id}${n}`,
        s.en + n,
        pieces[`${s.id}${n}`],
      ]),
    ),
    20,
    96,
    "sets.webp",
  );
  // posição = id do personagem (e elemento, no Viajante) + "s" ou "e"; o ataque
  // normal é o mesmo para todos que usam a arma
  const normal = {
    SWORD_ONE_HAND: "keqing",
    BOW: "ganyu",
    POLE: "hu_tao",
    CLAYMORE: "noelle",
    CATALYST: "nahida",
  };
  // Skill_S é a Habilidade e Skill_E, o Supremo; em dois Viajantes é o contrário
  const swap = ["travelercryo", "travelerdendro"];
  const both = (id, k) => {
    const pair = [
      find(k, /^Skill_S_.*?(_01)?(_HD)?\.png$/),
      find(k, /^Skill_E_/),
    ];
    if (swap.includes(k)) pair.reverse();
    return [
      [id + "s", k + " habilidade", pair[0]],
      [id + "e", k + " supremo", pair[1]],
    ];
  };
  const skills = await sheet(
    [
      ...Object.entries(normal).map(([w, k]) => [
        w,
        w,
        path.join(items, "../skills", k, "talent_1.png"),
      ]),
      ...DB.chars.flatMap((c) =>
        c.vars
          ? Object.keys(c.vars).flatMap((el) =>
              both(c.id + el, "traveler" + el.toLowerCase()),
            )
          : both(c.id, c.k),
      ),
    ],
    20,
    80,
    "skills.webp",
  );
  fs.mkdirSync(path.join(img, "cons"), { recursive: true });
  const sdir = path.join(items, "../skills");
  const stars = {};
  for (const d of fs.readdirSync(sdir)) stars[norm(d)] = path.join(sdir, d);
  const BROKEN = ["vesna", "vodyanitsa"]; // vieram cortadas no paimon.moe
  let consCount = 0;
  for (const [id, k] of DB.chars.flatMap((c) =>
    c.vars
      ? Object.keys(c.vars).map((el) => [c.id + el, c.k + el.toLowerCase()])
      : [[c.id, c.k]],
  )) {
    // Viajante Cryo e imagens cortadas: do Genshin Optimizer, em que U_01 e U_02 são a C3 e a C5
    const files =
      stars[k] && !BROKEN.includes(k)
        ? [1, 2, 3, 4, 5, 6].map((n) =>
            path.join(stars[k], `constellation_${n}.png`),
          )
        : [
            "S_\\w+_01",
            "S_\\w+_02",
            "U_\\w+_01",
            "S_\\w+_03",
            "U_\\w+_02",
            "S_\\w+_04",
          ].map((n) => find(k, new RegExp(`^UI_Talent_${n}\\.png$`)));
    await sharp({
      create: { width: 480, height: 80, channels: 4, background: "#0000" },
    })
      .composite(
        await Promise.all(
          files.map(async (f, i) => ({
            input: await sharp(f)
              .resize(80, 80, { fit: "contain", background: "#0000" })
              .png()
              .toBuffer(),
            left: i * 80,
            top: 0,
          })),
        ),
      )
      .webp({ quality: 76, alphaQuality: 60, effort: 6 })
      .toFile(path.join(img, "cons", id + ".webp"));
    consCount++;
  }
  console.log("constelações", consCount);
  const card = [];
  for (const c of DB.chars) {
    const f = find(c.k, /^UI_NameCardPic_.*_P\.png$/);
    if (!f) continue;
    card.push(c.id);
    await sharp(f)
      .resize(720)
      .webp({ quality: 72 })
      .toFile(path.join(img, "card", c.id + ".webp"));
  }
  console.log("cartões", card.length, "de", DB.chars.length);
  fs.writeFileSync(
    path.join(__dirname, "../icons.js"),
    "/* Gerado por tools/build-icons.js. */\nwindow.ICONS = " +
      JSON.stringify({ mats, weapons, sets, skills, chars: faces, card }) +
      ";\n",
  );
})();
