// src/games/sudoku/view.js
// How Sudoku looks: the neon board, the number pad and the tool buttons.
import { ROW, COL, BOX, sees, hasNote, counts } from "./game";
import { FONT } from "../core/ui";

export const W = 720;
export const H = 1280;
export const CELL = 72;
export const BX = 36;
export const BY = 210;
export const BW = CELL * 9;
export const PAD_Y = 900;
export const TOOL_Y = 1034;
const CYAN = 0x22d3ee;
const PURPLE = 0xa855f7;

export const cellX = (i) => BX + COL(i) * CELL;
export const cellY = (i) => BY + ROW(i) * CELL;
export const cellAt = (x, y) => {
  if (x < BX || y < BY || x >= BX + BW || y >= BY + BW) return -1;
  return Math.floor((y - BY) / CELL) * 9 + Math.floor((x - BX) / CELL);
};

const txt = (size, color = "#ffffff") => ({ fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: "bold" });

// lines and the pool of text objects, built once
export function buildBoard(scene) {
  scene.add.rectangle(W / 2, H / 2, W, H, 0x070914).setDepth(0);
  scene.add.circle(W / 2, 520, 540, 0x6d28d9, 0.12).setDepth(0);
  scene.add.circle(620, 1180, 340, 0x0e7490, 0.1).setDepth(0);
  scene.cellGfx = scene.add.graphics().setDepth(1);
  const g = scene.add.graphics().setDepth(2);
  g.lineStyle(1, 0x334155, 0.9);
  for (let k = 1; k < 9; k++) {
    if (k % 3 === 0) continue;
    g.lineBetween(BX + k * CELL, BY, BX + k * CELL, BY + BW);
    g.lineBetween(BX, BY + k * CELL, BX + BW, BY + k * CELL);
  }
  g.lineStyle(3, PURPLE, 0.95);
  [3, 6].forEach((k) => {
    g.lineBetween(BX + k * CELL, BY, BX + k * CELL, BY + BW);
    g.lineBetween(BX, BY + k * CELL, BX + BW, BY + k * CELL);
  });
  g.lineStyle(14, PURPLE, 0.1);
  g.strokeRoundedRect(BX - 4, BY - 4, BW + 8, BW + 8, 10);
  g.lineStyle(4, CYAN, 0.95);
  g.strokeRoundedRect(BX - 3, BY - 3, BW + 6, BW + 6, 8);
  scene.valText = [];
  scene.noteText = [];
  for (let i = 0; i < 81; i++) {
    const cx = cellX(i) + CELL / 2;
    const cy = cellY(i) + CELL / 2;
    scene.valText.push(scene.add.text(cx, cy + 1, "", txt(46)).setOrigin(0.5).setDepth(3));
    scene.noteText.push(
      scene.add.text(cx, cy, "", { fontFamily: "monospace", fontSize: "19px", color: "#94a3b8", align: "center", lineSpacing: -2 }).setOrigin(0.5).setDepth(3)
    );
  }
  scene.padGfx = scene.add.graphics().setDepth(4);
  scene.padText = [];
  for (let n = 1; n <= 9; n++) {
    const x = 21 + (n - 1) * 76 + 35;
    scene.padText.push({
      num: scene.add.text(x, PAD_Y + 38, String(n), txt(46, "#e0f2fe")).setOrigin(0.5).setDepth(5),
      left: scene.add.text(x, PAD_Y + 82, "", txt(20, "#64748b")).setOrigin(0.5).setDepth(5),
    });
  }
  scene.toolGfx = scene.add.graphics().setDepth(4);
  scene.toolText = [0, 1, 2, 3].map((k) => scene.add.text(10 + k * 180 + 80, TOOL_Y + 46, "", txt(27, "#e0f2fe")).setOrigin(0.5).setDepth(5));
}

// the squares: colours for the selected square, its row/column/box, the same number, and mistakes
export function paintCells(scene) {
  const s = scene.g;
  const sel = scene.sel;
  const g = scene.cellGfx;
  g.clear();
  const selVal = sel >= 0 ? s.vals[sel] : 0;
  for (let i = 0; i < 81; i++) {
    let c = BOX(i) % 2 ? 0x0e1122 : 0x0a0d1c;
    let a = 1;
    if (sel >= 0 && (sees(sel, i) || i === sel)) c = 0x1b2145;
    if (selVal && s.vals[i] === selVal) {
      c = 0x4c1d95;
      a = 0.9;
    }
    if (s.vals[i] && s.vals[i] !== s.sol[i]) c = 0x7f1d1d;
    if (i === sel) c = 0x0e7490;
    g.fillStyle(c, a);
    g.fillRect(cellX(i), cellY(i), CELL, CELL);
  }
  if (sel >= 0) {
    g.lineStyle(3, CYAN, 1);
    g.strokeRect(cellX(sel) + 1.5, cellY(sel) + 1.5, CELL - 3, CELL - 3);
  }
}

// the numbers and pencil notes in each square
export function paintValues(scene) {
  const s = scene.g;
  for (let i = 0; i < 81; i++) {
    const v = s.vals[i];
    const t = scene.valText[i];
    t.setText(v ? String(v) : "");
    const wrong = v && v !== s.sol[i];
    t.setColor(wrong ? "#fca5a5" : s.puzzle[i] ? "#e2e8f0" : s.locked[i] ? "#fde047" : "#67e8f9");
    const nt = scene.noteText[i];
    if (v || !s.notes[i]) {
      nt.setText("");
    } else {
      const rows = [];
      for (let r = 0; r < 3; r++) rows.push([1, 2, 3].map((c) => (hasNote(s, i, r * 3 + c) ? String(r * 3 + c) : " ")).join(" "));
      nt.setText(rows.join("\n"));
    }
  }
}

export function paintPad(scene) {
  const s = scene.g;
  const c = counts(s);
  const g = scene.padGfx;
  g.clear();
  for (let n = 1; n <= 9; n++) {
    const x = 21 + (n - 1) * 76;
    const done = c[n] >= 9;
    g.fillStyle(done ? 0x0b1020 : scene.noteMode ? 0x3b0764 : 0x111a33, 1);
    g.fillRoundedRect(x, PAD_Y, 70, 104, 14);
    g.lineStyle(2, done ? 0x1e293b : scene.noteMode ? PURPLE : CYAN, done ? 0.6 : 0.8);
    g.strokeRoundedRect(x, PAD_Y, 70, 104, 14);
    scene.padText[n - 1].num.setAlpha(done ? 0.2 : 1);
    scene.padText[n - 1].left.setText(done ? "" : String(9 - c[n]));
  }
}

export function paintTools(scene, T) {
  const s = scene.g;
  const g = scene.toolGfx;
  g.clear();
  const labels = [T.undo, T.erase, T.notes, T.hint.replace("{n}", s.hints)];
  labels.forEach((label, k) => {
    const on = k === 2 && scene.noteMode;
    const off = (k === 3 && s.hints <= 0) || (k === 0 && !s.history.length);
    g.fillStyle(on ? 0x6d28d9 : 0x111a33, 1);
    g.fillRoundedRect(10 + k * 180, TOOL_Y, 160, 92, 16);
    g.lineStyle(2, on ? 0xd8b4fe : CYAN, off ? 0.25 : 0.8);
    g.strokeRoundedRect(10 + k * 180, TOOL_Y, 160, 92, 16);
    scene.toolText[k].setText(label).setAlpha(off ? 0.3 : 1);
  });
}
