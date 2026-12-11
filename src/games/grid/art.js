// src/games/grid/art.js
// Pixel drawings for Brandfort Grid, made from plain shapes. Each is centred on x = 0 with its feet on y = 0.
export const PX = 4;

// While a building site is being drawn, anything above `clipY` is skipped (so it "rises"),
// and `override` can paint everything as a see-through blueprint.
let clipY = -Infinity;
let override = null;

const box = (g, c, x, y, w, h, a = 1, px = PX) => {
  if (px === PX) {
    if (clipY > -Infinity) {
      if (y + h <= clipY) return;
      if (y < clipY) {
        h -= clipY - y;
        y = clipY;
      }
    }
    if (override) {
      c = override.color;
      a *= override.alpha;
    }
  }
  g.fillStyle(c, a);
  g.fillRect(x * px, y * px, w * px, h * px);
};

const NAVY = 0x1a1038;
const WALL = 0x2d1b4e;
const WALL2 = 0x3b2a63;
const CYAN = 0x22d3ee;
const PINK = 0xf472b6;
const WARM = 0xfde68a;
const WOOD = 0x8b5a2b;

export function drawTownHall(g) {
  g.clear();
  box(g, WALL, -18, -15, 36, 15); // main block
  box(g, WALL2, -18, -15, 36, 2);
  box(g, CYAN, -18, -15, 36, 1);
  box(g, 0x1a1038, -18, -4, 36, 4);
  [-14, -9, 6, 11].forEach((x) => {
    box(g, WARM, x, -11, 3, 4);
    box(g, 0x7c5a1a, x + 1, -11, 1, 4, 0.5);
  });
  box(g, NAVY, -3, -9, 6, 9); // door
  box(g, WARM, -2, -8, 4, 8, 0.85);
  box(g, CYAN, -4, -10, 8, 1);
  [-16, -6, 4, 14].forEach((x) => box(g, WALL2, x, -15, 2, 15)); // columns
  box(g, 0xbe185d, -20, -17, 40, 3); // roof
  box(g, 0x9d174d, -17, -20, 34, 3);
  box(g, 0x831843, -13, -23, 26, 3);
  box(g, WALL, -5, -35, 10, 12); // clock tower
  box(g, CYAN, -5, -35, 10, 1);
  box(g, NAVY, -3, -33, 6, 6);
  box(g, CYAN, -2, -32, 4, 4, 0.95);
  box(g, 0x0b0614, -0.5, -32, 1, 2);
  box(g, 0x0b0614, -0.5, -31, 2, 1);
  box(g, 0xbe185d, -6, -37, 12, 2);
  box(g, 0x9d174d, -3, -40, 6, 3);
  box(g, 0xf472b6, -0.5, -45, 1, 5);
  box(g, WALL2, -8, 0, 16, 1); // steps
  box(g, WALL, -10, 1, 20, 1);
}

export function drawArcade(g) {
  g.clear();
  box(g, NAVY, -14, -14, 28, 14);
  box(g, WALL2, -14, -14, 28, 1);
  box(g, 0x0b0614, -13, -19, 26, 5);
  box(g, PINK, -13, -19, 26, 1);
  box(g, PINK, -13, -15, 26, 1);
  box(g, CYAN, -2, -23, 4, 4, 0.9);
  box(g, 0xfde047, -9, -22, 2, 3);
  box(g, 0xfde047, 7, -22, 2, 3);
  [-11, -7, 4, 8].forEach((x, i) => box(g, [CYAN, PINK, 0x4ade80, 0xfde047][i], x, -11, 3, 5, 0.9));
  box(g, 0x0b0614, -2, -9, 4, 9);
  box(g, CYAN, -2, -9, 4, 1);
  box(g, 0x7c3aed, -14, 0, 28, 1);
  box(g, PINK, -15, -1, 1, 1);
  box(g, CYAN, 14, -1, 1, 1);
}

export function drawHouse(g) {
  g.clear();
  box(g, WALL2, -10, -10, 20, 10);
  box(g, 0xbe185d, -12, -12, 24, 2);
  box(g, 0x9d174d, -10, -15, 20, 3);
  box(g, 0x831843, -7, -18, 14, 3);
  box(g, 0x2d1b4e, 5, -22, 3, 6); // chimney
  box(g, WARM, -8, -8, 4, 4);
  box(g, WARM, 5, -8, 3, 4);
  box(g, 0x5b3a1a, -2, -7, 4, 7);
  box(g, CYAN, -2, -7, 4, 1);
  box(g, 0x4ade80, -10, -2, 3, 2);
  box(g, PINK, 8, -2, 2, 2);
}

