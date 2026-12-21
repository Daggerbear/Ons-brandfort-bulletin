// src/games/glitch-guard/data.js
// All the numbers of Glitch Guard live here. First-guess balance: tweak freely.

export const W = 720;
export const H = 1280;
export const TILE = 80;
export const COLS = 9;
export const ROWS = 12;
export const MAP_Y = 120; // map starts below the top bar
export const PANEL_Y = MAP_Y + ROWS * TILE; // 1080: bottom panel starts here

export const TOWER_ORDER = ["pulse", "frost", "mortar", "arc", "sniper", "venom", "amp"];

// unlockAfter = how many stages must be cleared before the tower can be built
// up = coin cost of upgrade 1->2, 2->3, 3->4
export const TOWERS = {
  pulse: {
    color: 0x22d3ee, cost: 50, up: [60, 110, 190], unlockAfter: 0,
    lv: [
      { dmg: 8, rate: 3, range: 2.4 },
      { dmg: 12, rate: 3.5, range: 2.5 },
      { dmg: 18, rate: 4, range: 2.6 },
      { dmg: 28, rate: 5, range: 2.8 },
    ],
  },
  frost: {
    color: 0x93c5fd, cost: 70, up: [70, 120, 200], unlockAfter: 0,
    lv: [
      { dmg: 2, rate: 1.4, range: 2.2, slow: 0.35, hits: 2, dur: 1.6 },
      { dmg: 3, rate: 1.4, range: 2.3, slow: 0.45, hits: 3, dur: 1.8 },
      { dmg: 4, rate: 1.5, range: 2.4, slow: 0.55, hits: 4, dur: 2 },
      { dmg: 6, rate: 1.6, range: 2.6, slow: 0.65, hits: 5, dur: 2.2 },
    ],
  },
  mortar: {
    color: 0xfb923c, cost: 90, up: [90, 150, 240], unlockAfter: 1,
    lv: [
      { dmg: 30, rate: 0.7, range: 3, splash: 1.0 },
      { dmg: 48, rate: 0.75, range: 3.2, splash: 1.1 },
      { dmg: 72, rate: 0.8, range: 3.4, splash: 1.25 },
      { dmg: 110, rate: 0.9, range: 3.6, splash: 1.4 },
    ],
  },
  arc: {
    color: 0xe879f9, cost: 100, up: [100, 160, 250], unlockAfter: 2,
    lv: [
      { dmg: 14, rate: 1.2, range: 2.5, chain: 3 },
      { dmg: 20, rate: 1.3, range: 2.6, chain: 4 },
      { dmg: 28, rate: 1.4, range: 2.7, chain: 5 },
      { dmg: 40, rate: 1.6, range: 2.9, chain: 6 },
    ],
  },
  sniper: {
    color: 0xfacc15, cost: 120, up: [120, 190, 300], unlockAfter: 3,
    lv: [
      { dmg: 90, rate: 0.45, range: 5 },
      { dmg: 150, rate: 0.5, range: 5.5 },
      { dmg: 250, rate: 0.55, range: 6 },
      { dmg: 420, rate: 0.6, range: 7 },
    ],
  },
  venom: {
    color: 0xa3e635, cost: 110, up: [100, 170, 260], unlockAfter: 24,
    lv: [
      { dmg: 12, rate: 1.1, range: 2.4, hits: 1, dur: 4 },
      { dmg: 20, rate: 1.2, range: 2.5, hits: 1, dur: 4 },
      { dmg: 32, rate: 1.3, range: 2.6, hits: 2, dur: 4.5 },
      { dmg: 50, rate: 1.4, range: 2.8, hits: 3, dur: 5 },
    ],
  },
  amp: {
    color: 0xfda4af, cost: 130, up: [110, 170, 260], unlockAfter: 36,
    lv: [
      { dmg: 0, rate: 0, range: 2.2, boost: 0.15 },
      { dmg: 0, rate: 0, range: 2.4, boost: 0.22 },
      { dmg: 0, rate: 0, range: 2.6, boost: 0.3 },
      { dmg: 0, rate: 0, range: 2.8, boost: 0.4 },
    ],
  },
};

