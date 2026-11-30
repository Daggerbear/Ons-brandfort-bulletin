// src/games/brick-breaker/upgrades.js
// The upgrades you pick between levels. max = how many times each can be taken.
export const UPGRADES = {
  wide: { max: 3 }, // paddle 12% wider each
  life: { max: 3 }, // +1 life
  slow: { max: 3 }, // ball 7% slower each
  twin: { max: 1 }, // start every serve with two balls
  luck: { max: 3 }, // more power-up drops
  score: { max: 2 }, // +25% points each
};

// pick up to 3 different upgrades that are not maxed out yet
export function offerUpgrades(have, rng = Math.random) {
  const open = Object.keys(UPGRADES).filter((id) => (have[id] || 0) < UPGRADES[id].max);
  for (let i = open.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [open[i], open[j]] = [open[j], open[i]];
  }
  return open.slice(0, 3);
}
