// src/games/whack-a-mole/view.js
// The garden, the 12 holes and the bars at the top.
import { COLS, HOLES } from "./engine";
import { FONT } from "../core/ui";

export const W = 720;
export const H = 1280;
export const COL_X = [160, 360, 560];
export const ROW_Y = [470, 685, 900, 1115];
export const CELL_W = 190;
export const CELL_H = 200;
const DIRT = 0x2b1a10;
const RIM = 0x4a2f1b;

export const holeX = (i) => COL_X[i % COLS];
export const holeY = (i) => ROW_Y[Math.floor(i / COLS)] + 30; // the line the creature rises from
// which hole is at this screen point, or -1
export function holeAt(x, y) {
  for (let i = 0; i < HOLES; i++) {
    if (Math.abs(x - holeX(i)) <= CELL_W / 2 + 6 && Math.abs(y - (holeY(i) - 30)) <= CELL_H / 2 + 8) return i;
  }
  return -1;
}

const txt = (size, color = "#ffffff") => ({ fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: "bold" });

export function buildGarden(scene) {
  scene.add.rectangle(W / 2, H / 2, W, H, 0x0a1020).setDepth(0);
  scene.add.circle(W / 2, 380, 520, 0x14532d, 0.2).setDepth(0);
  scene.add.circle(100, 1200, 340, 0x6d28d9, 0.14).setDepth(0);
  // night sky
  for (let i = 0; i < 26; i++) {
    const st = scene.add.circle((i * 211) % W, 20 + ((i * 97) % 300), 1.5 + (i % 3), 0xffffff, 0.5).setDepth(0);
    scene.tweens.add({ targets: st, alpha: 0.12, duration: 900 + (i % 5) * 400, yoyo: true, repeat: -1, delay: i * 70 });
  }
  const back = scene.add.graphics().setDepth(1);
  const front = scene.add.graphics().setDepth(3);
  // grass strip behind the holes
  back.fillStyle(0x15803d, 0.18);
  back.fillRoundedRect(20, 350, W - 40, 900, 36);
  for (let i = 0; i < HOLES; i++) {
    const cx = holeX(i);
    const hy = holeY(i);
    const cy = hy - 30;
    back.fillStyle(DIRT, 1);
    back.fillRoundedRect(cx - CELL_W / 2, cy - CELL_H / 2, CELL_W, CELL_H, 22);
    back.lineStyle(2, 0x65a30d, 0.35);
    back.strokeRoundedRect(cx - CELL_W / 2, cy - CELL_H / 2, CELL_W, CELL_H, 22);
    back.fillStyle(0x0a0603, 1); // the hole
    back.fillEllipse(cx, hy, 148, 50);
    // in front: dirt hides everything below the hole line, then a lip
    front.fillStyle(DIRT, 1);
    front.fillRect(cx - CELL_W / 2 + 1, hy, CELL_W - 2, cy + CELL_H / 2 - hy - 11);
    front.fillRoundedRect(cx - CELL_W / 2, cy + CELL_H / 2 - 40, CELL_W, 40, { tl: 0, tr: 0, bl: 22, br: 22 });
    front.lineStyle(7, RIM, 1);
    front.beginPath();
    for (let k = 0; k <= 16; k++) {
      const a = (k * Math.PI) / 16;
      const px = cx + Math.cos(a) * 74;
      const py = hy + Math.sin(a) * 25;
      if (k === 0) front.moveTo(px, py);
      else front.lineTo(px, py);
    }
    front.strokePath();
    front.lineStyle(2, 0x65a30d, 0.35);
    front.strokeRoundedRect(cx - CELL_W / 2, cy - CELL_H / 2, CELL_W, CELL_H, 22);
    // tufts of grass
    front.lineStyle(3, 0x4ade80, 0.8);
    [-62, -50, 54, 66].forEach((o, k) => {
      front.lineBetween(cx + o, hy + 36, cx + o - 5, hy + 22 - (k % 2) * 4);
      front.lineBetween(cx + o, hy + 36, cx + o + 5, hy + 24);
    });
  }
}

