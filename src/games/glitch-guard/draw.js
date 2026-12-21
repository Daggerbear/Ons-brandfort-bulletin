// src/games/glitch-guard/draw.js
// Everything that gets painted on the battle map. Coordinates are map-local
// (the graphics objects are moved down by MAP_Y).
import { TILE, COLS, ROWS, STAGES, TOWERS, ENEMIES } from "./data";
import { pathFor } from "./engine";
import { ENEMY_ART } from "./art";

export function drawMap(g, si) {
  g.clear();
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      g.fillStyle((c + r) % 2 ? 0x0b0d24 : 0x0d1030, 1);
      g.fillRect(c * TILE, r * TILE, TILE, TILE);
    }
  }
  const P = pathFor(si);
  g.lineStyle(62, 0x1a1f4d, 1);
  for (let i = 1; i < P.pts.length; i++) g.lineBetween(P.pts[i - 1].x, P.pts[i - 1].y, P.pts[i].x, P.pts[i].y);
  g.fillStyle(0x1a1f4d, 1);
  for (const p of P.pts) g.fillCircle(p.x, p.y, 31);
  g.lineStyle(4, 0x38bdf8, 0.35);
  for (let i = 1; i < P.pts.length; i++) g.lineBetween(P.pts[i - 1].x, P.pts[i - 1].y, P.pts[i].x, P.pts[i].y);
  // build spots
  for (const [c, r] of STAGES[si].spots) {
    const x = c * TILE + TILE / 2, y = r * TILE + TILE / 2;
    g.fillStyle(0x22d3ee, 0.1);
    g.fillRoundedRect(x - 30, y - 30, 60, 60, 10);
    g.lineStyle(2, 0x22d3ee, 0.55);
    g.strokeRoundedRect(x - 30, y - 30, 60, 60, 10);
    g.lineStyle(3, 0x22d3ee, 0.5);
    g.lineBetween(x - 9, y, x + 9, y);
    g.lineBetween(x, y - 9, x, y + 9);
  }
  // base marker where the path ends inside the map
  const z = P.pts[P.pts.length - 1];
  if (z.y < ROWS * TILE) {
    g.fillStyle(0xf43f5e, 0.9);
    g.fillCircle(z.x, z.y, 26);
    g.lineStyle(4, 0xffffff, 0.9);
    g.strokeCircle(z.x, z.y, 26);
  }
}

export function drawTower(g, t, ang, art, slot) {
  const col = TOWERS[t.type].color;
  if (art) {
    // pixel-art mode: the icon sprite sits on a stone slot sprite (or on this plate without it)
    if (!slot) {
      g.fillStyle(0x2a2118, 0.9);
      g.fillCircle(t.x, t.y, 32);
    }
    g.lineStyle(4, col, 1);
    g.strokeCircle(t.x, t.y, slot ? 35 : 32);
    g.fillStyle(0xffffff, 1);
    for (let i = 0; i < t.lv; i++) g.fillCircle(t.x - (t.lv - 1) * 6 + i * 12, t.y + 42, 3);
    if (t.br) {
      g.fillStyle(t.br === "a" ? 0x38bdf8 : 0xfb923c, 1);
      g.fillCircle(t.x + 28, t.y - 28, 8);
      g.lineStyle(2, 0xffffff, 1);
      g.strokeCircle(t.x + 28, t.y - 28, 8);
    }
    return;
  }
  g.fillStyle(0x0f172a, 1);
  g.fillCircle(t.x, t.y, 30);
  g.lineStyle(4, col, 1);
  g.strokeCircle(t.x, t.y, 30);
  g.fillStyle(col, 1);
  const a = ang || 0;
  const bx = t.x + Math.cos(a) * 30, by = t.y + Math.sin(a) * 30;
  if (t.type === "pulse") {
    g.fillCircle(t.x, t.y, 12);
    g.lineStyle(7, col, 1);
    g.lineBetween(t.x, t.y, bx, by);
  } else if (t.type === "frost") {
    g.lineStyle(4, col, 1);
    for (let i = 0; i < 3; i++) {
      const q = (i * Math.PI) / 3;
      g.lineBetween(t.x - Math.cos(q) * 17, t.y - Math.sin(q) * 17, t.x + Math.cos(q) * 17, t.y + Math.sin(q) * 17);
    }
  } else if (t.type === "mortar") {
    g.fillRect(t.x - 13, t.y - 13, 26, 26);
    g.lineStyle(10, col, 1);
    g.lineBetween(t.x, t.y, bx, by);
  } else if (t.type === "arc") {
    g.fillTriangle(t.x, t.y - 17, t.x - 15, t.y + 12, t.x + 15, t.y + 12);
  } else if (t.type === "venom") {
    g.fillCircle(t.x, t.y, 13);
    g.fillCircle(t.x - 11, t.y + 8, 6);
    g.fillCircle(t.x + 11, t.y + 8, 6);
  } else if (t.type === "amp") {
    g.fillTriangle(t.x, t.y - 16, t.x - 14, t.y + 12, t.x + 14, t.y + 12);
    g.fillTriangle(t.x, t.y + 16, t.x - 14, t.y - 12, t.x + 14, t.y - 12);
  } else {
    g.fillCircle(t.x, t.y, 8);
    g.lineStyle(4, col, 1);
    g.lineBetween(t.x - Math.cos(a) * 8, t.y - Math.sin(a) * 8, t.x + Math.cos(a) * 40, t.y + Math.sin(a) * 40);
  }
  if (t.br) {
    g.fillStyle(t.br === "a" ? 0x38bdf8 : 0xfb923c, 1);
    g.fillCircle(t.x + 28, t.y - 28, 8);
  }
  // level pips under the tower
  g.fillStyle(0xffffff, 1);
  for (let i = 0; i < t.lv; i++) g.fillCircle(t.x - (t.lv - 1) * 6 + i * 12, t.y + 40, 3);
}

