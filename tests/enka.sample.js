/*
 * Resposta de exemplo no formato documentado do Enka, montada a partir da ficha
 * real da Navia (os mesmos valores dos testes de status). Não é de ninguém.
 * A ficha não mostra os rolls: aqui vai uma combinação que dá cada valor e o
 * total do jogo. A tabela foi conferida com fichas reais do Enka (erro zero).
 */
const EK = require("../enka.js");
const DB = require("../data.js");
const P = {
  hp: "HP",
  hp_: "HP_PERCENT",
  atk: "ATTACK",
  atk_: "ATTACK_PERCENT",
  def: "DEFENSE",
  def_: "DEFENSE_PERCENT",
  eleMas: "ELEMENT_MASTERY",
  enerRech_: "CHARGE_EFFICIENCY",
  critRate_: "CRITICAL",
  critDMG_: "CRITICAL_HURT",
  geo_dmg_: "ROCK_ADD_HURT",
};
const set = DB.sets.find(
  (s) => s.en === "Nighttime Whispers in the Echoing Woods",
).id;
const id = (k, q) =>
  +Object.keys(EK.rolls).find(
    (i) => EK.rolls[i][0] === k && EK.rolls[i][2] === q,
  );
const piece = (no, main, value, ...subs) => ({
  itemId: 1,
  reliquary: {
    level: 21,
    mainPropId: 1,
    appendPropIdList: subs.flatMap(([k, , ...q]) => q.map((x) => id(k, x))),
  },
  flat: {
    rankLevel: 5,
    itemType: "ITEM_RELIQUARY",
    icon: `UI_RelicIcon_${set}_${no}`,
    reliquaryMainstat: {
      mainPropId: "FIGHT_PROP_" + P[main],
      statValue: value,
    },
    reliquarySubstats: subs.map(([k, v]) => ({
      appendPropId: "FIGHT_PROP_" + P[k],
      statValue: v,
    })),
  },
});
module.exports = {
  playerInfo: { nickname: "x", level: 60, worldLevel: 9 },
  ttl: 60,
  avatarInfoList: [
    {
      avatarId: 10000091,
      propMap: {
        1002: { type: 1002, val: "6" },
        4001: { type: 4001, val: "90" },
      },
      skillDepotId: 9101,
      skillLevelMap: { 10911: 10, 10912: 10, 10915: 9 },
      fightPropMap: {
        2000: 18609,
        2001: 2205,
        2002: 930,
        28: 61,
        20: 0.978,
        22: 1.91,
        23: 1.35,
        26: 0,
        30: 0,
        40: 0,
        41: 0,
        42: 0,
        43: 0,
        44: 0,
        45: 0.466,
        46: 0,
      },
      equipList: [
        piece(
          4,
          "hp",
          4780,
          ["critRate_", 11.3, 1, 1, 0.9],
          ["critDMG_", 21, 1, 0.9, 0.8],
          ["eleMas", 19, 0.8],
          ["def", 19, 0.8],
        ),
        piece(
          2,
          "atk",
          311,
          ["hp_", 4.7, 0.8],
          ["enerRech_", 10.4, 0.8, 0.8],
          ["critRate_", 8.9, 0.8, 0.8, 0.7],
          ["critDMG_", 13.2, 1, 0.7],
        ),
        piece(
          5,
          "atk_",
          46.6,
          ["critRate_", 10.5, 0.9, 0.9, 0.9],
          ["critDMG_", 28, 1, 1, 0.8, 0.8],
          ["def", 16, 0.7],
          ["hp_", 4.7, 0.8],
        ),
        piece(
          1,
          "geo_dmg_",
          46.6,
          ["def", 44, 1, 0.9],
          ["critDMG_", 19.4, 0.8, 0.8, 0.9],
          ["enerRech_", 6.5, 1],
          ["critRate_", 8.9, 0.8, 0.8, 0.7],
        ),
        piece(
          3,
          "critRate_",
          31.1,
          ["def_", 7.3, 1],
          ["enerRech_", 18.1, 1, 0.9, 0.9],
          ["eleMas", 42, 0.9, 0.9],
          ["critDMG_", 21, 1, 0.9, 0.8],
        ),
        {
          itemId: 12512,
          weapon: { level: 90, promoteLevel: 6, affixMap: { 112512: 0 } },
          flat: { rankLevel: 5, itemType: "ITEM_WEAPON" },
        },
      ],
    },
    {
      avatarId: 10000007,
      propMap: { 1002: { val: "5" }, 4001: { val: "80" } },
      skillDepotId: 705,
      talentIdList: [1, 2, 3],
      skillLevelMap: { 100554: 1, 10127: 6, 10128: 8 },
      equipList: [
        { itemId: 11101, weapon: { level: 1 }, flat: { rankLevel: 1 } },
      ],
    },
  ],
};
