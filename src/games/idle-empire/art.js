// src/games/idle-empire/art.js
// Pixel-style drawings for Idle Empire, made with plain shapes so no picture files are needed.
// Every drawing is centred on x = 0 with its feet on y = 0, and is about 24 pixels wide.

export const PX = 5; // one drawn "pixel" is 5 game units

// one colour set for each sector
export const PALETTES = [
  { ground: 0xc9a265, ground2: 0xb98f52, road: 0x9c7a47, fence: 0x6b6b66, wall: 0x9aa0a0, wall2: 0x6d7373, roof: 0x9a4a2a, accent: 0xf59e0b, glass: 0x9be7ff, glow: 0xfde047, lab: 0x22d3ee, dark: 0x3b2f22, sky: 0xe8c48a },
  { ground: 0x7d7268, ground2: 0x6a5f57, road: 0x4d4540, fence: 0x8b5e3c, wall: 0x8a9987, wall2: 0x5f6b5c, roof: 0x8c3b1e, accent: 0xea580c, glass: 0xa7f3d0, glow: 0xfbbf24, lab: 0x4ade80, dark: 0x2a2420, sky: 0x9a8f85 },
  { ground: 0xdbe7f0, ground2: 0xc3d4e2, road: 0x9fb4c6, fence: 0x5b6f82, wall: 0xb8c7d6, wall2: 0x8aa0b5, roof: 0x3b82f6, accent: 0x38bdf8, glass: 0xe0f7ff, glow: 0x67e8f9, lab: 0xa5f3fc, dark: 0x1e293b, sky: 0xcfe3f2 },
  { ground: 0x3b2a2a, ground2: 0x2e2020, road: 0x1f1717, fence: 0x57534e, wall: 0x6b6560, wall2: 0x3f3a37, roof: 0x7f1d1d, accent: 0xf97316, glass: 0xfca5a5, glow: 0xff6a00, lab: 0xfb923c, dark: 0x120a0a, sky: 0x4a2c2c },
];

// 0 = not built, 1 to 4 = how grand it looks
export const tierOf = (lv) => (lv < 1 ? 0 : lv < 10 ? 1 : lv < 25 ? 2 : lv < 50 ? 3 : 4);

const box = (g, c, x, y, w, h, a = 1) => {
  g.fillStyle(c, a);
  g.fillRect(x * PX, y * PX, w * PX, h * PX);
};
const WOOD = 0x8b5a2b;
const WOOD2 = 0xb8864b;
const GREEN = 0x3f9b3f;
const WATER = 0x38bdf8;
const SOLAR = 0x2b5fb4;

// the empty plot before something is built
export function drawPad(g, p, locked) {
  box(g, p.ground2, -11, -4, 22, 4, 0.9);
  box(g, p.dark, -11, -4, 22, 1, 0.35);
  [[-11, -4], [9, -4], [-11, -1], [9, -1]].forEach(([x, y]) => box(g, locked ? p.fence : p.accent, x, y, 2, 1, 0.9));
  if (!locked) {
    box(g, WOOD, -3, -8, 5, 4);
    box(g, WOOD2, -3, -8, 5, 1);
  }
}