// At level 3 a tower picks a branch (a or b). The branch decides its level 3 and 4 stats.
export const BRANCHES = {
  pulse: {
    a: { lv: [{ dmg: 12, rate: 8, range: 2.6 }, { dmg: 18, rate: 11, range: 2.8 }] },
    b: { lv: [{ dmg: 22, rate: 3.4, range: 3.1, multi: 2 }, { dmg: 34, rate: 4, range: 3.5, multi: 3 }] },
  },
  frost: {
    a: { lv: [{ dmg: 4, rate: 1.5, range: 2.4, slow: 0.72, hits: 4, dur: 2.6 }, { dmg: 6, rate: 1.6, range: 2.6, slow: 0.85, hits: 6, dur: 3 }] },
    b: { lv: [{ dmg: 22, rate: 1.6, range: 2.4, slow: 0.45, hits: 3, dur: 2 }, { dmg: 48, rate: 1.8, range: 2.6, slow: 0.5, hits: 5, dur: 2.2 }] },
  },
  mortar: {
    a: { lv: [{ dmg: 170, rate: 0.6, range: 3.8, splash: 1.0 }, { dmg: 320, rate: 0.65, range: 4.2, splash: 1.15 }] },
    b: { lv: [{ dmg: 62, rate: 1.1, range: 3.2, splash: 1.8 }, { dmg: 92, rate: 1.3, range: 3.4, splash: 2.3 }] },
  },
  arc: {
    a: { lv: [{ dmg: 30, rate: 1.4, range: 2.8, chain: 8, falloff: 0.92 }, { dmg: 42, rate: 1.6, range: 3.0, chain: 12, falloff: 0.93 }] },
    b: { lv: [{ dmg: 80, rate: 1.0, range: 2.8, chain: 3, falloff: 0.75 }, { dmg: 130, rate: 1.1, range: 3.0, chain: 4, falloff: 0.8 }] },
  },
  sniper: {
    a: { lv: [{ dmg: 230, rate: 0.5, range: 6, exec: 0.2 }, { dmg: 380, rate: 0.55, range: 7, exec: 0.3 }] },
    b: { lv: [{ dmg: 200, rate: 0.8, range: 6 }, { dmg: 300, rate: 1.1, range: 7 }] },
  },
  venom: {
    a: { lv: [{ dmg: 40, rate: 1.3, range: 2.6, hits: 3, dur: 5, spread: 1.6 }, { dmg: 68, rate: 1.4, range: 2.8, hits: 4, dur: 6, spread: 2.0 }] },
    b: { lv: [{ dmg: 45, rate: 1.3, range: 2.6, hits: 2, dur: 5, pslow: 0.3 }, { dmg: 80, rate: 1.5, range: 2.8, hits: 3, dur: 6, pslow: 0.45 }] },
  },
  amp: {
    a: { lv: [{ dmg: 0, rate: 0, range: 2.4, boost: 0.45 }, { dmg: 0, rate: 0, range: 2.6, boost: 0.65 }] },
    b: { lv: [{ dmg: 0, rate: 0, range: 3.6, boost: 0.3, rateBoost: 0.15 }, { dmg: 0, rate: 0, range: 4.4, boost: 0.38, rateBoost: 0.25 }] },
  },
};

export function levelStat(type, lv, br) {
  if (lv >= 3 && br && BRANCHES[type]) return BRANCHES[type][br].lv[lv - 3];
  return TOWERS[type].lv[lv - 1];
}

// leak = lives lost when it reaches the base. speed in px per second.
export const ENEMIES = {
  crawler: { hp: 40, speed: 62, reward: 4, leak: 1, r: 15, color: 0x4ade80 },
  runner: { hp: 24, speed: 125, reward: 3, leak: 1, r: 12, color: 0xfde047 },
  swarm: { hp: 13, speed: 85, reward: 1, leak: 1, r: 9, color: 0xf472b6 },
  brute: { hp: 240, speed: 40, reward: 14, leak: 3, r: 25, color: 0xf87171 },
  shielded: { hp: 100, speed: 56, reward: 10, leak: 2, r: 17, color: 0x60a5fa, armor: 4 },
  splitter: { hp: 90, speed: 56, reward: 8, leak: 1, r: 18, color: 0xc084fc, split: 2 },
  healer: { hp: 70, speed: 58, reward: 12, leak: 1, r: 16, color: 0x2dd4bf, heal: 0.025 },
  ironclad: { hp: 260, speed: 44, reward: 18, leak: 3, r: 22, color: 0x9ca3af, armor: 14 },
  sprinter: { hp: 20, speed: 200, reward: 4, leak: 1, r: 11, color: 0x67e8f9 },
  regen: { hp: 130, speed: 58, reward: 11, leak: 1, r: 17, color: 0x86efac, regen: 0.03 },
  boss: { hp: 3500, speed: 30, reward: 200, leak: 10, r: 40, color: 0xf0abfc, armor: 8, slowResist: 0.6 },
};

