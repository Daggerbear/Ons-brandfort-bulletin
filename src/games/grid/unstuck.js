// src/games/grid/unstuck.js
// A safe place to stand in every area, for when you get stuck behind something.
import { areaOf } from "./data";

const SAFE = {
  town: [800, 930],
  yard: [2480, 990],
  home: [5240, 640],
  cafe: [6240, 640],
  hall: [7240, 640],
  green: [8240, 640],
  mine: [9240, 640],
};

export function unstuck(store) {
  const s = store.s;
  const id = areaOf(s.x).id;
  [s.x, s.y] = SAFE[id] || SAFE.town;
  store.stick = null;
  store.teleported = true; // the scene forgets where it was walking to
  return id;
}
