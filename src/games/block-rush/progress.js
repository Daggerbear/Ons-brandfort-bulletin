// src/games/block-rush/progress.js
// Your best score, the saved game and the controls choice, all kept on this phone.
// The online leaderboard is separate.
const KEY = "stats:blockrush";
const SAVE_KEY = "save:blockrush";
const RESUME_KEY = "resume:blockrush";
const CTRL_KEY = "blockRushControls";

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

// "gesture" (drag, tap, flick) or "pad" (on-screen buttons)
export function getControl() {
  try {
    return localStorage.getItem(CTRL_KEY) === "pad" ? "pad" : "gesture";
  } catch {
    return "gesture";
  }
}

export function cycleControl() {
  const next = getControl() === "gesture" ? "pad" : "gesture";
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

// the raw saved game, or null. The game itself checks it fully before using it.
export function readSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!d || d.v !== 1 || !Array.isArray(d.board) || !Number.isFinite(d.score) || !Number.isFinite(d.lines)) return null;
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