// path = corner points as [col,row]. spots = fixed build spots [col,row].
export const STAGES = [
  {
    id: "s1", waves: 8, start: 150, enemies: ["crawler", "runner"],
    path: [[0, 1], [7, 1], [7, 4], [1, 4], [1, 7], [7, 7], [7, 10], [2, 10], [2, 11]],
    spots: [[2, 2], [4, 2], [6, 2], [3, 3], [5, 3], [8, 3], [3, 5], [5, 5], [2, 6], [4, 6], [6, 6], [8, 5], [2, 8], [4, 8], [6, 8], [4, 11]],
  },
  {
    id: "s2", waves: 10, start: 170, enemies: ["crawler", "runner", "swarm"],
    path: [[1, 0], [1, 3], [7, 3], [7, 6], [1, 6], [1, 9], [7, 9], [7, 11]],
    spots: [[0, 2], [2, 2], [4, 2], [6, 2], [3, 4], [5, 4], [8, 4], [0, 5], [2, 5], [4, 5], [6, 5], [3, 7], [5, 7], [8, 7], [0, 8], [2, 8], [4, 8], [6, 8], [3, 10], [5, 10]],
  },
  {
    id: "s3", waves: 12, start: 190, enemies: ["crawler", "runner", "swarm", "brute"],
    path: [[0, 2], [8, 2], [8, 9], [1, 9], [1, 4], [6, 4], [6, 7], [3, 7]],
    spots: [[2, 1], [5, 1], [7, 1], [2, 3], [4, 3], [7, 3], [0, 5], [2, 5], [4, 5], [5, 6], [7, 5], [7, 6], [3, 8], [5, 8], [7, 8], [0, 8], [2, 10], [5, 10]],
  },
  {
    id: "s4", waves: 14, start: 210, enemies: ["crawler", "runner", "swarm", "brute", "shielded"],
    path: [[0, 1], [8, 1], [8, 3], [0, 3], [0, 5], [8, 5], [8, 7], [0, 7], [0, 9], [8, 9], [8, 11]],
    spots: [[3, 0], [6, 0], [2, 2], [4, 2], [6, 2], [2, 4], [4, 4], [6, 4], [2, 6], [4, 6], [6, 6], [2, 8], [4, 8], [6, 8], [2, 10], [6, 10]],
  },
  {
    id: "s5", waves: 16, start: 230, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter"],
    path: [[0, 0], [0, 10], [8, 10], [8, 1], [4, 1], [4, 7]],
    spots: [[1, 3], [1, 7], [3, 3], [3, 6], [5, 3], [5, 6], [3, 9], [5, 9], [7, 3], [7, 6], [7, 9], [1, 1], [6, 0], [2, 8], [6, 2], [7, 11], [2, 5], [6, 4], [6, 8], [2, 2]],
  },
  {
    id: "s6", waves: 20, start: 260, boss: true, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter"],
    path: [[0, 2], [6, 2], [6, 5], [2, 5], [2, 8], [8, 8], [8, 10], [3, 10], [3, 11]],
    spots: [[2, 1], [5, 1], [1, 3], [3, 3], [4, 4], [7, 3], [7, 5], [1, 6], [4, 6], [6, 6], [3, 7], [5, 7], [7, 7], [1, 9], [4, 9], [6, 9], [5, 11], [7, 9]],
  },
  {
    id: "s7", waves: 20, start: 340, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[8, 0], [8, 2], [1, 2], [1, 5], [7, 5], [7, 8], [1, 8], [1, 10], [5, 10], [5, 11]],
    spots: [[2, 3], [4, 3], [6, 3], [3, 4], [5, 4], [2, 6], [4, 6], [6, 6], [3, 7], [5, 7], [8, 6], [2, 9], [4, 9], [6, 9], [3, 1], [5, 1], [0, 4], [0, 9], [6, 11], [3, 11]],
  },
  {
    id: "s8", waves: 22, start: 360, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[0, 2], [6, 2], [6, 9], [2, 9], [2, 4], [4, 4], [4, 11]],
    spots: [[1, 3], [3, 3], [5, 3], [7, 3], [3, 5], [5, 5], [1, 6], [3, 7], [5, 8], [7, 6], [7, 9], [8, 4], [1, 9], [3, 10], [5, 10], [3, 1], [5, 1]],
  },
  {
    id: "s9", waves: 24, start: 380, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[0, 1], [8, 1], [8, 10], [0, 10], [0, 3], [6, 3], [6, 8], [2, 8]],
    spots: [[2, 2], [4, 2], [6, 2], [1, 5], [3, 4], [5, 4], [3, 6], [5, 6], [7, 4], [7, 7], [2, 9], [4, 9], [6, 9], [2, 0], [6, 0], [2, 11], [6, 11], [1, 7]],
  },
  {
    id: "s10", waves: 26, start: 400, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[1, 0], [1, 10], [3, 10], [3, 1], [5, 1], [5, 10], [7, 10], [7, 0]],
    spots: [[2, 2], [2, 5], [2, 8], [4, 3], [4, 6], [4, 9], [6, 2], [6, 5], [6, 8], [0, 4], [0, 8], [8, 3], [8, 7], [2, 0], [4, 0], [2, 11], [6, 11], [4, 10]],
  },
  {
    id: "s11", waves: 28, start: 560, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[0, 1], [2, 1], [2, 3], [4, 3], [4, 5], [6, 5], [6, 7], [8, 7], [8, 11]],
    spots: [[3, 1], [3, 2], [5, 3], [5, 4], [7, 5], [7, 6], [8, 5], [1, 2], [1, 3], [3, 4], [3, 5], [5, 6], [5, 7], [7, 8], [7, 9], [7, 10], [1, 0], [0, 3]],
  },
  {
    id: "s12", waves: 30, start: 520, boss: true, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[4, 0], [4, 2], [1, 2], [1, 9], [7, 9], [7, 4], [3, 4]],
    spots: [[2, 3], [2, 5], [2, 7], [3, 6], [4, 6], [5, 6], [4, 5], [5, 5], [6, 5], [6, 7], [6, 8], [4, 8], [2, 8], [0, 4], [0, 7], [8, 6], [8, 8], [3, 10], [5, 10], [2, 1], [3, 1], [5, 1], [6, 3]],
  },
  {
    id: "s13", waves: 24, start: 585, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[2, 0], [2, 1], [8, 1], [8, 9], [6, 9], [6, 11], [4, 11], [4, 7], [3, 7], [3, 4], [0, 4], [0, 11]],
    spots: [[4, 0], [1, 2], [3, 2], [6, 2], [2, 3], [4, 3], [7, 3], [2, 5], [4, 5], [1, 6], [2, 7], [5, 7], [7, 7], [1, 8], [3, 8], [6, 8], [5, 9], [3, 10], [7, 10], [1, 11]],
  },
  {
    id: "s14", waves: 24, start: 610, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[0, 3], [2, 3], [2, 2], [5, 2], [5, 3], [8, 3], [8, 6], [7, 6], [7, 9], [8, 9], [8, 11], [5, 11], [5, 9], [0, 9], [0, 11]],
    spots: [[2, 1], [4, 1], [1, 2], [6, 2], [8, 2], [3, 3], [0, 4], [2, 4], [4, 4], [7, 4], [6, 5], [8, 7], [1, 8], [3, 8], [6, 8], [2, 10], [4, 10], [6, 10], [1, 11]],
  },
  {
    id: "s15", waves: 26, start: 635, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[6, 0], [6, 9], [8, 9], [8, 11], [3, 11], [3, 10], [1, 10], [1, 9], [0, 9], [0, 6], [1, 6], [1, 3], [0, 3], [0, 2]],
    spots: [[1, 2], [5, 2], [7, 2], [2, 3], [5, 4], [7, 4], [0, 5], [2, 5], [5, 6], [2, 7], [7, 7], [1, 8], [8, 8], [2, 9], [5, 9], [0, 10], [4, 10], [6, 10], [1, 11]],
  },
  {
    id: "s16", waves: 26, start: 660, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[4, 0], [4, 1], [0, 1], [0, 4], [1, 4], [1, 11], [3, 11], [3, 5], [8, 5], [8, 8], [6, 8], [6, 11]],
    spots: [[2, 0], [1, 2], [3, 2], [2, 3], [3, 4], [0, 5], [2, 6], [5, 6], [7, 6], [0, 7], [4, 7], [6, 7], [5, 8], [0, 9], [2, 9], [4, 9], [7, 9], [5, 10], [4, 11]],
  },
  {
    id: "s17", waves: 28, start: 685, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[7, 0], [7, 1], [8, 1], [8, 11], [6, 11], [6, 10], [5, 10], [5, 0], [3, 0], [3, 11]],
    spots: [[6, 0], [2, 1], [4, 2], [6, 2], [2, 3], [7, 3], [4, 4], [6, 4], [2, 5], [7, 5], [4, 6], [6, 6], [2, 7], [7, 7], [4, 8], [6, 8], [7, 9], [4, 10], [5, 11]],
  },
  {
    id: "s18", waves: 30, start: 710, boss: true, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[1, 0], [1, 1], [8, 1], [8, 4], [7, 4], [7, 10], [5, 10], [5, 11], [3, 11], [3, 9], [0, 9], [0, 7], [2, 7]],
    spots: [[3, 0], [5, 0], [7, 0], [2, 2], [4, 2], [7, 2], [6, 3], [6, 5], [8, 5], [0, 6], [8, 7], [2, 8], [6, 8], [5, 9], [8, 9], [1, 10], [4, 10], [2, 11], [6, 11]],
  },
  {
    id: "s19", waves: 28, start: 735, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[6, 0], [6, 1], [8, 1], [8, 11], [4, 11], [4, 10], [3, 10], [3, 8], [0, 8], [0, 11], [2, 11]],
    spots: [[8, 0], [5, 1], [7, 2], [7, 4], [7, 6], [1, 7], [3, 7], [1, 9], [4, 9], [7, 9], [2, 10], [6, 10], [3, 11]],
  },
  {
    id: "s20", waves: 28, start: 760, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[6, 0], [6, 7], [8, 7], [8, 10], [2, 10], [2, 4], [0, 4], [0, 11]],
    spots: [[5, 2], [7, 2], [1, 3], [5, 4], [3, 5], [7, 5], [1, 6], [5, 6], [8, 6], [1, 8], [3, 8], [5, 8], [7, 8], [4, 9], [6, 9], [1, 10], [2, 11], [4, 11], [6, 11]],
  },
  {
    id: "s21", waves: 30, start: 785, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[4, 0], [4, 3], [5, 3], [5, 5], [0, 5], [0, 11], [2, 11], [2, 10], [3, 10], [3, 7], [8, 7], [8, 8]],
    spots: [[3, 0], [5, 0], [3, 2], [5, 2], [6, 3], [1, 4], [3, 4], [2, 6], [4, 6], [6, 6], [8, 6], [1, 7], [2, 8], [4, 8], [6, 8], [1, 9], [7, 9], [4, 10], [3, 11]],
  },
  {
    id: "s22", waves: 30, start: 810, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[7, 0], [7, 4], [8, 4], [8, 7], [5, 7], [5, 9], [0, 9], [0, 11], [7, 11]],
    spots: [[6, 0], [8, 0], [6, 2], [8, 2], [6, 4], [7, 5], [6, 6], [4, 7], [1, 8], [3, 8], [7, 8], [6, 9], [2, 10], [4, 10], [7, 10], [8, 11]],
  },
  {
    id: "s23", waves: 32, start: 835, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[3, 0], [3, 9], [1, 9], [1, 11], [6, 11], [6, 3], [8, 3], [8, 11]],
    spots: [[2, 2], [4, 2], [7, 2], [5, 3], [2, 4], [4, 4], [5, 5], [7, 5], [4, 6], [2, 7], [5, 7], [7, 7], [1, 8], [4, 9], [7, 9], [0, 10], [3, 10], [5, 10], [7, 11]],
  },
  {
    id: "s24", waves: 34, start: 860, boss: true, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[0, 5], [3, 5], [3, 6], [8, 6], [8, 11], [4, 11], [4, 8], [1, 8], [1, 9], [0, 9], [0, 11], [2, 11]],
    spots: [[0, 4], [2, 4], [4, 5], [6, 5], [8, 5], [1, 6], [0, 7], [2, 7], [4, 7], [6, 7], [7, 8], [3, 9], [5, 9], [2, 10], [6, 10], [3, 11]],
  },
  {
    id: "s25", waves: 30, start: 885, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[0, 7], [8, 7], [8, 11], [5, 11], [5, 10], [4, 10], [4, 9], [0, 9], [0, 11], [3, 11]],
    spots: [[0, 6], [2, 6], [4, 6], [6, 6], [8, 6], [0, 8], [2, 8], [4, 8], [7, 8], [6, 9], [2, 10], [7, 10], [4, 11]],
  },
  {
    id: "s26", waves: 30, start: 910, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[0, 3], [1, 3], [1, 2], [3, 2], [3, 5], [8, 5], [8, 9], [2, 9], [2, 11], [0, 11]],
    spots: [[1, 1], [3, 1], [0, 2], [4, 3], [0, 4], [2, 4], [5, 4], [7, 4], [2, 6], [4, 6], [6, 6], [7, 7], [3, 8], [6, 8], [1, 9], [0, 10], [3, 10], [5, 10], [7, 10]],
  },
  {
    id: "s27", waves: 32, start: 935, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[0, 6], [1, 6], [1, 3], [3, 3], [3, 0], [5, 0], [5, 4], [8, 4], [8, 9], [4, 9], [4, 10]],
    spots: [[6, 0], [2, 1], [1, 2], [4, 2], [6, 2], [7, 3], [0, 4], [3, 4], [2, 5], [4, 5], [6, 5], [7, 6], [1, 7], [4, 8], [6, 8], [3, 9], [6, 10], [8, 10], [5, 11]],
  },
  {
    id: "s28", waves: 32, start: 960, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[2, 0], [2, 3], [0, 3], [0, 11], [5, 11], [5, 9], [8, 9], [8, 11]],
    spots: [[1, 0], [3, 0], [1, 2], [3, 2], [1, 4], [3, 4], [1, 6], [4, 8], [6, 8], [8, 8], [1, 9], [2, 10], [4, 10], [6, 10], [7, 11]],
  },
  {
    id: "s29", waves: 34, start: 985, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[0, 4], [5, 4], [5, 7], [8, 7], [8, 11], [4, 11], [4, 8], [3, 8], [3, 6], [1, 6], [1, 8], [0, 8], [0, 11]],
    spots: [[0, 3], [2, 3], [4, 3], [6, 3], [1, 5], [3, 5], [6, 5], [0, 6], [4, 6], [7, 6], [2, 8], [5, 8], [1, 9], [3, 9], [7, 9], [6, 10], [1, 11], [3, 11]],
  },
  {
    id: "s30", waves: 36, start: 1010, boss: true, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[3, 0], [3, 3], [7, 3], [7, 11], [2, 11], [2, 8], [5, 8], [5, 6]],
    spots: [[2, 2], [4, 2], [6, 2], [3, 4], [5, 4], [8, 4], [6, 5], [4, 6], [8, 6], [3, 7], [6, 7], [8, 8], [1, 9], [4, 9], [6, 9], [3, 10], [5, 10], [8, 10], [1, 11]],
  },
  {
    id: "s31", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter"],
    path: [[6, 0], [6, 2], [8, 2], [8, 5], [4, 5], [4, 0], [2, 0], [2, 3], [0, 3], [0, 11]],
    spots: [[5, 0], [7, 0], [1, 1], [8, 1], [0, 2], [3, 2], [5, 2], [6, 3], [2, 4], [5, 4], [7, 4], [1, 5], [3, 5], [5, 6], [7, 6], [1, 7], [1, 9], [1, 11]],
  },
  {
    id: "s32", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter"],
    path: [[7, 0], [7, 1], [2, 1], [2, 2], [0, 2], [0, 5], [2, 5], [2, 7], [8, 7], [8, 9], [7, 9], [7, 11], [4, 11]],
    spots: [[2, 0], [5, 0], [1, 1], [8, 1], [3, 2], [5, 2], [7, 2], [1, 3], [2, 4], [1, 6], [3, 6], [5, 6], [7, 6], [3, 8], [5, 8], [7, 8], [6, 9], [5, 10], [8, 10]],
  },
  {
    id: "s33", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter"],
    path: [[3, 0], [3, 3], [0, 3], [0, 11], [2, 11], [2, 10], [6, 10], [6, 9], [8, 9], [8, 7], [6, 7], [6, 6]],
    spots: [[4, 0], [2, 1], [1, 2], [4, 2], [1, 4], [3, 4], [5, 5], [7, 5], [1, 6], [8, 6], [5, 7], [6, 8], [1, 9], [3, 9], [5, 9], [7, 10], [3, 11], [5, 11]],
  },
  {
    id: "s34", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter"],
    path: [[7, 0], [7, 1], [6, 1], [6, 6], [8, 6], [8, 11], [6, 11], [6, 8], [2, 8], [2, 9], [0, 9], [0, 11], [3, 11]],
    spots: [[6, 0], [5, 1], [8, 1], [7, 2], [5, 3], [7, 4], [8, 5], [5, 6], [2, 7], [4, 7], [6, 7], [1, 8], [4, 9], [7, 9], [2, 10], [5, 10], [4, 11]],
  },
  {
    id: "s35", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter"],
    path: [[0, 5], [8, 5], [8, 7], [7, 7], [7, 9], [8, 9], [8, 11], [2, 11], [2, 9], [4, 9], [4, 7], [1, 7], [1, 8], [0, 8], [0, 11]],
    spots: [[0, 4], [2, 4], [4, 4], [6, 4], [8, 4], [2, 6], [4, 6], [6, 6], [0, 7], [5, 7], [2, 8], [6, 8], [8, 8], [1, 9], [5, 9], [4, 10], [6, 10], [1, 11]],
  },
  {
    id: "s36", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter"],
    path: [[0, 7], [1, 7], [1, 4], [0, 4], [0, 2], [1, 2], [1, 0], [7, 0], [7, 1], [8, 1], [8, 5], [6, 5], [6, 7], [8, 7], [8, 9]],
    spots: [[8, 0], [0, 1], [3, 1], [6, 1], [2, 2], [1, 3], [7, 3], [2, 4], [6, 4], [0, 5], [2, 6], [5, 6], [8, 6], [1, 8], [6, 8], [7, 9], [8, 10]],
  },
  {
    id: "s37", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[0, 8], [5, 8], [5, 7], [6, 7], [6, 5], [0, 5], [0, 2], [3, 2], [3, 3], [8, 3], [8, 8], [7, 8], [7, 11]],
    spots: [[1, 1], [3, 1], [4, 2], [6, 2], [1, 3], [2, 4], [4, 4], [6, 4], [7, 5], [1, 6], [4, 6], [0, 7], [3, 7], [7, 7], [6, 8], [2, 9], [5, 9], [8, 9], [6, 10]],
  },
  {
    id: "s38", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[2, 0], [2, 1], [3, 1], [3, 4], [0, 4], [0, 7], [4, 7], [4, 11], [6, 11], [6, 6], [8, 6], [8, 11]],
    spots: [[3, 0], [4, 1], [1, 2], [0, 3], [2, 3], [4, 3], [2, 5], [4, 5], [7, 5], [1, 6], [3, 6], [5, 7], [0, 8], [2, 8], [7, 8], [3, 9], [5, 9], [7, 10], [3, 11]],
  },
  {
    id: "s39", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[2, 0], [2, 10], [5, 10], [5, 11], [8, 11], [8, 8], [6, 8], [6, 5], [4, 5], [4, 2]],
    spots: [[3, 0], [4, 1], [1, 2], [3, 2], [1, 4], [3, 4], [5, 4], [1, 6], [4, 6], [7, 6], [5, 7], [8, 7], [1, 8], [3, 8], [4, 9], [6, 9], [1, 10], [7, 10], [3, 11]],
  },
  {
    id: "s40", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[0, 2], [3, 2], [3, 3], [4, 3], [4, 8], [7, 8], [7, 11], [4, 11], [4, 10], [2, 10], [2, 7], [0, 7], [0, 11]],
    spots: [[0, 1], [2, 1], [4, 2], [0, 3], [2, 3], [5, 3], [3, 4], [1, 6], [3, 6], [5, 6], [6, 7], [8, 7], [3, 8], [1, 9], [5, 9], [8, 9], [6, 10], [2, 11], [8, 11]],
  },
  {
    id: "s41", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[7, 0], [7, 5], [8, 5], [8, 11], [6, 11], [6, 6], [4, 6], [4, 2], [2, 2], [2, 11]],
    spots: [[3, 1], [6, 1], [5, 2], [1, 3], [6, 3], [8, 3], [3, 4], [5, 4], [1, 5], [6, 5], [3, 6], [1, 7], [4, 7], [7, 7], [3, 8], [5, 8], [1, 9], [7, 9], [5, 10]],
  },
  {
    id: "s42", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer"],
    path: [[6, 0], [6, 2], [8, 2], [8, 5], [6, 5], [6, 4], [0, 4], [0, 11], [7, 11]],
    spots: [[7, 0], [5, 1], [8, 1], [1, 3], [3, 3], [5, 3], [7, 3], [1, 5], [4, 5], [5, 6], [7, 6], [1, 7], [1, 9], [2, 10], [4, 10], [6, 10], [8, 11]],
  },
  {
    id: "s43", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[2, 0], [2, 3], [0, 3], [0, 6], [1, 6], [1, 11], [3, 11], [3, 10], [6, 10], [6, 8], [8, 8], [8, 11], [7, 11]],
    spots: [[1, 0], [3, 0], [1, 2], [3, 2], [1, 4], [3, 4], [2, 5], [0, 7], [2, 7], [7, 7], [5, 8], [0, 9], [2, 9], [4, 9], [7, 10], [0, 11], [5, 11]],
  },
  {
    id: "s44", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[2, 0], [2, 1], [8, 1], [8, 4], [6, 4], [6, 7], [8, 7], [8, 10], [7, 10], [7, 11], [1, 11]],
    spots: [[4, 0], [6, 0], [8, 0], [1, 1], [3, 2], [5, 2], [7, 2], [6, 3], [5, 5], [7, 5], [8, 6], [5, 7], [6, 8], [7, 9], [1, 10], [3, 10], [6, 10], [0, 11], [8, 11]],
  },
  {
    id: "s45", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[0, 5], [1, 5], [1, 2], [8, 2], [8, 4], [6, 4], [6, 9], [7, 9], [7, 11], [4, 11], [4, 9], [3, 9]],
    spots: [[2, 1], [4, 1], [6, 1], [8, 1], [0, 3], [2, 3], [4, 3], [6, 3], [5, 4], [2, 5], [7, 5], [5, 6], [7, 7], [5, 8], [8, 8], [2, 10], [5, 10], [8, 10], [3, 11]],
  },
  {
    id: "s46", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[4, 0], [4, 2], [8, 2], [8, 6], [7, 6], [7, 7], [3, 7], [3, 11], [6, 11], [6, 10], [8, 10], [8, 11]],
    spots: [[5, 0], [6, 1], [8, 1], [3, 2], [4, 3], [6, 3], [7, 4], [6, 5], [3, 6], [5, 6], [8, 7], [2, 8], [4, 8], [7, 8], [5, 9], [8, 9], [2, 10], [4, 10], [7, 11]],
  },
  {
    id: "s47", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[6, 0], [6, 1], [8, 1], [8, 3], [1, 3], [1, 5], [0, 5], [0, 10], [3, 10], [3, 5], [5, 5], [5, 11]],
    spots: [[8, 0], [5, 1], [2, 2], [4, 2], [6, 2], [0, 4], [3, 4], [5, 4], [7, 4], [2, 5], [6, 5], [1, 6], [2, 7], [4, 7], [1, 8], [2, 9], [4, 9], [1, 11], [3, 11]],
  },
  {
    id: "s48", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad"],
    path: [[1, 0], [1, 3], [4, 3], [4, 0], [8, 0], [8, 2], [7, 2], [7, 3], [6, 3], [6, 5], [8, 5], [8, 7], [7, 7], [7, 11]],
    spots: [[0, 0], [2, 0], [3, 1], [6, 1], [0, 2], [2, 2], [5, 2], [0, 4], [2, 4], [5, 4], [8, 4], [6, 6], [6, 8], [8, 8], [6, 10], [8, 10]],
  },
  {
    id: "s49", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[3, 0], [3, 2], [0, 2], [0, 5], [8, 5], [8, 11], [3, 11]],
    spots: [[2, 0], [1, 1], [4, 1], [2, 3], [4, 3], [1, 4], [3, 4], [5, 4], [7, 4], [1, 6], [3, 6], [6, 6], [7, 7], [7, 9], [4, 10], [6, 10], [2, 11]],
  },
  {
    id: "s50", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[0, 8], [2, 8], [2, 6], [0, 6], [0, 0], [2, 0], [2, 4], [8, 4], [8, 6], [5, 6], [5, 11]],
    spots: [[3, 0], [1, 2], [3, 2], [4, 3], [6, 3], [8, 3], [1, 4], [2, 5], [4, 5], [6, 5], [3, 6], [0, 7], [4, 7], [6, 7], [8, 7], [3, 8], [2, 9], [4, 9], [6, 9]],
  },
  {
    id: "s51", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[3, 0], [3, 3], [5, 3], [5, 0], [7, 0], [7, 1], [8, 1], [8, 3], [7, 3], [7, 4], [6, 4], [6, 8], [5, 8], [5, 9], [2, 9], [2, 10], [1, 10]],
    spots: [[2, 0], [8, 0], [4, 1], [2, 2], [6, 2], [3, 4], [5, 4], [8, 4], [7, 5], [5, 6], [4, 7], [7, 7], [3, 8], [1, 9], [6, 9], [0, 10], [4, 10], [1, 11], [3, 11]],
  },
  {
    id: "s52", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[7, 0], [7, 2], [8, 2], [8, 6], [3, 6], [3, 9], [4, 9], [4, 10], [6, 10], [6, 8], [8, 8], [8, 11]],
    spots: [[6, 0], [8, 1], [6, 2], [7, 4], [2, 5], [4, 5], [6, 5], [2, 7], [4, 7], [7, 7], [5, 8], [2, 9], [3, 10], [7, 10], [4, 11], [6, 11]],
  },
  {
    id: "s53", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[1, 0], [1, 2], [7, 2], [7, 4], [8, 4], [8, 11], [6, 11], [6, 8], [5, 8], [5, 6], [2, 6], [2, 11]],
    spots: [[2, 0], [3, 1], [5, 1], [2, 3], [5, 3], [8, 3], [6, 4], [3, 5], [5, 5], [7, 5], [6, 6], [1, 7], [3, 7], [7, 7], [4, 8], [1, 9], [3, 9], [5, 9], [7, 9]],
  },
  {
    id: "s54", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter"],
    path: [[4, 0], [4, 2], [8, 2], [8, 8], [5, 8], [5, 11], [0, 11], [0, 6]],
    spots: [[3, 0], [5, 0], [6, 1], [8, 1], [3, 2], [4, 3], [6, 3], [7, 4], [0, 5], [7, 6], [1, 7], [4, 7], [6, 7], [1, 9], [4, 9], [6, 9], [8, 9], [2, 10], [6, 11]],
  },
  {
    id: "s55", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[3, 0], [3, 9], [8, 9], [8, 11], [2, 11], [2, 10], [0, 10], [0, 11]],
    spots: [[2, 0], [4, 0], [2, 2], [4, 2], [2, 4], [4, 4], [2, 6], [4, 7], [5, 8], [7, 8], [0, 9], [2, 9], [4, 10], [6, 10], [1, 11]],
  },
  {
    id: "s56", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[1, 0], [1, 1], [0, 1], [0, 3], [4, 3], [4, 4], [5, 4], [5, 9], [0, 9], [0, 11], [3, 11]],
    spots: [[0, 0], [2, 0], [2, 2], [4, 2], [5, 3], [1, 4], [3, 4], [6, 4], [4, 5], [6, 6], [4, 7], [1, 8], [3, 8], [6, 8], [2, 10], [4, 10], [6, 10]],
  },
  {
    id: "s57", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[4, 0], [4, 5], [3, 5], [3, 7], [0, 7], [0, 11], [2, 11], [2, 9], [8, 9], [8, 8]],
    spots: [[5, 0], [3, 1], [5, 2], [3, 3], [5, 4], [2, 5], [1, 6], [5, 6], [4, 7], [7, 7], [2, 8], [6, 8], [1, 9], [3, 10], [5, 10], [7, 10]],
  },
  {
    id: "s58", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[5, 0], [5, 5], [3, 5], [3, 0], [0, 0], [0, 4], [1, 4], [1, 6], [0, 6], [0, 10], [4, 10], [4, 11]],
    spots: [[6, 0], [2, 1], [4, 1], [1, 2], [6, 2], [2, 3], [4, 3], [6, 4], [0, 5], [2, 5], [3, 6], [5, 6], [2, 7], [1, 8], [2, 9], [4, 9], [5, 10], [0, 11], [2, 11]],
  },
  {
    id: "s59", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[5, 0], [5, 2], [6, 2], [6, 4], [8, 4], [8, 8], [6, 8], [6, 9], [5, 9], [5, 10], [3, 10], [3, 4], [1, 4], [1, 11]],
    spots: [[6, 1], [7, 2], [4, 3], [8, 3], [5, 4], [0, 5], [4, 5], [6, 5], [2, 6], [7, 6], [0, 7], [6, 7], [2, 8], [4, 8], [0, 9], [7, 9], [2, 10], [6, 10], [3, 11]],
  },
  {
    id: "s60", waves: 10, start: 200, enemies: ["crawler", "runner", "swarm", "brute", "shielded", "splitter", "healer", "ironclad", "sprinter", "regen"],
    path: [[0, 2], [2, 2], [2, 11], [4, 11], [4, 10], [8, 10], [8, 5], [4, 5]],
    spots: [[2, 1], [0, 3], [3, 3], [1, 4], [4, 4], [6, 4], [8, 4], [3, 5], [1, 6], [4, 6], [6, 6], [3, 7], [7, 7], [1, 8], [3, 9], [6, 9], [1, 10], [5, 11], [7, 11]],
  },
];

