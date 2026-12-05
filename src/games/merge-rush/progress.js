// src/games/merge-rush/progress.js
// Your best score on this phone. The online leaderboard is separate.
const KEY = "stats:merge-rush";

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
