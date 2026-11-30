// src/games/battleship/engine.js
// Pure game rules and the AI. No Phaser, no React, so it can be reused for online play later.

export const SIZE = 10;
export const FLEET = [
  { id: "carrier", len: 5 },
  { id: "battleship", len: 4 },
  { id: "cruiser", len: 3 },
  { id: "submarine", len: 3 },
  { id: "destroyer", len: 2 },
];
export const LEVEL_COUNT = 5;

// chance the AI plays its best move instead of a random one, per level (1 to 5)
const SKILL = [0.15, 0.45, 0.7, 0.9, 1];

export const key = (x, y) => `${x},${y}`;
export const inBounds = (x, y, size = SIZE) => x >= 0 && y >= 0 && x < size && y < size;

// a ship is { id, len, x, y, h }  (x, y = top-left cell, h = horizontal)
export const cellsOf = (s) =>
  Array.from({ length: s.len }, (_, i) => (s.h ? [s.x + i, s.y] : [s.x, s.y + i]));

export function canPlace(ships, ship, size = SIZE) {
  const taken = new Set();
  ships.forEach((s) => cellsOf(s).forEach(([x, y]) => taken.add(key(x, y))));
  return cellsOf(ship).every(([x, y]) => inBounds(x, y, size) && !taken.has(key(x, y)));
}

export function randomFleet(size = SIZE, rng = Math.random) {
  for (let round = 0; round < 50; round++) {
    const ships = [];
    let failed = false;
    for (const f of FLEET) {
      let placed = false;
      for (let tries = 0; tries < 200 && !placed; tries++) {
        const ship = { id: f.id, len: f.len, h: rng() < 0.5, x: 0, y: 0 };
        ship.x = Math.floor(rng() * (ship.h ? size - f.len + 1 : size));
        ship.y = Math.floor(rng() * (ship.h ? size : size - f.len + 1));
        if (canPlace(ships, ship, size)) {
          ships.push(ship);
          placed = true;
        }
      }
      if (!placed) {
        failed = true;
        break;
      }
    }
    if (!failed) return ships;
  }
  return [];
}

// shots is { "x,y": true (hit) | false (miss) }
export const isSunk = (ship, shots) => cellsOf(ship).every(([x, y]) => shots[key(x, y)] === true);
export const shipAt = (ships, x, y) =>
  ships.find((s) => cellsOf(s).some(([cx, cy]) => cx === x && cy === y)) || null;

// Fire at (x, y). Updates shots. Returns null if that cell was already shot.
export function shoot(ships, shots, x, y) {
  const k = key(x, y);
  if (shots[k] !== undefined) return null;
  const ship = shipAt(ships, x, y);
  shots[k] = !!ship;
  const sunk = ship && isSunk(ship, shots) ? ship : null;
  return { hit: !!ship, ship, sunk, allSunk: ships.every((s) => isSunk(s, shots)) };
}

// The AI only uses what a real player could see: its own shots and which ships are sunk.
export function aiPick(ships, shots, level, size = SIZE, rng = Math.random) {
  const free = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (shots[key(x, y)] === undefined) free.push([x, y]);
  if (!free.length) return null;

  const skill = SKILL[Math.max(1, Math.min(LEVEL_COUNT, level)) - 1];
  if (rng() > skill) return free[Math.floor(rng() * free.length)];

  const sunkCells = new Set();
  const remaining = [];
  ships.forEach((s) => {
    if (isSunk(s, shots)) cellsOf(s).forEach(([x, y]) => sunkCells.add(key(x, y)));
    else remaining.push(s.len);
  });

  // count every way the remaining ships could still fit; placements through unresolved hits count far more
  const score = {};
  for (const len of remaining) {
    for (const h of [true, false]) {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const cells = cellsOf({ x, y, len, h });
          let ok = true;
          let hitsCovered = 0;
          for (const [cx, cy] of cells) {
            const k = key(cx, cy);
            if (!inBounds(cx, cy, size) || shots[k] === false || sunkCells.has(k)) {
              ok = false;
              break;
            }
            if (shots[k] === true) hitsCovered++;
          }
          if (!ok) continue;
          const w = hitsCovered ? 1 + hitsCovered * hitsCovered * 60 : 1;
          for (const [cx, cy] of cells) {
            const k = key(cx, cy);
            if (shots[k] === undefined) score[k] = (score[k] || 0) + w;
          }
        }
      }
    }
  }

  let best = -1;
  let ties = [];
  for (const [x, y] of free) {
    const s = score[key(x, y)] || 0;
    if (s > best) {
      best = s;
      ties = [[x, y]];
    } else if (s === best) ties.push([x, y]);
  }
  return ties[Math.floor(rng() * ties.length)];
}
