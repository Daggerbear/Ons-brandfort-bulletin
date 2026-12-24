// src/games/idle-empire/data.js
// All the numbers and content of Idle Empire: sectors, buildings, research, awards, relic perks.

export const RES = ["food", "water", "wood", "power", "scrap"];
export const RES_ICON = { food: "🌾", water: "💧", wood: "🪵", power: "⚡", scrap: "🔩" };

export const MILESTONES = [10, 25, 50, 100, 150, 200]; // every one doubles that building
export const BASE_OFFLINE_HOURS = 8;
export const CREW_BONUS = 0.06; // each survivor on a building adds this much
export const CREW_CAP = 20; // most survivors on one building
export const HQ_BONUS = 0.04; // each HQ level adds this to that sector
// Dec 22 pacing pass: sectors 3 and 4 cost more, Relics need more earnings, late research takes longer
export const RELIC_BASE = 1e9; // run earnings needed for the first Relic
export const CHARGE_SECONDS = 45;
export const DAILY_GAP_HOURS = 20;

// Pictures from public/games/idle-empire/<id>.png. A building listed here uses its picture;
// remove an id to go back to the drawn version of that building.
export const CUSTOM_SPRITES = ["hq", "farm", "well", "mill", "scrap", "gen", "barracks", "lab", "tower"];

// the four sectors. Each one is its own map with the same nine buildings, but much stronger.
export const SECTORS = [
  { id: 0, name: { en: "Dustwake Camp", af: "Stofspoor-kamp" }, rate: 1, cost: 1, needHq: 0, unlock: {} },
  { id: 1, name: { en: "Rustbelt Yard", af: "Roesgordel-werf" }, rate: 40, cost: 30, needHq: 10, unlock: { food: 4e4, water: 4e4, wood: 6e4, scrap: 2e4 } },
  { id: 2, name: { en: "Frostline Station", af: "Ryplyn-stasie" }, rate: 1800, cost: 1000, needHq: 14, unlock: { food: 1.2e8, water: 1.2e8, wood: 2e8, scrap: 8e7, power: 4e7 } },
  { id: 3, name: { en: "Cinder Forge", af: "Asvuur-smedery" }, rate: 80000, cost: 35000, needHq: 20, unlock: { food: 2.4e11, water: 2.4e11, wood: 4e11, scrap: 1.6e11, power: 8e10 } },
];

// order matters: it is the slot number everywhere. hq = Shelter HQ level needed to build it.
// cost = what level 0 to 1 costs, g = how fast the price grows per level, res = what it makes, rate = per level per second
export const BUILDINGS = [
  { id: 0, key: "hq", hq: 0, g: 1.32, res: null, rate: 0, cost: { food: 30, water: 25, wood: 45, scrap: 12 }, name: { en: "Shelter HQ", af: "Skuilplek-HK" } },
  { id: 1, key: "farm", hq: 1, g: 1.15, res: "food", rate: 0.12, cost: { wood: 8, water: 5 }, name: { en: "Food Farm", af: "Kosplaas" } },
  { id: 2, key: "well", hq: 1, g: 1.15, res: "water", rate: 0.12, cost: { wood: 8, food: 5 }, name: { en: "Water Well", af: "Waterput" } },
  { id: 3, key: "mill", hq: 1, g: 1.15, res: "wood", rate: 0.11, cost: { food: 8, water: 6 }, name: { en: "Wood Mill", af: "Saagmeul" } },
  { id: 4, key: "scrap", hq: 1, g: 1.16, res: "scrap", rate: 0.08, cost: { wood: 30, food: 20 }, name: { en: "Scrapyard", af: "Skrootwerf" } },
  { id: 5, key: "gen", hq: 2, g: 1.16, res: "power", rate: 0.06, cost: { scrap: 25, wood: 50 }, name: { en: "Generator", af: "Kragopwekker" } },
  { id: 6, key: "barracks", hq: 2, g: 1.22, res: null, rate: 0, cost: { food: 60, water: 40, wood: 40 }, name: { en: "Barracks", af: "Barakke" } },
  { id: 7, key: "lab", hq: 3, g: 1.24, res: null, rate: 0, cost: { scrap: 60, power: 25, wood: 80 }, name: { en: "Research Lab", af: "Navorsingslab" } },
  { id: 8, key: "tower", hq: 4, g: 1.24, res: null, rate: 0, cost: { scrap: 90, wood: 100, power: 40 }, name: { en: "Watchtower", af: "Wagtoring" } },
];
export const START_LV = [1, 1, 1, 1, 0, 0, 0, 0, 0]; // what sector 1 starts with
export const CREW_BUILDINGS = BUILDINGS.filter((b) => b.res).map((b) => b.id);

