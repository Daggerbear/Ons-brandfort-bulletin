// src/games/brick-breaker/progress.js
// Your best score on this phone. The online leaderboard is separate.
const KEY = "stats:brick-breaker";

export function readBest() {
  try {
    return { played: 0, best: 0, bestLevel: 1, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { played: 0, best: 0, bestLevel: 1 };
  }
}

export function saveBest(score, level) {
  const s = readBest();
  const isNew = score > s.best;
  s.played += 1;
  if (isNew) s.best = score;
  s.bestLevel = Math.max(s.bestLevel, level);
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  return { ...s, isNew };
}