// harder every stage, but it flattens out so the late worlds stay winnable
export function stageFactor(p) {
  return 1 + 4.4 * (1 - Math.exp(-p / 16));
}

// The wave generator: same wave number always gives the same wave.
export function getWave(si, w) {
  const st = STAGES[si];
  const has = (t) => st.enemies.includes(t);
  const g = [];
  g.push({ type: "crawler", count: 4 + Math.floor(w * 1.6), gap: 0.9 });
  if (has("runner") && w >= 1 && w % 2 === 1) g.push({ type: "runner", count: 3 + Math.floor(w / 2), gap: 0.55 });
  if (has("swarm") && w % 3 === 1) g.push({ type: "swarm", count: 10 + w, gap: 0.22 });
  if (has("brute") && w >= 3 && w % 3 === 0) g.push({ type: "brute", count: 1 + Math.floor(w / 6), gap: 2.2 });
  if (has("shielded") && w >= 2 && w % 2 === 0) g.push({ type: "shielded", count: 2 + Math.floor(w / 3), gap: 1.2 });
  if (has("splitter") && w >= 3 && w % 4 === 2) g.push({ type: "splitter", count: 2 + Math.floor(w / 4), gap: 1.4 });
  if (has("ironclad") && w >= 4 && w % 4 === 0) g.push({ type: "ironclad", count: 1 + Math.floor(w / 6), gap: 2.6 });
  if (has("sprinter") && w >= 1 && w % 3 === 0) g.push({ type: "sprinter", count: 4 + Math.floor(w / 2), gap: 0.4 });
  if (has("regen") && w >= 3 && w % 5 === 3) g.push({ type: "regen", count: 2 + Math.floor(w / 5), gap: 1.6 });
  if (has("healer") && w >= 2 && w % 3 === 2) g.push({ type: "healer", count: 1 + Math.floor(w / 5), gap: 2.5 });
  if (st.boss && w === st.waves - 1) g.push({ type: "boss", count: 1, gap: 1 });
  return { groups: g, hpMul: (1 + (w <= 24 ? w * 0.22 : 5.28 + (w - 24) * 0.12)) * stageFactor(posOf(si)), rewardMul: 1 + w * 0.02 };
}

