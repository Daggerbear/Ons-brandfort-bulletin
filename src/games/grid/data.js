// src/games/grid/data.js
// The shape of Brandfort Grid's world: the map, the crops, and the places you can use.

export const WORLD_W = 1600;
export const WORLD_H = 1600;
export const DAY_SECONDS = 600; // one full day lasts 10 real minutes, and it is the same time for everyone
export const START_COINS = 40;
export const PLAYER_SPEED = 230;
export const PLAYER_R = 16;

// grow = real seconds, seed = price of a seed, sell = what a harvested crop sells for
export const CROPS = [
  { id: "tomato", icon: "🍅", grow: 120, seed: 4, sell: 8, color: 0xef4444 },
  { id: "mielie", icon: "🌽", grow: 360, seed: 15, sell: 30, color: 0xfacc15 },
  { id: "pampoen", icon: "🎃", grow: 900, seed: 40, sell: 90, color: 0xfb923c },
  { id: "neon", icon: "🫐", grow: 2700, seed: 180, sell: 400, color: 0xa855f7 },
];
export const cropOf = (id) => CROPS.find((c) => c.id === id);

// six farm plots, two rows of three
export const PLOT_POS = [
  [700, 1240], [820, 1240], [940, 1240],
  [700, 1360], [820, 1360], [940, 1360],
];

// two finished buildings at the top of town. (The old construction quarter, where the town funded
// projects with BB, is gone, so Town Hall, Radio and the Glitch Cafe only exist once, in their real places.)
export const SCENERY = [
  { type: "power", x: 210, y: 300 },
  { type: "water", x: 410, y: 300 },
];

// places you can walk up to. (x, y) is where you stand to use it, w/h is the tappable area around (cx, cy)
export const SPOTS = [
  { id: "lientjie", kind: "npc", x: 900, y: 640, cx: 900, cy: 590, w: 90, h: 120 },
  { id: "townhall", kind: "townhall", x: 800, y: 620, cx: 800, cy: 470, w: 300, h: 220 },
  { id: "arcade", kind: "arcade", x: 420, y: 830, cx: 420, cy: 720, w: 230, h: 190 },
  { id: "radio", kind: "radio", x: 1180, y: 810, cx: 1180, cy: 680, w: 120, h: 230 },
  { id: "house", kind: "house", x: 380, y: 1260, cx: 380, cy: 1150, w: 190, h: 170 },
  { id: "market", kind: "market", x: 1200, y: 1190, cx: 1200, cy: 1090, w: 190, h: 150 },
  ...PLOT_POS.map(([x, y], i) => ({ id: `plot${i}`, kind: "plot", plot: i, x, y: y + 78, cx: x, cy: y, w: 100, h: 100 })),
];

// walls you cannot walk through: [x, y, w, h]
export const COLLIDERS = [
  [655, 410, 290, 150], // town hall
  [305, 690, 230, 100], // arcade
  [1150, 745, 60, 60], // radio tower base
  [290, 1100, 180, 100], // house
  [1110, 1050, 180, 56], // market
  [60, 60, 20, 1480], [1520, 60, 20, 1480], [60, 60, 1480, 20], [60, 1520, 1480, 20], // the edge of the world
  ...SCENERY.map((s) => [s.x - 62, s.y - 22, 124, 24]), // the power grid and the water tower
];
export const TREES = [
  [150, 200], [260, 140], [1350, 180], [1450, 300], [150, 1450], [260, 1500], [1400, 1430], [1480, 1250],
  [140, 600], [1470, 620], [1000, 1480], [540, 1470], [200, 950], [1400, 950],
];
export const LAMPS = [
  [700, 700], [900, 700], [700, 900], [900, 900], [560, 800], [1040, 800], [800, 1120], [640, 1180], [1000, 1180],
];
export const START_POS = [800, 930];
