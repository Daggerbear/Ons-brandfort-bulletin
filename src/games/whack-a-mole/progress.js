// src/games/whack-a-mole/progress.js
// Your best score and wave, plus the saved game (saved at the start of every wave). Kept on this phone.
// The online leaderboard is separate.
const KEY = "stats:whackamole";
const SAVE_KEY = "save:whackamole";
const RESUME_KEY = "resume:whackamole";

export function readBest() {
  try {
    return { played: 0, best: 0, bestWave: 0, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { played: 0, best: 0, bestWave: 0 };
  }
}

export function saveBest(score, wave) {
  const s = readBest();
  const isNew = score > s.best;
  s.played += 1;
  if (isNew) s.best = score;
  if (wave > s.bestWave) s.bestWave = wave;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  return { ...s, isNew };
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

// the saved game, or null when there is none or it looks damaged
export function readSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!d || d.v !== 1) return null;
    if (!Number.isInteger(d.wave) || d.wave < 1 || d.wave > 999) return null;
    if (!Number.isInteger(d.hearts) || d.hearts < 1 || d.hearts > 5) return null;
    if (!Number.isFinite(d.score) || d.score < 0) return null;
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
