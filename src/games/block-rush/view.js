// src/games/block-rush/view.js
// How Block Rush looks: the board, the side panels, and the picture drawn every frame.
import { COLS, ROWS, SHAPES, cells, ghostY } from "./engine";
import { FONT } from "../core/ui";

export const W = 720;
export const H = 1280;
export const CELL = 40;
export const BX = 160; // board left
export const BY = 230; // board top
export const BW = CELL * COLS;
export const BH = CELL * ROWS;
export const COLORS = { I: 0x22d3ee, O: 0xfacc15, T: 0xa855f7, S: 0x4ade80, Z: 0xf87171, J: 0x60a5fa, L: 0xfb923c };
const BORDER = 0xa855f7;

const txt = (size, color = "#ffffff", bold = true) => ({
  fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? "bold" : "normal",
});

// one glossy square
export function block(g, x, y, size, color, alpha = 1) {
  g.fillStyle(color, alpha);
  g.fillRoundedRect(x + 1, y + 1, size - 2, size - 2, Math.max(3, size * 0.14));
  g.fillStyle(0xffffff, 0.3 * alpha);
  g.fillRoundedRect(x + size * 0.12, y + size * 0.1, size * 0.76, size * 0.26, size * 0.1);
  g.fillStyle(0x000000, 0.2 * alpha);
  g.fillRect(x + size * 0.12, y + size * 0.78, size * 0.76, size * 0.1);
}

// a piece drawn small and centred in a box (for HOLD and NEXT)
function mini(g, key, bx, by, bw, bh, size, alpha) {
  const sq = SHAPES[key][0];
  const xs = sq.map((c) => c[0]);
  const ys = sq.map((c) => c[1]);
  const w = (Math.max(...xs) - Math.min(...xs) + 1) * size;
  const h = (Math.max(...ys) - Math.min(...ys) + 1) * size;
  const ox = bx + (bw - w) / 2 - Math.min(...xs) * size;
  const oy = by + (bh - h) / 2 - Math.min(...ys) * size;
  sq.forEach(([cx, cy]) => block(g, ox + cx * size, oy + cy * size, size, COLORS[key], alpha));
}

export function buildBoard(scene) {
  scene.add.rectangle(W / 2, H / 2, W, H, 0x08060f).setDepth(0);
  scene.add.circle(W / 2, 560, 560, 0x6d28d9, 0.13).setDepth(0);
  scene.add.circle(640, 1180, 380, 0xdb2777, 0.1).setDepth(0);
  const g = scene.add.graphics().setDepth(1);
  g.fillStyle(0x0b0816, 0.97);
  g.fillRoundedRect(BX - 10, BY - 10, BW + 20, BH + 20, 16);
  g.lineStyle(1, 0xffffff, 0.05);
  for (let x = 1; x < COLS; x++) g.lineBetween(BX + x * CELL, BY, BX + x * CELL, BY + BH);
  for (let y = 1; y < ROWS; y++) g.lineBetween(BX, BY + y * CELL, BX + BW, BY + y * CELL);
  g.lineStyle(18, BORDER, 0.07);
  g.strokeRoundedRect(BX - 10, BY - 10, BW + 20, BH + 20, 16);
  g.lineStyle(8, BORDER, 0.18);
  g.strokeRoundedRect(BX - 10, BY - 10, BW + 20, BH + 20, 16);
  g.lineStyle(3, 0xd8b4fe, 0.95);
  g.strokeRoundedRect(BX - 10, BY - 10, BW + 20, BH + 20, 16);
  // side boxes
  g.lineStyle(2, BORDER, 0.55);
  g.fillStyle(0x0b0816, 0.9);
  g.fillRoundedRect(20, BY, 124, 124, 14);
  g.strokeRoundedRect(20, BY, 124, 124, 14);
  [0, 1, 2].forEach((i) => {
    g.fillRoundedRect(576, BY + i * 106, 124, 96, 14);
    g.strokeRoundedRect(576, BY + i * 106, 124, 96, 14);
  });
  const T = scene.T;
  scene.add.text(82, BY - 14, T.hold, txt(22, "#c4b5fd")).setOrigin(0.5, 1).setDepth(2);
  scene.add.text(638, BY - 14, T.next, txt(22, "#c4b5fd")).setOrigin(0.5, 1).setDepth(2);
  scene.add.text(82, 410, T.level, txt(22, "#94a3b8")).setOrigin(0.5).setDepth(2);
  scene.levelVal = scene.add.text(82, 450, "1", txt(52)).setOrigin(0.5).setDepth(2);
  scene.add.text(82, 530, T.lines, txt(22, "#94a3b8")).setOrigin(0.5).setDepth(2);
  scene.linesVal = scene.add.text(82, 570, "0", txt(52)).setOrigin(0.5).setDepth(2);
}

// the board, the ghost, the falling piece and the side boxes
export function drawFrame(scene) {
  const g = scene.gfx;
  const s = scene.s;
  g.clear();
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const c = s.board[y][x];
      if (c) block(g, BX + x * CELL, BY + y * CELL, CELL, COLORS[c]);
    }
  }
  if (!s.over || scene.mode === "play") {
    const color = COLORS[s.piece.k];
    // ghost: where the piece will land
    const gy = ghostY(s);
    if (gy !== s.piece.y) {
      cells({ ...s.piece, y: gy }).forEach(({ x, y }) => {
        if (y < 0) return;
        g.fillStyle(color, 0.1);
        g.fillRoundedRect(BX + x * CELL + 3, BY + y * CELL + 3, CELL - 6, CELL - 6, 6);
        g.lineStyle(2, color, 0.55);
        g.strokeRoundedRect(BX + x * CELL + 3, BY + y * CELL + 3, CELL - 6, CELL - 6, 6);
      });
    }
    // a piece that is about to lock blinks
    const dim = s.lockT > 0 && Math.floor(scene.time.now / 70) % 2 === 0 ? 0.65 : 1;
    cells(s.piece).forEach(({ x, y }) => {
      if (y >= 0) block(g, BX + x * CELL, BY + y * CELL, CELL, color, dim);
    });
  }
  if (scene.mode === "dying") {
    g.fillStyle(0xf87171, 0.18 + 0.12 * Math.sin(scene.time.now / 90));
    g.fillRect(BX, BY, BW, BH);
  }
  if (s.hold) mini(g, s.hold, 20, BY, 124, 124, 24, s.canHold ? 1 : 0.35);
  s.queue.slice(0, 3).forEach((k, i) => mini(g, k, 576, BY + i * 106, 124, 96, 22, 1));
}

