// src/games/grid/food.js
// Food you keep from harvests. Eat it in the mine to get your energy back.
import { CROPS2 } from "./farm";

export const MAX_ENERGY = 100;
export const FOOD_PER_HARVEST = 1; // how many you keep for yourself each time you harvest a field
export const energyOf = (c) => Math.min(60, Math.round(5 + c.sell * 0.7));
export const FOODS = CROPS2.map((c) => ({ id: c.id, en: c.en, af: c.af, energy: energyOf(c) }));
export const foodOf = (id) => FOODS.find((f) => f.id === id);
export const foodStock = (s) => FOODS.map((f) => ({ ...f, n: s.food?.[f.id] || 0 })).filter((f) => f.n > 0);

// returns true when something was eaten
export function eat(store, id) {
  const s = store.s;
  const run = store.run;
  const f = foodOf(id);
  if (!f || !run || (s.food?.[id] || 0) < 1 || run.energy >= MAX_ENERGY) return false;
  s.food[id] -= 1;
  run.energy = Math.min(MAX_ENERGY, run.energy + f.energy);
  store.sfx.push("pop");
  return true;
}
