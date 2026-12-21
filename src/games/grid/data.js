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

// three places in one world: the town, your yard (with the farm) and the inside of your house
export const AREAS = [
  { id: "town", x: 0, y: 0, w: 1600, h: 1600, cam: [0, 0, 1600, 1600] },
  { id: "yard", x: 2000, y: 0, w: 2160, h: 1920, cam: [2000, -80, 2160, 2080] },
  { id: "home", x: 5000, y: 0, w: 480, h: 720, cam: [5000, -67, 480, 854], zoom: 1.5 },
  { id: "cafe", x: 6000, y: 0, w: 480, h: 720, cam: [6000, -67, 480, 854], zoom: 1.5 },
  { id: "hall", x: 7000, y: 0, w: 480, h: 720, cam: [7000, -67, 480, 854], zoom: 1.5 },
  { id: "green", x: 8000, y: 0, w: 480, h: 720, cam: [8000, -67, 480, 854], zoom: 1.5 },
  { id: "mine", x: 9000, y: 0, w: 480, h: 720, cam: [9000, -67, 480, 854], zoom: 1.5 },
];
export const areaOf = (x) => AREAS[x >= 8900 ? 6 : x >= 7900 ? 5 : x >= 6900 ? 4 : x >= 5900 ? 3 : x >= 4900 ? 2 : x >= 1900 ? 1 : 0];

// six farm plots in your yard, two rows of three
export const GREENHOUSE = [2640, 190, 320, 330]; // x, y, width, height (beside your house)
export const PLOT_POS = [
  [8120, 320], [8240, 320], [8360, 320],
  [8120, 470], [8240, 470], [8360, 470],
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
  { id: "townhall", kind: "door", visit: "townhall", to: [7240, 640], x: 800, y: 620, cx: 800, cy: 470, w: 300, h: 220 },
  { id: "arcade", kind: "door", visit: "arcade", to: [6240, 640], x: 420, y: 830, cx: 420, cy: 720, w: 230, h: 190 },
  { id: "cafeexit", kind: "door", to: [420, 830], x: 6240, y: 670, cx: 6240, cy: 695, w: 120, h: 60 },
  { id: "counter", kind: "cafe", x: 6240, y: 340, cx: 6240, cy: 250, w: 240, h: 130 },
  { id: "hallexit", kind: "door", to: [800, 620], x: 7240, y: 670, cx: 7240, cy: 695, w: 120, h: 60 },
  { id: "desk", kind: "townhall", x: 7240, y: 350, cx: 7240, cy: 280, w: 180, h: 100 },
  { id: "board", kind: "missions", x: 7100, y: 230, cx: 7100, cy: 135, w: 120, h: 110 },
  { id: "notices", kind: "notices", x: 1050, y: 645, cx: 1050, cy: 560, w: 110, h: 100 },
  { id: "shop", kind: "shop", x: 640, y: 1240, cx: 640, cy: 1150, w: 150, h: 150 },
  { id: "greendoor", kind: "door", to: [8240, 640], x: 2800, y: 550, cx: 2800, cy: 440, w: 200, h: 180 },
  { id: "greenexit", kind: "door", to: [2800, 560], x: 8240, y: 670, cx: 8240, cy: 695, w: 120, h: 60 },
  { id: "shaft", kind: "mine", x: 3910, y: 330, cx: 3910, cy: 240, w: 150, h: 120 },
  { id: "radio", kind: "radio", x: 1180, y: 810, cx: 1180, cy: 680, w: 120, h: 230 },
  { id: "house", kind: "door", to: [2480, 990], x: 380, y: 1260, cx: 380, cy: 1150, w: 190, h: 170 },
  { id: "yardgate", kind: "door", to: [380, 1260], x: 2480, y: 1855, cx: 2480, cy: 1885, w: 160, h: 80 },
  { id: "homedoor", kind: "door", to: [5240, 640], x: 2480, y: 430, cx: 2480, cy: 320, w: 190, h: 170 },
  { id: "homeexit", kind: "door", to: [2480, 450], x: 5240, y: 670, cx: 5240, cy: 695, w: 120, h: 60 },
  { id: "bed", kind: "bed", x: 5072, y: 400, cx: 5072, cy: 300, w: 110, h: 140 },
  { id: "market", kind: "market", x: 1200, y: 1190, cx: 1200, cy: 1090, w: 190, h: 150 },
  ...PLOT_POS.map(([x, y], i) => ({ id: `plot${i}`, kind: "plot", plot: i, x, y: y + 78, cx: x, cy: y, w: 100, h: 100 })),
];

// walls you cannot walk through: [x, y, w, h]
export const COLLIDERS = [
  [655, 410, 290, 150], // town hall
  [305, 690, 230, 100], // arcade
  [1000, 580, 100, 30], // notice board
  [2640, 190, 320, 330], // greenhouse
  [3840, 190, 140, 100], // mine entrance
  [9000, 0, 480, 200], [9000, 0, 16, 720], [9464, 0, 16, 720], [9000, 710, 480, 10],
  [8000, 0, 480, 200], [8000, 0, 16, 720], [8464, 0, 16, 720], [8000, 700, 480, 20], // inside it
  [580, 1160, 120, 40], // shop stall
  [6000, 0, 480, 200], [6000, 0, 16, 720], [6464, 0, 16, 720], [6000, 700, 480, 20], [6120, 240, 240, 64], // café
  [6054, 440, 72, 44], [6354, 440, 72, 44],
  [7000, 0, 480, 200], [7000, 0, 16, 720], [7464, 0, 16, 720], [7000, 700, 480, 20], [7150, 250, 180, 64], // town hall
  [1150, 745, 60, 60], // radio tower base
  [290, 1100, 180, 100], // house
  [2390, 290, 180, 100], // your house in the yard
  [2000, 0, 30, 1920], [4130, 0, 30, 1920], [2000, 0, 2160, 120], [2000, 1890, 2160, 30], // yard fence
  [5000, 0, 480, 200], [5000, 0, 16, 720], [5464, 0, 16, 720], [5000, 700, 480, 20], // house walls
  [5024, 240, 96, 110], [5270, 410, 150, 34], // bed, table and chair
  [5140, 200, 60, 46], [5290, 200, 100, 56], [5412, 200, 52, 56], // chest, workbench, stove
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