export const TAP_COST = (lvl) => ({ wood: Math.floor(40 * Math.pow(2.3, lvl)), scrap: Math.floor(20 * Math.pow(2.3, lvl)) });

// research. lab = total Research Lab levels needed, time = seconds (real time, runs while you are away).
// fx: prod {res: x}, all (+x), tap (+x), crew (+x per survivor), cost (cheaper), drone (sooner), shelter (storms gentler), offline (+hours)
export const TECHS = [
  { id: "irrigation", lab: 1, time: 45, cost: { water: 90, wood: 90 }, fx: { prod: { food: 1.5 } } },
  { id: "deepwells", lab: 1, time: 45, cost: { food: 90, wood: 90 }, fx: { prod: { water: 1.5 } } },
  { id: "sharpsaws", lab: 1, time: 90, cost: { food: 150, water: 150 }, fx: { prod: { wood: 1.5 } } },
  { id: "salvage", lab: 2, time: 90, cost: { wood: 300, water: 200 }, fx: { prod: { scrap: 1.5 } } },
  { id: "coils", lab: 2, time: 120, cost: { scrap: 200, wood: 400 }, fx: { prod: { power: 1.5 } } },
  { id: "maps", lab: 3, time: 180, cost: { food: 600, wood: 600 }, fx: { tap: 1 } },
  { id: "rations", lab: 4, time: 300, cost: { food: 2500, water: 2500 }, fx: { crew: 0.04 } },
  { id: "bulk", lab: 6, time: 600, cost: { scrap: 6000, wood: 8000 }, fx: { cost: 0.05 } },
  { id: "relay", lab: 8, time: 900, cost: { scrap: 2e4, power: 6000 }, fx: { drone: 0.25 } },
  { id: "shutters", lab: 10, time: 1200, cost: { wood: 8e4, scrap: 3e4 }, fx: { shelter: 1 } },
  { id: "cold", lab: 12, time: 1800, cost: { food: 2e5, water: 2e5 }, fx: { offline: 4 } },
  { id: "overclock", lab: 16, time: 7200, cost: { power: 4e5, scrap: 3e5 }, fx: { all: 0.25 } },
  { id: "hydro", lab: 20, time: 21600, cost: { water: 3e6, food: 3e6, power: 1e6 }, fx: { prod: { food: 2, water: 2 } } },
  { id: "reactor", lab: 25, time: 43200, cost: { power: 5e7, scrap: 5e7, wood: 5e7 }, fx: { all: 0.5 } },
  { id: "archive", lab: 30, time: 86400, cost: { food: 5e8, water: 5e8, scrap: 3e8 }, fx: { offline: 8 } },
  { id: "automata", lab: 35, time: 172800, cost: { power: 5e9, scrap: 5e9, wood: 5e9 }, fx: { cost: 0.1 } },
];

// the outpost grows in rank as you earn. at = lifetime resources earned
export const RANKS = [
  { at: 0, name: { en: "Ember Camp", af: "Kampvuur" } },
  { at: 2e3, name: { en: "Outpost", af: "Buitepos" } },
  { at: 1e5, name: { en: "Settlement", af: "Nedersetting" } },
  { at: 1e7, name: { en: "Stronghold", af: "Vesting" } },
  { at: 1e9, name: { en: "Bastion", af: "Bolwerk" } },
  { at: 1e11, name: { en: "Citadel", af: "Sitadel" } },
  { at: 1e13, name: { en: "Dominion", af: "Heerskappy" } },
  { at: 1e15, name: { en: "Ascendancy", af: "Opgang" } },
];
export function rankOf(earned) {
  let r = 0;
  RANKS.forEach((x, i) => {
    if (earned >= x.at) r = i;
  });
  return r;
}