const DRAW = {
  hq(g, t, p) {
    box(g, p.wall2, -9, -9, 18, 9);
    box(g, p.wall, -9, -9, 18, 1);
    box(g, p.wall, -6, -14, 12, 5);
    box(g, p.roof, -7, -15, 14, 1);
    box(g, p.dark, -1, -5, 3, 5);
    box(g, p.wall, -3, -1, 7, 1);
    [-7, -4, 3, 6].forEach((x) => box(g, p.glass, x, -7, 2, 2));
    box(g, p.glass, -4, -12, 2, 2);
    box(g, p.glass, 2, -12, 2, 2);
    box(g, p.fence, 0, -22, 1, 7);
    box(g, p.accent, -2, -22, 5, 1);
    if (t >= 2) {
      box(g, SOLAR, -6, -17, 5, 2);
      box(g, SOLAR, 1, -17, 5, 2);
    }
    if (t >= 3) {
      box(g, p.roof, -12, -6, 3, 6);
      box(g, p.roof, 9, -6, 3, 6);
      box(g, p.wall2, -12, -7, 3, 1);
      box(g, p.wall2, 9, -7, 3, 1);
    }
    if (t >= 4) {
      box(g, p.fence, 8, -21, 1, 7);
      box(g, p.accent, 9, -21, 4, 2);
      box(g, p.glow, -9, -10, 2, 1);
      box(g, p.glow, 7, -10, 2, 1);
    }
  },
  farm(g, t, p) {
    const house = (x) => {
      box(g, p.fence, x, -8, 8, 8);
      box(g, p.glass, x + 1, -7, 6, 6, 0.85);
      box(g, p.glass, x + 2, -9, 4, 1, 0.85);
      box(g, GREEN, x + 1, -4, 6, 3);
      box(g, 0x62c05a, x + 2, -5, 1, 1);
      box(g, 0x62c05a, x + 5, -5, 1, 1);
    };
    const n = t >= 3 ? 3 : t >= 2 ? 2 : 1;
    const xs = n === 1 ? [-4] : n === 2 ? [-9, 1] : [-12, -4, 4];
    box(g, 0x6b4a2b, -12, -2, 24, 2, t >= 4 ? 0.9 : 0);
    xs.forEach(house);
    if (t >= 4) [-11, -6, 0, 6].forEach((x) => box(g, GREEN, x, -3, 4, 1));
  },
  well(g, t, p) {
    const tx = t >= 3 ? -10 : -8;
    box(g, p.fence, tx, -9, 1, 9);
    box(g, p.fence, tx + 8, -9, 1, 9);
    box(g, p.wall2, tx + 1, -6, 7, 1);
    box(g, p.wall, tx - 1, -17, 10, 8);
    box(g, WATER, tx - 1, -14, 10, 2, 0.8);
    box(g, p.accent, tx - 1, -17, 10, 1);
    box(g, p.roof, tx - 2, -19, 12, 2);
    box(g, p.wall, 4, -4, 8, 4);
    box(g, p.wall2, 4, -4, 8, 1);
    box(g, 0x1e3a5f, 5, -3, 6, 2);
    box(g, WOOD, 4, -9, 1, 5);
    box(g, WOOD, 11, -9, 1, 5);
    box(g, p.roof, 3, -10, 10, 1);
    if (t >= 3) box(g, WATER, tx + 8, -3, 12, 1);
    if (t >= 4) {
      box(g, p.wall, 8, -15, 6, 5);
      box(g, WATER, 8, -13, 6, 1, 0.8);
      box(g, p.fence, 9, -10, 1, 6);
    }
  },
  mill(g, t, p) {
    box(g, WOOD, -10, -9, 14, 9);
    [-8, -5, -2, 1].forEach((x) => box(g, 0x6e4620, x, -9, 1, 9));
    box(g, p.roof, -11, -12, 16, 3);
    box(g, p.roof, -9, -14, 12, 2);
    box(g, p.dark, -4, -5, 4, 5);
    const logs = Math.min(4, t + 1);
    for (let i = 0; i < logs; i++) {
      box(g, WOOD2, 5 + (i % 2) * 3, -2 - Math.floor(i / 2) * 2, 7 - (i % 2) * 3, 2);
      box(g, 0xe0b878, 5 + (i % 2) * 3, -2 - Math.floor(i / 2) * 2, 1, 2);
    }
    if (t >= 2) {
      box(g, p.fence, 5, -9, 1, 5);
      box(g, p.wall, 4, -11, 5, 3);
      box(g, p.accent, 5, -10, 3, 1);
    }
    if (t >= 3) box(g, p.wall2, -13, -4, 3, 4);
    if (t >= 4) {
      box(g, p.fence, -12, -18, 1, 6);
      box(g, p.wall, -13, -19, 3, 1);
    }
  },
  scrap(g, t, p) {
    box(g, p.roof, -12, -7, 9, 7);
    [-10, -7, -4].forEach((x) => box(g, p.dark, x, -7, 1, 7, 0.45));
    box(g, p.accent, -12, -7, 9, 1);
    const pile = (x, w, h, c) => box(g, c, x, -h, w, h);
    pile(0, 6, 4, p.wall2);
    pile(2, 5, 6, p.wall);
    pile(6, 6, 3, 0x7a4b2a);
    pile(8, 4, 5, p.fence);
    if (t >= 2) {
      box(g, p.fence, 9, -18, 1, 13);
      box(g, p.fence, 2, -18, 8, 1);
      box(g, p.accent, 3, -17, 1, 4);
      box(g, p.accent, 2, -13, 3, 1);
    }
    if (t >= 3) {
      box(g, p.wall, -14, -4, 3, 4);
      pile(-2, 3, 8, 0x7a4b2a);
    }
    if (t >= 4) box(g, p.glow, -9, -9, 2, 1);
  },
  gen(g, t, p) {
    box(g, p.wall2, -10, -8, 14, 8);
    box(g, p.wall, -10, -8, 14, 1);
    box(g, p.glow, -7, -6, 3, 4);
    box(g, p.dark, -6, -5, 1, 2);
    const stack = (x) => {
      box(g, p.fence, x, -14, 3, 6);
      box(g, p.dark, x, -14, 3, 1);
    };
    stack(-9);
    stack(-5);
    stack(-1);
    if (t >= 2) {
      box(g, p.wall, 5, -6, 6, 6);
      [6, 8, 10].forEach((x) => box(g, p.glow, x, -5, 1, 4, 0.9));
    }
    if (t >= 3) {
      box(g, p.fence, -3, -20, 1, 6);
      box(g, p.glow, -4, -21, 3, 1);
      box(g, p.wall2, 5, -9, 6, 3);
    }
    if (t >= 4) {
      box(g, p.wall, -12, -4, 2, 4);
      box(g, p.glow, -12, -5, 2, 1);
    }
  },
  barracks(g, t, p) {
    const tent = (cx, y, w) => {
      const rows = Math.ceil(w / 2);
      for (let r = 0; r < rows; r++) box(g, r % 2 ? 0x4e5d31 : 0x5b6b3a, cx - w / 2 + r, y - r - 1, w - r * 2, 1);
      box(g, p.dark, cx - 1, y - 3, 2, 3);
    };
    const set = t === 1 ? [[0, 0, 11]] : t === 2 ? [[-6, 0, 10], [6, 0, 10]] : t === 3 ? [[-8, 0, 8], [0, 0, 8], [8, 0, 8]] : [[-7, 0, 9], [7, 0, 9], [-3, -6, 8], [4, -6, 8]];
    set.sort((a, b) => a[1] - b[1]).forEach(([x, y, w]) => tent(x, y, w));
    box(g, WOOD, 11, -9, 1, 9);
    box(g, p.accent, 7, -9, 4, 2);
  },
  lab(g, t, p) {
    box(g, 0x5b7a80, -10, -9, 20, 9);
    box(g, 0x7d9aa0, -10, -9, 20, 1);
    box(g, p.dark, -2, -5, 4, 5);
    [-8, -5, 3, 6].forEach((x) => box(g, p.lab, x, -7, 2, 3));
    const tube = (x) => {
      box(g, 0x8aa0a5, x, -15, 3, 1);
      box(g, p.lab, x, -14, 3, 5, 0.9);
      box(g, 0xffffff, x, -14, 1, 5, 0.5);
    };
    tube(-7);
    tube(-2);
    if (t >= 2) tube(3);
    if (t >= 3) {
      box(g, p.fence, 8, -14, 1, 5);
      box(g, p.wall, 6, -16, 5, 2);
    }
    if (t >= 4) {
      box(g, p.lab, -10, -11, 20, 1, 0.8);
      box(g, p.wall2, -13, -5, 3, 5);
      box(g, p.lab, -13, -5, 3, 1);
    }
  },
  tower(g, t, p) {
    box(g, p.fence, -5, -12, 1, 12);
    box(g, p.fence, 4, -12, 1, 12);
    box(g, WOOD, -4, -8, 8, 1);
    box(g, WOOD, -4, -4, 8, 1);
    box(g, WOOD, -7, -14, 15, 2);
    box(g, p.wall, -5, -18, 11, 4);
    box(g, p.dark, -3, -17, 7, 2);
    box(g, p.roof, -6, -19, 13, 1);
    box(g, p.glow, -8, -16, 2, 2);
    box(g, p.glow, 7, -16, 2, 2);
    [-9, -5, -1, 3, 7].forEach((x) => box(g, 0xcdb67a, x, -2, 3, 2));
    if (t >= 2) box(g, p.fence, -1, -24, 1, 5);
    if (t >= 3) {
      box(g, p.glow, -2, -25, 3, 1);
      box(g, 0xcdb67a, -11, -2, 3, 2);
      box(g, 0xcdb67a, 10, -2, 3, 2);
    }
    if (t >= 4) {
      box(g, p.wall2, -8, -22, 3, 3);
      box(g, p.wall2, 6, -22, 3, 3);
      box(g, p.glow, -8, -23, 3, 1);
      box(g, p.glow, 6, -23, 3, 1);
    }
  },
};