export function drawMarket(g) {
  g.clear();
  box(g, WOOD, -11, -8, 1, 8);
  box(g, WOOD, 10, -8, 1, 8);
  for (let i = 0; i < 11; i++) box(g, i % 2 ? CYAN : PINK, -12 + i * 2.2, -12, 2.2, 4);
  box(g, 0x0b0614, -12, -8, 24, 1, 0.5);
  box(g, 0x5b3a1a, -10, -4, 20, 4);
  box(g, 0x7a4f26, -10, -4, 20, 1);
  box(g, 0xef4444, -8, -6, 3, 2);
  box(g, 0xfacc15, -3, -6, 3, 2);
  box(g, 0xfb923c, 2, -6, 3, 2);
  box(g, 0xa855f7, 7, -6, 2, 2);
}

export function drawRadio(g) {
  g.clear();
  box(g, 0x475569, -4, -2, 8, 2);
  [[-4, -30], [3, -30]].forEach(([x]) => box(g, 0x64748b, x, -30, 1, 28));
  for (let i = 0; i < 6; i++) {
    box(g, 0x64748b, -3.5 + i * 0.3, -28 + i * 4.6, 7 - i * 0.6, 1);
    box(g, 0x475569, -3, -26 + i * 4.6, 6, 1);
  }
  box(g, 0x94a3b8, -1, -38, 2, 9);
  box(g, 0xef4444, -1.5, -40, 3, 3);
}

export function drawTree(g, seed = 0) {
  g.clear();
  const c = [0x0f766e, 0x14b8a6, 0x5eead4];
  box(g, 0x5b3a1a, -1, -4, 2, 4);
  [[0, 5, 14], [1, 9, 11], [2, 13, 8], [3, 17, 4]].forEach(([i, y, w]) => {
    box(g, c[0], -w / 2, -y - 3, w, 4);
    box(g, c[1], -w / 2 + 1, -y - 3, w - 2, 1);
  });
  box(g, c[2], -2, -22 - (seed % 2), 1, 1);
  box(g, 0xf472b6, 2, -12, 1, 1, 0.9);
}

export function drawLamp(g) {
  g.clear();
  box(g, 0x475569, -0.5, -14, 1, 14);
  box(g, 0x475569, -2, -15, 4, 1);
  box(g, WARM, -1.5, -17, 3, 2);
}

// stage: 0 seed, 1 sprout, 2 growing, 3 ripe
export function drawPlot(g, stage, color = 0xffffff) {
  g.clear();
  box(g, 0x2a1810, -12, -12, 24, 24);
  box(g, 0x3b2314, -11, -11, 22, 22);
  [-8, -2, 4].forEach((x) => box(g, 0x2a1810, x, -10, 1, 20, 0.7));
  if (stage < 0) return;
  const plant = (x, y) => {
    if (stage === 0) box(g, 0x4ade80, x, y - 1, 1, 1);
    if (stage === 1) {
      box(g, 0x22c55e, x, y - 3, 1, 3);
      box(g, 0x4ade80, x - 1, y - 3, 3, 1);
    }
    if (stage === 2) {
      box(g, 0x16a34a, x, y - 5, 1, 5);
      box(g, 0x4ade80, x - 2, y - 4, 5, 1);
      box(g, 0x22c55e, x - 1, y - 6, 3, 1);
      box(g, color, x, y - 7, 1, 1, 0.7);
    }
    if (stage === 3) {
      box(g, 0x16a34a, x, y - 5, 1, 5);
      box(g, 0x4ade80, x - 2, y - 3, 5, 1);
      box(g, color, x - 1, y - 7, 3, 3);
      box(g, 0xffffff, x - 1, y - 7, 1, 1, 0.6);
    }
  };
  [[-6, -5], [0, -5], [6, -5], [-6, 4], [0, 4], [6, 4]].forEach(([x, y]) => plant(x, y + 4));
}

// the player: small, with big neon headphones
export function drawPlayer(g, frame = 0, hair = 0xc026d3, coat = 0x6d28d9) {
  g.clear();
  const P = 3;
  box(g, 0x1f2937, -3, -2 + (frame ? 0 : -0.5), 2, 2, 1, P); // feet
  box(g, 0x1f2937, 1, -2 + (frame ? -0.5 : 0), 2, 2, 1, P);
  box(g, 0x312e81, -3, -6, 6, 4, 1, P); // legs
  box(g, coat, -4, -12, 8, 6, 1, P); // jacket
  box(g, CYAN, -4, -9, 8, 1, 1, P);
  box(g, 0xf0c9a6, -3, -17, 6, 5, 1, P); // face
  box(g, hair, -4, -19, 8, 3, 1, P);
  box(g, hair, -4, -17, 1, 3, 1, P);
  box(g, hair, 3, -17, 1, 3, 1, P);
  box(g, 0x111827, -2, -15, 1, 1, 1, P);
  box(g, 0x111827, 1, -15, 1, 1, 1, P);
  box(g, CYAN, -5, -17, 2, 4, 1, P); // headphones
  box(g, CYAN, 3, -17, 2, 4, 1, P);
  box(g, CYAN, -4, -20, 8, 1, 1, P);
}

