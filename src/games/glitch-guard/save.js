// src/games/glitch-guard/save.js
// Local save for Glitch Guard (this phone only for now). One key, one object.
import { STAGES, CAMPAIGN } from "./data";

const KEY = "glitch_guard_v1";

function fresh() {
  return {
    v: 1,
    cores: 0,
    stars: STAGES.map(() => 0),
    ws: {},
    run: null, // a saved battle: { si, s }
  };
}

export function load() {
  const f = fresh();
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    if (!raw) return f;
    const o = JSON.parse(raw);
    const stars = STAGES.map((_, i) => (o.stars && o.stars[i]) || 0);
    return { ...f, ...o, stars, ws: o.ws || {} };
  } catch {
    return f;
  }
}

export function write(o) {
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {}
}

// How many stages are cleared in a row, counted in campaign order (decides unlocks)
export function clearedCount(o) {
  let n = 0;
  while (n < CAMPAIGN.length && o.stars[CAMPAIGN[n]] > 0) n++;
  return n;
}
