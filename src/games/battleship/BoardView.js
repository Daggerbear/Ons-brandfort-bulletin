// src/games/battleship/BoardView.js
// Draws one 10x10 board: panel, grid, ships, hit and miss marks, ghost ship and aim reticle.
import { SIZE, cellsOf, isSunk } from "./engine";

const ACCENT = {
  carrier: 0x22d3ee,
  battleship: 0x60a5fa,
  cruiser: 0xa78bfa,
  submarine: 0x2dd4bf,
  destroyer: 0xfbbf24,
};

// the ship hull as points along (u = length 0..1, v = width 0..1), pointed at the bow
const HULL = [[0, 0.14], [0.78, 0], [1, 0.5], [0.78, 1], [0, 0.86]];

function polygon(g, pts, fill, fillAlpha, line, lineAlpha, lineWidth) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.closePath();
  if (fill != null) {
    g.fillStyle(fill, fillAlpha);
    g.fillPath();
  }
  if (line != null) {
    g.lineStyle(lineWidth, line, lineAlpha);
    g.strokePath();
  }
}

export class BoardView {
  constructor(scene, ox, oy, cell) {
    this.scene = scene;
    this.ox = ox;
    this.oy = oy;
    this.cell = cell;
    this.span = cell * SIZE;

    this.base = scene.add.graphics().setDepth(1);
    this.dyn = scene.add.graphics().setDepth(2);
    this.reticle = scene.add.graphics().setDepth(3).setVisible(false);
    this.parts = [this.base, this.dyn];

    this.drawBase();
    this.drawReticle();
  }

  drawBase() {
    const { base: g, ox, oy, cell, span } = this;
    g.fillStyle(0x03101f, 0.88);
    g.fillRoundedRect(ox - 12, oy - 12, span + 24, span + 24, 20);
    g.lineStyle(3, 0x22d3ee, 0.55);
    g.strokeRoundedRect(ox - 12, oy - 12, span + 24, span + 24, 20);
    g.lineStyle(1.5, 0x0f4c75, 0.9);
    for (let i = 0; i <= SIZE; i++) {
      g.lineBetween(ox + i * cell, oy, ox + i * cell, oy + span);
      g.lineBetween(ox, oy + i * cell, ox + span, oy + i * cell);
    }
  }

  drawReticle() {
    const g = this.reticle;
    const r = this.cell * 0.42;
    g.lineStyle(Math.max(2, this.cell * 0.07), 0xfde047, 1);
    g.strokeCircle(0, 0, r);
    g.lineBetween(-r * 1.35, 0, -r * 0.55, 0);
    g.lineBetween(r * 0.55, 0, r * 1.35, 0);
    g.lineBetween(0, -r * 1.35, 0, -r * 0.55);
    g.lineBetween(0, r * 0.55, 0, r * 1.35);
    this.scene.tweens.add({
      targets: g,
      scale: 1.18,
      duration: 480,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  // which cell is under this point (null if it is off the board)
  cellAt(px, py) {
    const [x, y] = this.rawCell(px, py);
    return x >= 0 && y >= 0 && x < SIZE && y < SIZE ? [x, y] : null;
  }

  rawCell(px, py) {
    return [Math.floor((px - this.ox) / this.cell), Math.floor((py - this.oy) / this.cell)];
  }

  center(x, y) {
    return [this.ox + (x + 0.5) * this.cell, this.oy + (y + 0.5) * this.cell];
  }

  shipCenter(ship) {
    return this.center(ship.x + (ship.h ? (ship.len - 1) / 2 : 0), ship.y + (ship.h ? 0 : (ship.len - 1) / 2));
  }

  setAim(x, y) {
    if (x == null) {
      this.reticle.setVisible(false);
      return;
    }
    const [cx, cy] = this.center(x, y);
    this.reticle.setPosition(cx, cy).setVisible(true);
  }

  setVisible(v) {
    this.parts.forEach((p) => p.setVisible(v));
    if (!v) this.reticle.setVisible(false);
  }

  // ships: all ships to draw. showShips false = only reveal ships that have been sunk (enemy board)
  render({ ships = [], shots = {}, showShips = true, ghost = null }) {
    const g = this.dyn;
    g.clear();
    for (const s of ships) {
      const sunk = isSunk(s, shots);
      if (showShips || sunk) this.drawShip(g, s, sunk ? "sunk" : "ok");
    }
    for (const k in shots) {
      const [x, y] = k.split(",").map(Number);
      this.drawMark(g, x, y, shots[k]);
    }
    if (ghost) this.drawShip(g, ghost.ship, ghost.ok ? "ghostOk" : "ghostBad");
  }

  drawMark(g, x, y, hit) {
    const [cx, cy] = this.center(x, y);
    const c = this.cell;
    if (hit) {
      g.fillStyle(0xf97316, 0.95);
      g.fillCircle(cx, cy, c * 0.3);
      g.fillStyle(0xfde047, 1);
      g.fillCircle(cx, cy, c * 0.15);
      g.lineStyle(Math.max(1.5, c * 0.04), 0xef4444, 1);
      g.strokeCircle(cx, cy, c * 0.34);
    } else {
      g.lineStyle(Math.max(1.5, c * 0.05), 0x7dd3fc, 0.8);
      g.strokeCircle(cx, cy, c * 0.2);
      g.fillStyle(0x7dd3fc, 0.7);
      g.fillCircle(cx, cy, c * 0.06);
    }
  }

  drawShip(g, s, mode) {
    const { ox, oy, cell } = this;
    const inset = cell * 0.09;
    const W = cell * 0.74;
    const L = s.len * cell - inset * 2;
    const across = (cell - W) / 2;
    const x0 = ox + s.x * cell + (s.h ? inset : across);
    const y0 = oy + s.y * cell + (s.h ? across : inset);
    const P = (u, v) => (s.h ? [x0 + u * L, y0 + v * W] : [x0 + v * W, y0 + u * L]);

    const accent = ACCENT[s.id] || 0x22d3ee;
    let fill = 0x0b2a40;
    let fillA = 0.96;
    let line = accent;
    if (mode === "sunk") {
      fill = 0x2a0f12;
      line = 0xf87171;
    } else if (mode === "ghostOk") {
      fill = 0x4ade80;
      fillA = 0.35;
      line = 0x4ade80;
    } else if (mode === "ghostBad") {
      fill = 0xf87171;
      fillA = 0.3;
      line = 0xf87171;
    }
    polygon(g, HULL.map(([u, v]) => P(u, v)), fill, fillA, line, 1, Math.max(2, cell * 0.05));
    if (mode !== "ok") return;

    // deck detail: centre stripe, bridge and gun turrets
    const a = P(0.08, 0.5);
    const b = P(0.7, 0.5);
    g.lineStyle(1.5, accent, 0.5);
    g.lineBetween(a[0], a[1], b[0], b[1]);
    polygon(g, [P(0.1, 0.3), P(0.24, 0.3), P(0.24, 0.7), P(0.1, 0.7)], 0xe0f2fe, 0.35, null, 0, 0);
    const turrets = Math.min(3, s.len - 1);
    for (let i = 0; i < turrets; i++) {
      const [tx, ty] = P(turrets === 1 ? 0.5 : 0.34 + i * (0.4 / (turrets - 1)), 0.5);
      g.fillStyle(accent, 0.85);
      g.fillCircle(tx, ty, cell * 0.1);
    }
  }
}