// awards: each one gives +2% to everything
const allLv = (s) => s.sec.flatMap((x) => x.lv);
const totalLv = (s) => allLv(s).reduce((a, b) => a + b, 0);
const maxLv = (s) => Math.max(...allLv(s));
const hqMax = (s) => Math.max(...s.sec.map((x) => x.lv[0]));
const techCount = (s) => Object.keys(s.techs).length;
export const AWARDS = [
  { id: "lv10", test: (s) => maxLv(s) >= 10 },
  { id: "lv25", test: (s) => maxLv(s) >= 25 },
  { id: "lv50", test: (s) => maxLv(s) >= 50 },
  { id: "lv100", test: (s) => maxLv(s) >= 100 },
  { id: "tot50", test: (s) => totalLv(s) >= 50 },
  { id: "tot200", test: (s) => totalLv(s) >= 200 },
  { id: "tot1000", test: (s) => totalLv(s) >= 1000 },
  { id: "hq5", test: (s) => hqMax(s) >= 5 },
  { id: "hq10", test: (s) => hqMax(s) >= 10 },
  { id: "hq25", test: (s) => hqMax(s) >= 25 },
  { id: "all9", test: (s) => s.sec.some((x) => x.lv.every((n) => n > 0)) },
  { id: "e4", test: (s) => s.totalEarned >= 1e4 },
  { id: "e7", test: (s) => s.totalEarned >= 1e7 },
  { id: "e10", test: (s) => s.totalEarned >= 1e10 },
  { id: "e13", test: (s) => s.totalEarned >= 1e13 },
  { id: "t100", test: (s) => s.taps >= 100 },
  { id: "t1000", test: (s) => s.taps >= 1000 },
  { id: "t10000", test: (s) => s.taps >= 10000 },
  { id: "d1", test: (s) => s.drones >= 1 },
  { id: "d10", test: (s) => s.drones >= 10 },
  { id: "d50", test: (s) => s.drones >= 50 },
  { id: "r1", test: (s) => s.raids >= 1 },
  { id: "r10", test: (s) => s.raids >= 10 },
  { id: "r50", test: (s) => s.raids >= 50 },
  { id: "k1", test: (s) => techCount(s) >= 1 },
  { id: "k8", test: (s) => techCount(s) >= 8 },
  { id: "k16", test: (s) => techCount(s) >= TECHS.length },
  { id: "s2", test: (s) => s.unlocked >= 2 },
  { id: "s3", test: (s) => s.unlocked >= 3 },
  { id: "s4", test: (s) => s.unlocked >= 4 },
  { id: "p1", test: (s) => s.prestiges >= 1 },
  { id: "p5", test: (s) => s.prestiges >= 5 },
  { id: "c10", test: (s) => s.charges >= 10 },
  { id: "day7", test: (s) => s.daily.streak >= 7 },
];

// the Relic shop: spend Relic Points, kept forever
export const PERKS = [
  { id: "head", max: 5, cost: [1, 2, 3, 5, 8] }, // start each run with supplies
  { id: "sleep", max: 5, cost: [1, 2, 3, 4, 6] }, // +2h offline each
  { id: "drone", max: 3, cost: [2, 4, 8] }, // supply drone sooner and bigger
  { id: "hands", max: 5, cost: [1, 2, 3, 5, 8] }, // +25% tap each
  { id: "cheap", max: 5, cost: [2, 3, 5, 8, 12] }, // everything 3% cheaper each
  { id: "gen", max: 1, cost: [3] }, // sandstorms are shorter and gentler
];
export const HEAD_START = [200, 2e3, 2e4, 2e5, 2e6]; // of food, water and wood
