// src/games/core/stats.js
// Simple per-game stats kept on the phone (wins, streak, best score).
// These are not shared between devices yet, so they are for fun only, not for prizes.

const blank = { played: 0, wins: 0, streak: 0, bestStreak: 0, best: null };

export function readStats(game) {
  try {
    return { ...blank, ...JSON.parse(localStorage.getItem(`stats:${game}`) || "{}") };
  } catch {
    return { ...blank };
  }
}

// score: lower is better (e.g. shots needed to win); pass null for a loss
export function recordResult(game, { won, score = null }) {
  const s = readStats(game);
  s.played += 1;
  if (won) {
    s.wins += 1;
    s.streak += 1;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    if (score != null && (s.best == null || score < s.best)) s.best = score;
  } else {
    s.streak = 0;
  }
  try {
    localStorage.setItem(`stats:${game}`, JSON.stringify(s));
  } catch {}
  return s;
}