export function drawBuilding(g, key, tier, p) {
  g.clear();
  if (tier < 1) return drawPad(g, p, false);
  DRAW[key](g, tier, p);
}

// a tiny person, about 3 pixels wide
export function drawFigure(g, color = 0xe8c39e, coat = 0x4b5563) {
  g.clear();
  box(g, color, -1, -6, 2, 2);
  box(g, coat, -1, -4, 2, 3);
  box(g, 0x1f2937, -1, -1, 1, 1);
  box(g, 0x1f2937, 0, -1, 1, 1);
}

export function drawRaider(g, hit) {
  g.clear();
  box(g, hit ? 0xffffff : 0x991b1b, -2, -9, 4, 4);
  box(g, 0x111827, -2, -9, 4, 2);
  box(g, hit ? 0xffffff : 0xb91c1c, -3, -5, 6, 5);
  box(g, 0x111827, -3, 0, 2, 2);
  box(g, 0x111827, 1, 0, 2, 2);
  box(g, 0x6b7280, 3, -6, 4, 1);
}

export function drawDrone(g, p) {
  g.clear();
  box(g, 0x374151, -5, -3, 10, 4);
  box(g, p.glow, -4, -2, 8, 1);
  box(g, 0x111827, -7, -6, 5, 1);
  box(g, 0x111827, 2, -6, 5, 1);
  box(g, 0x6b7280, -5, -5, 1, 2);
  box(g, 0x6b7280, 4, -5, 1, 2);
  box(g, p.accent, -3, 1, 6, 4);
  box(g, p.dark, -1, 2, 2, 2);
}
