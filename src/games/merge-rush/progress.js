// src/games/merge-rush/progress.js
// Your best score on this phone, plus the saved game. The online leaderboard is separate.
const KEY = "stats:merge-rush";
const SAVE_KEY = "save:merge-rush";
const RESUME_KEY = "resume:merge-rush";

export function readBest() {
  try {
    return { played: 0, best: 0, bestTier: 1, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { played: 0, best: 0, bestTier: 1 };
  }
}

export function saveBest(score, tier) {
  const s = readBest();
  const isNew = score > s.best;
  s.played += 1;
  if (isNew) s.best = score;
  s.bestTier = Math.max(s.bestTier, tier);
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  return { ...s, isNew };
}

// ---------- the saved game: the exact pile, the score and the next two items ----------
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

// returns the saved game, or null when there is none or it looks damaged
export function readSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!d || d.v !== 1 || !Array.isArray(d.balls)) return null;
    const num = (n) => Number.isFinite(n);
    if (![d.score, d.maxTier, d.cur, d.next].every(num)) return null;
    const balls = d.balls
      .filter((b) => b && [b.tier, b.x, b.y, b.vx, b.vy, b.age].every(num))
      .slice(0, 200);
    return { ...d, balls };
  } catch {
    return null;
  }
}

// the title screen sets this when you pick CONTINUE, and the game scene reads it once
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
