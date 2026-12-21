// src/games/glitch-guard/art.js
// Pixel art for Glitch Guard: Kenney Tiny Town tiles + Craftpix townsfolk.
// If the images fail to load, ctx.art.ok stays false and the old vector shapes are used.
import { TILE, COLS, ROWS, MAP_Y, STAGES, worldOf } from "./data";

const BASE = "/games/glitch-guard/";
const VARIANTS = [1, 2, 3, 4];
const DIRS = ["D", "S", "U"]; // down, side (faces right), up

export function preloadArt(scene) {
  scene.load.spritesheet("tt", BASE + "tiles.png", { frameWidth: 16, frameHeight: 16 });
  for (const v of VARIANTS) {
    for (const d of DIRS) scene.load.spritesheet(`c${v}${d}`, BASE + `c${v}_${d}.png`, { frameWidth: 48, frameHeight: 48 });
  }
}

export function finishArt(scene, ctx) {
  const ok = scene.textures.exists("tt") && scene.textures.exists("c1D") && scene.textures.exists("c4U");
  if (ok) {
    scene.textures.get("tt").setFilter(1); // 1 = NEAREST, keeps the pixels sharp
    for (const v of VARIANTS) for (const d of DIRS) scene.textures.get(`c${v}${d}`).setFilter(1);
  }
  ctx.art = { ok };
}

// tower icon = a frame from the Kenney sheet
export const TOWER_ICON = { pulse: 118, frost: 131, mortar: 105, arc: 116, sniper: 119, venom: 94, amp: 128 };

// which townsfolk sprite, how big, what glitch colour
export const ENEMY_ART = {
  crawler: { v: 1, scale: 2.4, tint: 0xffffff, fps: 8 },
  runner: { v: 2, scale: 2.2, tint: 0xfff0a0, fps: 13 },
  swarm: { v: 4, scale: 1.5, tint: 0xffc0e8, fps: 11 },
  brute: { v: 3, scale: 3.6, tint: 0xffa0a0, fps: 6 },
  shielded: { v: 1, scale: 2.8, tint: 0xa8c8ff, fps: 7 },
  splitter: { v: 2, scale: 2.6, tint: 0xd8b0ff, fps: 8 },
  healer: { v: 4, scale: 2.5, tint: 0x90f5e8, fps: 8 },
  ironclad: { v: 3, scale: 3.0, tint: 0xc3cad8, fps: 6 },
  sprinter: { v: 2, scale: 2.0, tint: 0x9ff0ff, fps: 16 },
  regen: { v: 1, scale: 2.6, tint: 0xa8ff8a, fps: 8 },
  boss: { v: 3, scale: 6.4, tint: 0xff80ff, fps: 5 },
};

// One look per world (6 stages each): colours multiply the Kenney tiles
const STONE = [109, 109, 109, 109, 109, 109];
const DIRT = [39, 39, 39, 40, 41, 42];
export const THEMES = [
  { ground: 0xffffff, path: 0xffffff, pathF: DIRT, decor: [16, 28, 5, 15, 27, 29], decorTint: 0xffffff }, // outskirts
  { ground: 0xa9bcff, path: 0xcfd8ff, pathF: DIRT, decor: [16, 28, 5, 28, 29, 16], decorTint: 0xc4d0ff }, // neon ruins at dusk
  { ground: 0xffd9a0, path: 0xffe6c4, pathF: DIRT, decor: [15, 27, 15, 27, 5, 29], decorTint: 0xffe2b0 }, // orchard in autumn
  { ground: 0x9aa6bf, path: 0xe4e9f5, pathF: STONE, decor: [28, 16, 28, 5], decorTint: 0xb8c4dc }, // fortress
  { ground: 0x8d7bff, path: 0xff9ef0, pathF: DIRT, decor: [29, 17, 29, 17, 5], decorTint: 0xe6c8ff }, // the glitch source
];
export const themeOf = (si) => THEMES[Math.min(THEMES.length - 1, worldOf(si))];

const hash = (c, r) => (((c * 73856093) ^ (r * 19349663)) >>> 0) % 1000;

export function pathTiles(si) {
  const set = new Set();
  const p = STAGES[si].path;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]];
    const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
    let [c, r] = a;
    set.add(c + "," + r);
    while (c !== b[0] || r !== b[1]) {
      c += dx;
      r += dy;
      set.add(c + "," + r);
    }
  }
  return set;
}

// Grass, dirt road, trees, stone build spots and the base hut. Static, drawn once.
export function buildMapArt(scene, si, o = {}) {
  const oy = o.oy ?? MAP_Y, alpha = o.alpha ?? 1, depth = o.depth ?? 0;
  const path = pathTiles(si);
  const spots = new Set(STAGES[si].spots.map(([c, r]) => c + "," + r));
  const T = themeOf(si);
  const put = (c, r, frame, d, tint) => {
    const im = scene.add.image(c * TILE + TILE / 2, r * TILE + TILE / 2 + oy, "tt", frame).setScale(TILE / 16).setDepth(d).setAlpha(alpha);
    if (tint !== 0xffffff) im.setTint(tint);
    return im;
  };
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const k = c + "," + r, h = hash(c, r);
      if (path.has(k)) put(c, r, T.pathF[h % 6], depth, T.path);
      else {
        put(c, r, [0, 0, 0, 0, 1, 1, 2][h % 7], depth, T.ground);
        if (spots.has(k)) put(c, r, 43, depth + 0.1, T.ground);
        else if (o.decor !== false && h % 5 === 0) put(c, r, T.decor[(h >> 3) % T.decor.length], depth + 0.2, T.decorTint);
      }
    }
  }
  const last = STAGES[si].path[STAGES[si].path.length - 1];
  if (last[1] < ROWS - 1) put(last[0], last[1], 92, depth + 0.3, 0xffffff);
}

// pick the right sheet + frame + flip for a walker. dx, dy = the way it moved.
export function walkFrame(img, type, dx, dy, t, id) {
  const A = ENEMY_ART[type];
  if (Math.abs(dx) + Math.abs(dy) > 0.01) {
    img._dir = Math.abs(dx) > Math.abs(dy) ? "S" : dy > 0 ? "D" : "U";
    img._left = dx < 0;
  }
  const dir = img._dir || "D";
  img.setTexture(`c${A.v}${dir}`, Math.floor(t * A.fps + id) % 6);
  img.setFlipX(dir === "S" && !!img._left);
}