export function buildHud(scene) {
  const T = scene.T;
  scene.scoreText = scene.add.text(W / 2, 70, "0", { ...txt(76), stroke: "#14532d", strokeThickness: 8 }).setOrigin(0.5).setDepth(6);
  scene.comboText = scene.add.text(W / 2, 136, "", txt(28, "#fde047")).setOrigin(0.5).setDepth(6);
  scene.waveText = scene.add.text(W - 44, 174, "", txt(30, "#86efac")).setOrigin(1, 0.5).setDepth(6);
  scene.timeText = scene.add.text(40, 228, "", txt(24, "#94a3b8")).setOrigin(0, 0.5).setDepth(6);
  scene.goalText = scene.add.text(W - 40, 228, "", txt(24, "#94a3b8")).setOrigin(1, 0.5).setDepth(6);
  scene.fxText = scene.add.text(W / 2, 306, "", txt(28, "#fde047")).setOrigin(0.5).setDepth(6);
  scene.bannerTop = scene.add.text(W / 2, 560, "", { ...txt(92), stroke: "#14532d", strokeThickness: 10, align: "center" }).setOrigin(0.5).setDepth(20).setAlpha(0);
  scene.bannerSub = scene.add.text(W / 2, 680, "", { ...txt(34, "#e2e8f0"), align: "center", wordWrap: { width: 620 }, lineSpacing: 10 }).setOrigin(0.5, 0).setDepth(20).setAlpha(0);
  scene.hud = scene.add.graphics().setDepth(6);
  scene.gfx = scene.add.graphics().setDepth(2);
  return T;
}

const heart = (g, x, y, s, color, alpha = 1) => {
  g.fillStyle(color, alpha);
  g.fillCircle(x - 0.5 * s, y - 0.3 * s, 0.55 * s);
  g.fillCircle(x + 0.5 * s, y - 0.3 * s, 0.55 * s);
  g.fillTriangle(x - 1.03 * s, y - 0.05 * s, x + 1.03 * s, y - 0.05 * s, x, y + 1.15 * s);
};

// hearts and the two bars. Called every frame.
export function drawHud(scene) {
  const g = scene.hud;
  const s = scene.s;
  g.clear();
  const slots = Math.max(3, s.hearts);
  for (let i = 0; i < slots; i++) heart(g, 56 + i * 44, 172, 16, i < s.hearts ? 0xef4444 : 0x475569, i < s.hearts ? 1 : 0.5);
  // time bar
  const f = Math.max(0, Math.min(1, s.timeLeft / (s.cfg.time * 1000)));
  const col = f > 0.5 ? 0x4ade80 : f > 0.25 ? 0xfacc15 : 0xef4444;
  g.fillStyle(0x1e293b, 1);
  g.fillRoundedRect(40, 198, 640, 16, 8);
  if (f > 0) {
    g.fillStyle(col, 1);
    g.fillRoundedRect(40, 198, Math.max(16, 640 * f), 16, 8);
  }
  // quota bar, or the boss's health on a boss wave
  g.fillStyle(0x1e293b, 1);
  g.fillRoundedRect(40, 242, 640, 14, 7);
  if (s.cfg.boss) {
    const b = s.holes.find((h) => h && h.kind === "boss");
    const hp = b ? b.hp : s.stats.bosses > 0 && s.phase === "clear" ? 0 : s.cfg.bossHp;
    const pf = Math.max(0, Math.min(1, hp / s.cfg.bossHp));
    if (pf > 0) {
      g.fillStyle(0xa855f7, 1);
      g.fillRoundedRect(40, 242, Math.max(14, 640 * pf), 14, 7);
    }
  } else {
    const pf = Math.min(1, s.count / s.cfg.quota);
    if (pf > 0) {
      g.fillStyle(0x22d3ee, 1);
      g.fillRoundedRect(40, 242, Math.max(14, 640 * pf), 14, 7);
    }
  }
}
