// src/games/snake/view.js
// How Snake looks: the board, the button pad and the moving picture drawn every frame.
import { COLS, ROWS, DIRS, BONUS_LIFE } from "./engine";
import { FONT } from "../core/ui";

const style = (size, color = "#ffffff") => ({ fontFamily: FONT, fontSize: `${size}px`, color });

export const W = 720;
export const H = 1280;
export const CELL = 32;
export const BX = 40;
export const BY = 190;
export const BW = CELL * COLS;
export const HEAD = 0x22d3ee;
export const TAIL = 0xa855f7;

export const mix = (a, b, t) => {
  const ch = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};
export const px = (c) => BX + (c.x + 0.5) * CELL;
export const py = (c) => BY + (c.y + 0.5) * CELL;

// the board: dark panel, checker squares and a neon border
export function buildBoard(scene) {
  scene.add.rectangle(W / 2, H / 2, W, H, 0x060912).setDepth(0);
  scene.add.circle(W / 2, 520, 560, 0x0e7490, 0.14).setDepth(0);
  scene.add.circle(640, 1150, 380, 0x6d28d9, 0.12).setDepth(0);
  const g = scene.add.graphics().setDepth(1);
  g.fillStyle(0x0a0f1d, 0.97);
  g.fillRoundedRect(BX - 12, BY - 12, BW + 24, BW + 24, 22);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if ((x + y) % 2) continue;
      g.fillStyle(0x0d1628, 1);
      g.fillRect(BX + x * CELL, BY + y * CELL, CELL, CELL);
    }
  }
  g.lineStyle(20, TAIL, 0.07);
  g.strokeRoundedRect(BX - 12, BY - 12, BW + 24, BW + 24, 22);
  g.lineStyle(10, HEAD, 0.16);
  g.strokeRoundedRect(BX - 12, BY - 12, BW + 24, BW + 24, 22);
  g.lineStyle(3, HEAD, 0.95);
  g.strokeRoundedRect(BX - 12, BY - 12, BW + 24, BW + 24, 22);
}

// the four buttons for the Buttons control choice
export function buildPad(scene) {
  const mk = (x, y, label, dir) => {
    const g = scene.add.graphics().setDepth(5);
    const paint = (on) => {
      g.clear();
      g.fillStyle(on ? 0x164e63 : 0x0b1424, 0.95);
      g.fillRoundedRect(x, y, 120, 120, 24);
      g.lineStyle(3, HEAD, on ? 1 : 0.6);
      g.strokeRoundedRect(x, y, 120, 120, 24);
    };
    paint(false);
    scene.add.text(x + 60, y + 60, label, style(54, "#a5f3fc")).setOrigin(0.5).setDepth(6);
    const z = scene.add.zone(x + 60, y + 60, 120, 120).setInteractive().setDepth(8);
    z.on("pointerdown", () => {
      paint(true);
      scene.turn(dir);
    });
    z.on("pointerup", () => paint(false));
    z.on("pointerout", () => paint(false));
  };
  mk(300, 880, "▲", DIRS.up);
  mk(160, 1000, "◀", DIRS.left);
  mk(440, 1000, "▶", DIRS.right);
  mk(300, 1120, "▼", DIRS.down);
}

// apples and the snake, sliding between its last square and its new one
export function drawFrame(scene) {
  const g = scene.gfx;
  const st = scene.st;
  const now = scene.time.now;
  g.clear();

  // apples
  const pulse = 1 + Math.sin(now / 170) * 0.08;
  const f = st.food;
  if (f) {
    const x = px(f);
    const y = py(f);
    g.fillStyle(0xf43f5e, 0.16);
    g.fillCircle(x, y, CELL * 0.95 * pulse);
    g.fillStyle(0xf43f5e, 0.28);
    g.fillCircle(x, y, CELL * 0.62 * pulse);
    g.fillStyle(0xfb3b5f, 1);
    g.fillCircle(x, y, CELL * 0.34 * pulse);
    g.fillStyle(0xffffff, 0.75);
    g.fillCircle(x - 4, y - 5, 3.5);
    g.lineStyle(3, 0x4ade80, 1);
    g.lineBetween(x, y - 10, x + 4, y - 17);
  }
  const b = st.bonus;
  if (b) {
    const x = px(b);
    const y = py(b);
    const blink = b.ttl < 12 && Math.floor(now / 110) % 2 === 0;
    g.fillStyle(0xfacc15, blink ? 0.08 : 0.2);
    g.fillCircle(x, y, CELL * 1.05 * pulse);
    g.fillStyle(0xfde047, blink ? 0.4 : 1);
    g.fillCircle(x, y, CELL * 0.38 * pulse);
    g.fillStyle(0xffffff, 0.8);
    g.fillCircle(x - 4, y - 5, 3.5);
    g.lineStyle(4, 0xfde047, 0.9);
    g.beginPath();
    g.arc(x, y, CELL * 0.66, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (b.ttl / BONUS_LIFE), false);
    g.strokePath();
  }

  // the snake, sliding between its last square and its new one
  const t = Math.min(1, Math.max(0, scene.frac));
  const n = st.snake.length;
  const pts = st.snake.map((c, i) => {
    const o = scene.from[Math.min(i, scene.from.length - 1)] || c;
    return { x: px(o) + (px(c) - px(o)) * t, y: py(o) + (py(c) - py(o)) * t };
  });
  const flash = scene.mode === "dying" && Math.floor(now / 90) % 2 === 0;
  g.fillStyle(HEAD, 0.14);
  g.fillCircle(pts[0].x, pts[0].y, CELL * 1.05);
  for (let i = n - 1; i >= 0; i--) {
    const p = pts[i];
    const k = n > 1 ? i / (n - 1) : 0;
    const r = CELL * (0.46 - 0.12 * k);
    const col = flash ? 0xf87171 : mix(HEAD, TAIL, k);
    if (i < n - 1) {
      g.lineStyle(r * 2, col, 1);
      g.lineBetween(p.x, p.y, pts[i + 1].x, pts[i + 1].y);
    }
    g.fillStyle(col, 1);
    g.fillCircle(p.x, p.y, r);
  }
  // eyes look where the snake is going
  const d = st.queue.length ? st.queue[0] : st.dir;
  const h = pts[0];
  const sx = -d.y;
  const sy = d.x;
  [-1, 1].forEach((side) => {
    const ex = h.x + d.x * 6 + sx * side * 7;
    const ey = h.y + d.y * 6 + sy * side * 7;
    g.fillStyle(0xffffff, 1);
    g.fillCircle(ex, ey, 5.5);
    g.fillStyle(0x0b1020, 1);
    g.fillCircle(ex + d.x * 2, ey + d.y * 2, 2.8);
  });
}
