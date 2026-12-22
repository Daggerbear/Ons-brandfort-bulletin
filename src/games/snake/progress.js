// src/games/snake/progress.js
// Your best score, the saved game and the controls choice, all kept on this phone.
// The online leaderboard is separate.
import { COLS, ROWS } from "./engine";

const KEY = "stats:snake";
const SAVE_KEY = "save:snake";
const RESUME_KEY = "resume:snake";
const CTRL_KEY = "snakeControls";

export function readBest() {
  try {
    return { played: 0, best: 0, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { played: 0, best: 0 };
  }
}

export function saveBest(score) {
  const s = readBest();
  const isNew = score > s.best;
  s.played += 1;
  if (isNew) s.best = score;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  return { ...s, isNew };
}

// "swipe" (swipe anywhere) or "pad" (four buttons)
export function getControl() {
  try {
    return localStorage.getItem(CTRL_KEY) === "pad" ? "pad" : "swipe";
  } catch {
    return "swipe";
  }
}

export function cycleControl() {
  const next = getControl() === "swipe" ? "pad" : "swipe";
  try {
    localStorage.setItem(CTRL_KEY, next);
  } catch {}
  return next;
}

export function writeSave(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {}
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {}
}

const cell = (c) =>
  c && Number.isInteger(c.x) && Number.isInteger(c.y) && c.x >= 0 && c.x < COLS && c.y >= 0 && c.y < ROWS;

// the saved game, or null when there is none or it looks damaged
export function readSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!d || d.v !== 1 || !Array.isArray(d.snake) || d.snake.length < 2 || d.snake.length > COLS * ROWS) return null;
    if (!d.snake.every(cell) || !cell(d.food) || !d.dir) return null;
    if (![d.score, d.eaten, d.combo, d.since, d.steps].every(Number.isFinite)) return null;
    if (Math.abs(d.dir.x) + Math.abs(d.dir.y) !== 1) return null;
    const keys = new Set(d.snake.map((c) => `${c.x},${c.y}`));
    if (keys.size !== d.snake.length) return null;
    return d;
  } catch {
    return null;
  }
}

// the menu sets this when you pick CONTINUE, and the game reads it once
export function setResume(on) {
  try {
    if (on) sessionStorage.setItem(RESUME_KEY, "1");
    else sessionStorage.removeItem(RESUME_KEY);
  } catch {}
}

export function takeResume() {
  try {
    const v = sessionStorage.getItem(RESUME_KEY) === "1";
    sessionStorage.removeItem(RESUME_KEY);
    return v;
  } catch {
    return false;
  }
}
