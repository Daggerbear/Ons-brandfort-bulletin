// src/games/sudoku/progress.js
// Your best times, the difficulty you picked and the saved game, all kept on this phone.
import { DIFFS } from "./game";

const KEY = "stats:sudoku";
const SAVE_KEY = "save:sudoku";
const RESUME_KEY = "resume:sudoku";
const DIFF_KEY = "sudokuDifficulty";

export function readStats() {
  try {
    return { played: 0, solved: 0, best: {}, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { played: 0, solved: 0, best: {} };
  }
}

// call when a puzzle is solved. Returns { isNew, best } for that difficulty.
export function saveSolve(diff, seconds) {
  const s = readStats();
  s.played += 1;
  s.solved += 1;
  const old = s.best[diff];
  const isNew = !old || seconds < old;
  if (isNew) s.best[diff] = seconds;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  return { isNew, best: s.best[diff] };
}

export function getDiff() {
  try {
    const d = localStorage.getItem(DIFF_KEY);
    return DIFFS.includes(d) ? d : "easy";
  } catch {
    return "easy";
  }
}

export function cycleDiff() {
  const next = DIFFS[(DIFFS.indexOf(getDiff()) + 1) % DIFFS.length];
  try {
    localStorage.setItem(DIFF_KEY, next);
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

// the raw saved game, or null. The game checks it fully before using it.
export function readSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    return d && d.v === 1 && typeof d.vals === "string" ? d : null;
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

export const fmtTime = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