export function drawEnemy(g, e) {
  const E = ENEMIES[e.type];
  const r = E.r;
  g.fillStyle(E.color, 1);
  if (e.type === "runner") g.fillTriangle(e.x, e.y - r, e.x - r, e.y + r * 0.8, e.x + r, e.y + r * 0.8);
  else if (e.type === "brute") g.fillRect(e.x - r, e.y - r, r * 2, r * 2);
  else g.fillCircle(e.x, e.y, r);
  if (e.type === "shielded" || e.type === "boss") {
    g.lineStyle(4, 0xffffff, 0.9);
    g.strokeCircle(e.x, e.y, r + 3);
  }
  if (e.type === "healer") {
    g.lineStyle(5, 0xffffff, 1);
    g.lineBetween(e.x - 8, e.y, e.x + 8, e.y);
    g.lineBetween(e.x, e.y - 8, e.x, e.y + 8);
  }
  if (e.type === "splitter") {
    g.fillStyle(0x3b0764, 1);
    g.fillCircle(e.x, e.y, r * 0.45);
  }
  if (e.type === "boss") {
    g.fillStyle(0x4a044e, 1);
    g.fillCircle(e.x - 12, e.y - 6, 6);
    g.fillCircle(e.x + 12, e.y - 6, 6);
  }
  if (e.slow > 0) {
    g.lineStyle(3, 0x93c5fd, 0.9);
    g.strokeCircle(e.x, e.y, r + 6);
  }
  if (e.pois && e.pois.t > 0) {
    g.lineStyle(3, 0xa3e635, 0.9);
    g.strokeCircle(e.x, e.y, r + 9);
  }
  if (e.hp < e.maxHp) {
    const w = Math.max(28, r * 2);
    g.fillStyle(0x000000, 0.7);
    g.fillRect(e.x - w / 2, e.y - r - 12, w, 6);
    g.fillStyle(0x4ade80, 1);
    g.fillRect(e.x - w / 2, e.y - r - 12, (w * Math.max(0, e.hp)) / e.maxHp, 6);
  }
}

// Short-lived effects: { k, life, max, ... }
export function drawFx(g, f) {
  const a = Math.max(0, f.life / f.max);
  if (f.k === "shot") {
    g.lineStyle(f.tp === "sniper" ? 6 : 3, f.col, a);
    g.lineBetween(f.x1, f.y1, f.x2, f.y2);
  } else if (f.k === "boom") {
    g.lineStyle(5, 0xfb923c, a);
    g.strokeCircle(f.x2, f.y2, f.r * (1.2 - a * 0.4));
    g.fillStyle(0xfb923c, a * 0.3);
    g.fillCircle(f.x2, f.y2, f.r * (1.2 - a * 0.4));
  } else if (f.k === "arc") {
    g.lineStyle(4, 0xe879f9, a);
    for (let i = 1; i < f.pts.length; i++) g.lineBetween(f.pts[i - 1].x, f.pts[i - 1].y, f.pts[i].x, f.pts[i].y);
  } else if (f.k === "frost") {
    g.lineStyle(3, 0x93c5fd, a * 0.8);
    for (const p of f.pts) g.lineBetween(f.x1, f.y1, p.x, p.y);
  }
}

export function drawRange(g, x, y, px, col) {
  g.fillStyle(col, 0.08);
  g.fillCircle(x, y, px);
  g.lineStyle(2, col, 0.6);
  g.strokeCircle(x, y, px);
}

// pixel-art mode: soft shadow under the walker (drawn under the sprites)
export function drawShadow(g, e) {
  const A = ENEMY_ART[e.type];
  g.fillStyle(0x000000, 0.3);
  if (typeof g.fillEllipse === "function") g.fillEllipse(e.x, e.y + A.scale * 6, A.scale * 8, A.scale * 3.4);
  else g.fillCircle(e.x, e.y + A.scale * 6, A.scale * 3);
}

// pixel-art mode: only the bars and rings, the body is a sprite (drawn above the sprites)
export function drawEnemyBars(g, e) {
  const A = ENEMY_ART[e.type];
  const top = A.scale * 15;
  if (e.slow > 0) {
    g.lineStyle(3, 0x93c5fd, 0.9);
    g.strokeCircle(e.x, e.y, A.scale * 7);
  }
  if (e.pois && e.pois.t > 0) {
    g.lineStyle(3, 0xa3e635, 0.9);
    g.strokeCircle(e.x, e.y, A.scale * 9);
  }
  if (e.type === "shielded" || e.type === "boss" || e.type === "ironclad") {
    g.lineStyle(3, 0xffffff, 0.7);
    g.strokeCircle(e.x, e.y, A.scale * 8);
  }
  if (e.type === "healer") {
    g.lineStyle(4, 0x2dd4bf, 1);
    g.lineBetween(e.x - 7, e.y - top - 16, e.x + 7, e.y - top - 16);
    g.lineBetween(e.x, e.y - top - 23, e.x, e.y - top - 9);
  }
  if (e.hp < e.maxHp) {
    const w = Math.max(30, A.scale * 12);
    g.fillStyle(0x000000, 0.75);
    g.fillRect(e.x - w / 2, e.y - top, w, 6);
    g.fillStyle(0x4ade80, 1);
    g.fillRect(e.x - w / 2, e.y - top, (w * Math.max(0, e.hp)) / e.maxHp, 6);
  }
}