// Permanent upgrades bought with Cores in the Workshop
export const WORKSHOP = ["wallet", "gate", "power", "salvage", "magnet", "range", "haste", "pierce", "slayer", "bounty"];
export const WS_COST = [10, 25, 45, 70, 100, 140, 190, 250];
export const WS_MAX = 8;

export function wsMods(lv = {}) {
  return {
    coins: (lv.wallet || 0) * 10,
    lives: (lv.gate || 0) * 2,
    dmg: 1 + (lv.power || 0) * 0.04,
    refund: 0.6 + (lv.salvage || 0) * 0.04,
    coin: 1 + (lv.magnet || 0) * 0.04,
    range: 1 + (lv.range || 0) * 0.03,
    haste: 1 + (lv.haste || 0) * 0.03,
    pierce: lv.pierce || 0, // armor points ignored
    slayer: 1 + (lv.slayer || 0) * 0.06, // extra damage vs bosses and ironclads
    bounty: (lv.bounty || 0) * 4, // extra coins when a wave is cleared
  };
}

// Worlds group the stages: 5 worlds of 12. A stage's index (and id) never changes, so old saves keep
// working; the order you play them in is the CAMPAIGN list below.
export const WORLDS = [
  { id: "w1", stages: [0, 1, 2, 3, 4, 5, 30, 31, 32, 33, 34, 35] },
  { id: "w2", stages: [6, 7, 8, 9, 10, 11, 36, 37, 38, 39, 40, 41] },
  { id: "w3", stages: [12, 13, 14, 15, 16, 17, 42, 43, 44, 45, 46, 47] },
  { id: "w4", stages: [18, 19, 20, 21, 22, 23, 48, 49, 50, 51, 52, 53] },
  { id: "w5", stages: [24, 25, 26, 27, 28, 29, 54, 55, 56, 57, 58, 59] },
];
export const WORLD_SLOTS = WORLDS.length;
export const CAMPAIGN = WORLDS.flatMap((w) => w.stages);
const POS = {};
CAMPAIGN.forEach((si, p) => {
  POS[si] = p;
});
export const posOf = (si) => (POS[si] ?? si);
export const worldOf = (si) => Math.max(0, WORLDS.findIndex((w) => w.stages.includes(si)));

// start coins, wave count and boss all follow the campaign position
STAGES.forEach((st, si) => {
  const p = posOf(si);
  st.start = p <= 11 ? 150 + 34 * p : 520 + 14 * (p - 11);
  st.waves = Math.min(36, 8 + Math.round(p * 0.5));
  st.boss = false;
});
WORLDS.forEach((w) => {
  const last = STAGES[w.stages[w.stages.length - 1]];
  last.boss = true;
  last.waves += 4;
});