export function drawNpc(g) {
  drawPlayer(g, 0, 0x1e1b4b, 0x7c3aed);
  box(g, PINK, -1, -10, 2, 2, 1, 3);
}

// ---------- town project buildings (the ones the community funds with BB) ----------
export function drawPowerPlant(g) {
  g.clear();
  box(g, 0x3b2a63, -12, -9, 24, 9);
  box(g, 0x22d3ee, -12, -9, 24, 1);
  [-9, -4, 1, 6].forEach((x) => {
    box(g, 0x475569, x, -17, 3, 8);
    box(g, 0x0b0614, x, -17, 3, 1);
  });
  box(g, 0xfde047, -9, -7, 4, 4);
  box(g, 0xfde047, -3, -7, 4, 4, 0.7);
  box(g, 0x0b0614, 5, -6, 5, 6);
  box(g, 0xf472b6, 5, -6, 5, 1);
  box(g, 0xfde047, 10, -14, 1, 5);
  box(g, 0xfde047, 9, -15, 3, 1);
}

export function drawWaterTower(g) {
  g.clear();
  box(g, 0x475569, -6, -14, 1, 14);
  box(g, 0x475569, 5, -14, 1, 14);
  box(g, 0x64748b, -5, -9, 10, 1);
  box(g, 0x64748b, -5, -5, 10, 1);
  box(g, 0x3b2a63, -8, -26, 16, 12);
  box(g, 0x22d3ee, -8, -22, 16, 3, 0.9);
  box(g, 0x38bdf8, -8, -26, 16, 1);
  box(g, 0xbe185d, -9, -28, 18, 2);
  box(g, 0x9d174d, -5, -30, 10, 2);
}

export function drawShop(g) {
  g.clear();
  box(g, 0x3b2a63, -8, -9, 16, 9);
  box(g, 0xf472b6, -9, -11, 18, 2);
  box(g, 0x22d3ee, -9, -11, 18, 1);
  box(g, 0xfde68a, -6, -7, 4, 4);
  box(g, 0x0b0614, 1, -7, 4, 7);
  box(g, 0x22d3ee, 1, -7, 4, 1);
  box(g, 0xfde047, -2, -14, 4, 3);
}

// how each kind of town project looks and how big it is: [draw, height in pixels, scale on screen]
export const SITE_KINDS = {
  power: [drawPowerPlant, 17, 1.3],
  water: [drawWaterTower, 30, 1.2],
  radio: [drawRadio, 40, 1.15],
  arcade: [drawArcade, 24, 1.05],
  hall: [drawTownHall, 45, 0.85],
  small: [drawShop, 14, 1.3],
};

// status: "queued" (a blueprint), "building" (rises with pct, 0 to 1) or "done"
export function drawSite(g, type, status, pct = 0) {
  const [draw, h, scale] = SITE_KINDS[type] || SITE_KINDS.small;
  g.clear();
  // a concrete pad with hazard corners
  box(g, 0x1b1a3a, -14, -3, 28, 3);
  box(g, status === "done" ? 0x22d3ee : 0xfacc15, -14, -3, 28, 0.6);
  [-14, 12].forEach((x) => box(g, 0xfacc15, x, -3, 2, 3));
  const tmp = { clear() {}, fillStyle: (c, a) => g.fillStyle(c, a), fillRect: (...a) => g.fillRect(...a) };
  if (status === "queued") {
    override = { color: 0x22d3ee, alpha: 0.22 };
    draw(tmp);
    override = null;
  } else if (status === "building") {
    override = { color: 0x22d3ee, alpha: 0.1 };
    draw(tmp); // the ghost of what is coming
    override = null;
    clipY = -h * Math.max(0.04, pct);
    draw(tmp); // the part that is built so far
    clipY = -Infinity;
    // scaffolding
    box(g, 0xfacc15, -13, -h, 0.6, h, 0.8);
    box(g, 0xfacc15, 12.4, -h, 0.6, h, 0.8);
    for (let y = 4; y < h; y += 5) box(g, 0xfacc15, -13, -y, 26, 0.4, 0.45);
    // a little crane
    box(g, 0xf97316, 14, -h - 6, 1.2, h + 6);
    box(g, 0xf97316, 3, -h - 6, 12, 1.2);
    box(g, 0xf97316, 4, -h - 5, 0.4, 5, 0.8);
  } else {
    draw(tmp);
  }
  g.setScale(scale);
}
